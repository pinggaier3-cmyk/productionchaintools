import {
  amountPer60s,
  coiItemById,
  coiMachineById,
  coiRecipeById,
  defaultRecipeId,
  DEFAULT_RAW_ITEMS,
  itemName,
  itemUnit,
  materialInputs,
  recipeInputPer60s,
  recipeLabel,
  recipeOutputPer60s,
  recipesConsuming,
  recipesProducing,
  UTILITY_ITEMS,
} from './data';
import type { CoiFlow, CoiMachineRow, CoiPlan, CoiRecipe, CoiSolveRequest } from './types';

const EPS = 1e-8;
const MAX_ITERS = 80;
const MAX_EXPAND = 6;
const MAX_MACHINE_SCALE = 1e5;

function add(map: Map<string, number>, key: string, amount: number) {
  map.set(key, (map.get(key) ?? 0) + amount);
}

function get(map: Map<string, number>, key: string): number {
  return map.get(key) ?? 0;
}

function flow(itemId: string, amount: number): CoiFlow {
  return { itemId, name: itemName(itemId), amount, unit: itemUnit(itemId) };
}

function recipeForItem(itemId: string, overrides: Record<string, string>): CoiRecipe | undefined {
  const override = overrides[itemId];
  if (override) {
    const recipe = coiRecipeById.get(override);
    if (recipe && recipeOutputPer60s(recipe, itemId) > 0) return recipe;
  }
  const fallback = defaultRecipeId(itemId);
  return fallback ? coiRecipeById.get(fallback) : undefined;
}

function isUtility(itemId: string): boolean {
  return UTILITY_ITEMS.has(itemId) || itemId === 'electricity' || itemId === 'computing';
}

function machineStats(recipe: CoiRecipe) {
  const machine = coiMachineById.get(recipe.machine_id);
  return {
    workers: recipe.workers ?? machine?.workers ?? 0,
    powerKw: recipe.power_kw ?? machine?.electricity_kw ?? 0,
    computingTflops: recipe.computing_tflops ?? machine?.computing_tflops ?? 0,
    maintenancePer60s: recipe.maintenance_per_60s ?? machine?.maintenance_per_60s ?? 0,
    maintenanceTier: recipe.maintenance_tier ?? machine?.maintenance_tier ?? null,
    machineName: machine?.name ?? recipe.machine_id,
  };
}

function recipeDependsOn(
  recipe: CoiRecipe,
  targetId: string,
  overrides: Record<string, string>,
  seen: Set<string>,
): boolean {
  for (const input of materialInputs(recipe)) {
    if (input.item_id === targetId) return true;
    if (seen.has(input.item_id)) continue;
    seen.add(input.item_id);
    const next = recipeForItem(input.item_id, overrides);
    if (next && recipeDependsOn(next, targetId, overrides, seen)) return true;
  }
  return false;
}

function snapshot(machines: Map<string, number>, itemId: string, rate: number) {
  const produced = new Map<string, number>();
  const demand = new Map<string, number>([[itemId, rate]]);
  for (const [recipeId, scale] of machines) {
    if (scale <= EPS) continue;
    const recipe = coiRecipeById.get(recipeId);
    if (!recipe) continue;
    for (const output of recipe.outputs) add(produced, output.item_id, amountPer60s(recipe, output) * scale);
    for (const input of materialInputs(recipe)) add(demand, input.item_id, amountPer60s(recipe, input) * scale);
  }
  return { produced, demand };
}

export function solveProductionChain(req: CoiSolveRequest): CoiPlan {
  const item = coiItemById.get(req.itemId);
  if (!item) throw new Error(`Unknown item ${req.itemId}`);
  const rate = Number(req.ratePer60s);
  if (!Number.isFinite(rate) || rate < 0) throw new Error('Target rate must be a non-negative number');

  const recipeByItem = { ...(req.recipeByItem ?? {}) };
  const processByItem = { ...(req.processByItem ?? {}) };
  const processRecipeIds = new Set(Object.values(processByItem));
  const rawItems = new Set([...(req.rawItems ?? []), ...DEFAULT_RAW_ITEMS]);
  rawItems.delete(req.itemId);

  const notes: string[] = [
    'Rates are official Captain of Industry v0.8.8d amounts per 60 seconds.',
    'Mined resources such as coal, ores, sand, rock, and wood stay listed as raw inputs unless you pick a crafting recipe for that item.',
    'Electricity, workers, computing, and maintenance are totaled from machine stats. Power plants are expanded only when electricity or mechanical power is the target.',
  ];

  const treatRaw = (itemId: string) => {
    if (itemId === req.itemId) return recipesProducing(itemId).length === 0;
    if (isUtility(itemId)) return true;
    if (rawItems.has(itemId) && !recipeByItem[itemId]) return true;
    return recipesProducing(itemId).length === 0;
  };

  const machines = new Map<string, number>();
  const expandCount = new Map<string, number>();
  const rawForced = new Set<string>();
  let stable = false;

  const addScale = (recipeId: string, scale: number) => {
    if (scale <= EPS) return;
    const next = get(machines, recipeId) + scale;
    machines.set(recipeId, Math.min(next, MAX_MACHINE_SCALE));
  };

  const lpProcessId = processByItem.steam_lp;
  const lpRecipe = lpProcessId ? coiRecipeById.get(lpProcessId) : undefined;
  const hpRecipe = recipeForItem('mech_power', recipeByItem);
  const combinedMechPerHp =
    lpRecipe && hpRecipe && recipeOutputPer60s(hpRecipe, 'steam_lp') > EPS && recipeInputPer60s(lpRecipe, 'steam_lp') > EPS
      ? recipeOutputPer60s(hpRecipe, 'mech_power') +
        (recipeOutputPer60s(hpRecipe, 'steam_lp') / recipeInputPer60s(lpRecipe, 'steam_lp')) *
          recipeOutputPer60s(lpRecipe, 'mech_power')
      : 0;

  for (let iter = 0; iter < MAX_ITERS; iter++) {
    let changed = false;
    let { produced, demand } = snapshot(machines, req.itemId, rate);

    const deficits = [...demand.keys()].filter((itemId) => get(demand, itemId) - get(produced, itemId) > EPS);
    for (const itemId of deficits) {
      const deficit = get(demand, itemId) - get(produced, itemId);
      if (deficit <= EPS) continue;
      if (treatRaw(itemId) || rawForced.has(itemId)) continue;

      const seen = (expandCount.get(itemId) ?? 0) + 1;
      expandCount.set(itemId, seen);
      if (seen > MAX_EXPAND) {
        rawForced.add(itemId);
        notes.push(
          `Stopped expanding ${itemName(itemId)} after a cycle was detected; remaining demand is listed as an external input.`,
        );
        continue;
      }

      const recipe = recipeForItem(itemId, recipeByItem);
      if (recipe && recipeDependsOn(recipe, itemId, recipeByItem, new Set())) {
        rawForced.add(itemId);
        notes.push(
          `Stopped expanding ${itemName(itemId)} because the selected recipes form a cycle; remaining demand is listed as an external input.`,
        );
        continue;
      }
      let out = recipe ? recipeOutputPer60s(recipe, itemId) : 0;
      if (itemId === 'mech_power' && combinedMechPerHp > EPS) out = combinedMechPerHp;
      if (!recipe || out <= EPS) {
        rawForced.add(itemId);
        continue;
      }
      addScale(recipe.id, deficit / out);
      changed = true;
    }

    ({ produced, demand } = snapshot(machines, req.itemId, rate));

    for (const [byproductId, recipeId] of Object.entries(processByItem)) {
      const recipe = coiRecipeById.get(recipeId);
      if (!recipe) continue;
      const surplus = get(produced, byproductId) - get(demand, byproductId);
      const inputRate = recipeInputPer60s(recipe, byproductId);
      if (surplus <= EPS || inputRate <= EPS) continue;
      addScale(recipe.id, surplus / inputRate);
      changed = true;
    }

    ({ produced, demand } = snapshot(machines, req.itemId, rate));

    for (const [recipeId, scale] of [...machines.entries()]) {
      if (scale <= EPS || processRecipeIds.has(recipeId)) continue;
      const recipe = coiRecipeById.get(recipeId);
      if (!recipe) continue;
      const primary = recipe.outputs[0]?.item_id;
      if (!primary || primary === req.itemId) continue;
      if (get(demand, primary) <= EPS) continue;
      const blocked = recipe.outputs.some(
        (output) => output.item_id !== primary && get(demand, output.item_id) > EPS,
      );
      if (blocked) continue;
      const surplus = get(produced, primary) - get(demand, primary);
      const out = recipeOutputPer60s(recipe, primary);
      if (surplus <= 1e-6 || out <= EPS) continue;
      const reduce = Math.min(scale, (surplus / out) * 0.5);
      if (reduce <= EPS) continue;
      machines.set(recipeId, scale - reduce);
      changed = true;
    }

    ({ produced, demand } = snapshot(machines, req.itemId, rate));
    for (const [byproductId, recipeId] of Object.entries(processByItem)) {
      const recipe = coiRecipeById.get(recipeId);
      if (!recipe) continue;
      const deficit = get(demand, byproductId) - get(produced, byproductId);
      const inputRate = recipeInputPer60s(recipe, byproductId);
      const current = get(machines, recipeId);
      if (deficit <= EPS || inputRate <= EPS || current <= EPS) continue;
      const reduce = Math.min(current, deficit / inputRate);
      machines.set(recipeId, current - reduce);
      changed = true;
    }

    if (!changed) {
      stable = true;
      break;
    }
  }

  if (!stable) notes.push('The solver stopped after the cycle-safety iteration cap. Check recipe choices if a loop remains.');

  const { produced, demand } = snapshot(machines, req.itemId, rate);
  for (const itemId of new Set([...demand.keys(), ...rawForced])) {
    const deficit = get(demand, itemId) - get(produced, itemId);
    if (deficit > EPS && (treatRaw(itemId) || rawForced.has(itemId) || recipesProducing(itemId).length === 0)) {
      /* listed below from net flows */
    }
  }

  const rows: CoiMachineRow[] = [...machines.entries()]
    .filter(([, scale]) => scale > EPS)
    .map(([recipeId, scale]) => {
      const recipe = coiRecipeById.get(recipeId)!;
      const stats = machineStats(recipe);
      return {
        recipeId,
        machineId: recipe.machine_id,
        machineName: stats.machineName,
        recipeLabel: recipeLabel(recipe),
        machinesExact: scale,
        machinesCeil: Math.ceil(scale - 1e-9),
        workers: stats.workers * scale,
        powerKw: stats.powerKw * scale,
        computingTflops: stats.computingTflops * scale,
        maintenancePer60s: stats.maintenancePer60s * scale,
        inputs: materialInputs(recipe).map((input) => flow(input.item_id, amountPer60s(recipe, input) * scale)),
        outputs: recipe.outputs.map((output) => flow(output.item_id, amountPer60s(recipe, output) * scale)),
        note: recipe.note,
      };
    })
    .sort((a, b) => a.machineName.localeCompare(b.machineName) || a.recipeId.localeCompare(b.recipeId));

  const rawInputs: CoiFlow[] = [];
  const netOutputs: CoiFlow[] = [];
  const itemIds = new Set([...produced.keys(), ...demand.keys()]);
  for (const itemId of itemIds) {
    if (isUtility(itemId) && itemId !== req.itemId) continue;
    const net = get(produced, itemId) - get(demand, itemId);
    if (net < -EPS) rawInputs.push(flow(itemId, -net));
    else if (net > EPS && itemId !== req.itemId) netOutputs.push(flow(itemId, net));
  }
  rawInputs.sort((a, b) => a.name.localeCompare(b.name));
  netOutputs.sort((a, b) => a.name.localeCompare(b.name));

  const recipeChoices: Record<string, string> = {};
  for (const row of rows) {
    for (const output of row.outputs) {
      if (!recipeChoices[output.itemId]) recipeChoices[output.itemId] = row.recipeId;
    }
  }
  const targetRecipe = recipeForItem(req.itemId, recipeByItem);
  if (targetRecipe) recipeChoices[req.itemId] = targetRecipe.id;

  const totals = {
    machinesExact: rows.reduce((sum, row) => sum + row.machinesExact, 0),
    machinesCeil: rows.reduce((sum, row) => sum + row.machinesCeil, 0),
    workers: rows.reduce((sum, row) => sum + row.workers, 0),
    powerKw: rows.reduce((sum, row) => sum + row.powerKw, 0),
    computingTflops: rows.reduce((sum, row) => sum + row.computingTflops, 0),
    maintenanceT1: 0,
    maintenanceT2: 0,
    maintenanceT3: 0,
    maintenanceTotal: rows.reduce((sum, row) => sum + row.maintenancePer60s, 0),
  };
  for (const row of rows) {
    const recipe = coiRecipeById.get(row.recipeId)!;
    const tier = machineStats(recipe).maintenanceTier;
    if (tier === 'T2') totals.maintenanceT2 += row.maintenancePer60s;
    else if (tier === 'T3') totals.maintenanceT3 += row.maintenancePer60s;
    else totals.maintenanceT1 += row.maintenancePer60s;
  }

  return {
    itemId: req.itemId,
    itemName: item.name,
    ratePer60s: rate,
    unit: itemUnit(req.itemId),
    machines: rows,
    rawInputs,
    netOutputs,
    recipeChoices,
    processChoices: processByItem,
    totals,
    notes: [...new Set(notes.filter(Boolean))],
  };
}

export function consumerRecipesFor(itemId: string): CoiRecipe[] {
  return recipesConsuming(itemId).filter((recipe) => recipeInputPer60s(recipe, itemId) > 0);
}

export function chainSummaryText(plan: CoiPlan): string {
  const lines = [
    `Captain of Industry v0.8.8d production chain`,
    `Target: ${plan.ratePer60s} ${plan.itemName} per 60 s`,
    `Workers: ${plan.totals.workers.toFixed(2)}`,
    `Power: ${plan.totals.powerKw.toFixed(2)} kW`,
    `Computing: ${plan.totals.computingTflops.toFixed(2)} TFlops`,
    `Maintenance: ${plan.totals.maintenanceTotal.toFixed(2)} per 60 s`,
    '',
    'Machines:',
    ...plan.machines.map((row) => `- ${row.recipeLabel}: ${row.machinesExact.toFixed(3)} (${row.machinesCeil} built)`),
    '',
    'Raw inputs:',
    ...plan.rawInputs.map((row) => `- ${row.name}: ${row.amount.toFixed(3)}`),
    '',
    'Net outputs / byproducts:',
    ...plan.netOutputs.map((row) => `- ${row.name}: ${row.amount.toFixed(3)}`),
  ];
  return lines.join('\n');
}
