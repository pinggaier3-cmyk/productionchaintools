import {
  DEFAULT_PRODUCER,
  displayResource,
  normalizeResource,
  outputAmount,
  producersOf,
  wrBuildingById,
  wrBuildings,
  wrData,
} from './data';
import type { ChainBuildingRow, ChainPlan, WrBuilding } from './types';

const RAW_RESOURCES = new Set(
  [
    'crops',
    'water',
    'raw bauxite',
    'nuclear fuel',
    'uranium ore',
    'meat',
  ].map(normalizeResource),
);

export function productivityFactor(pct: number): number {
  return Math.max(0, pct) / 100;
}

export function foodFactoryRecipe() {
  const b = wrBuildingById.get('food_factory');
  if (!b) throw new Error('food_factory missing from verified data');
  return {
    cropsIn: b.inputs.find((i) => normalizeResource(i.resource) === 'crops')?.amount ?? 0,
    foodOut: b.outputs.find((o) => normalizeResource(o.resource) === 'food')?.amount ?? 0,
    workers: b.workers,
    building: b,
  };
}

export function fieldYieldTonnes(size: 'small' | 'medium' | 'big', fertilityPct: number): number {
  const names = { small: 'Small field', medium: 'Medium field', big: 'Big field' };
  const field = wrData.farming.fields.find((f) => f.name === names[size]);
  if (!field) throw new Error(`Missing field ${size}`);
  return field.yield_t_at_100pct_fertility * (Math.max(0, fertilityPct) / 100);
}

export function dailyFoodDemandTonnes(citizens: number, freeTimePeriodsPerDay: number): number {
  return citizens * freeTimePeriodsPerDay * wrData.citizens.food.amount_t_per_free_time_period;
}

export function optionalNeedTonnes(
  citizens: number,
  freeTimePeriodsPerDay: number,
  kgPerPeriod: number,
): number {
  return citizens * freeTimePeriodsPerDay * (Math.max(0, kgPerPeriod) / 1000);
}

export interface FarmPlanInput {
  citizens: number;
  freeTimePeriodsPerDay: number;
  fertilityPct: number;
  seasonsEnabled: boolean;
  harvestsPerYearWhenSeasonsOff: number;
  smallFields: number;
  mediumFields: number;
  bigFields: number;
  meatKgPerPeriod: number;
  clothesKgPerPeriod: number;
  alcoholKgPerPeriod: number;
  productivityPct: number;
  daysPerYear?: number;
}

export interface FarmPlanResult {
  dailyFoodT: number;
  annualFoodT: number;
  foodFactoriesExact: number;
  foodFactoriesCeil: number;
  foodFactoryWorkers: number;
  dailyCropsForFoodT: number;
  annualCropsForFoodT: number;
  harvestsPerYear: number;
  fieldMixYieldT: number;
  annualHarvestT: number;
  fieldsNeeded: { small: number; medium: number; big: number; note: string };
  winterBufferCropsT: number;
  winterBufferFoodT: number;
  meatDailyT: number;
  clothesDailyT: number;
  alcoholDailyT: number;
  clothingFactoriesCeil: number;
  distilleriesCeil: number;
  livestockFarmsCeil: number;
  slaughterhousesCeil: number;
  notes: string[];
}

export function planFarm(input: FarmPlanInput): FarmPlanResult {
  const days = input.daysPerYear ?? 365;
  const recipe = foodFactoryRecipe();
  const prod = productivityFactor(input.productivityPct);
  const dailyFoodT = dailyFoodDemandTonnes(input.citizens, input.freeTimePeriodsPerDay);
  const annualFoodT = dailyFoodT * days;
  const perFactoryFood = recipe.foodOut * prod;
  const foodFactoriesExact = perFactoryFood > 0 ? dailyFoodT / perFactoryFood : 0;
  const foodFactoriesCeil = Math.ceil(foodFactoriesExact - 1e-9);
  const dailyCropsForFoodT = foodFactoriesExact * recipe.cropsIn * prod;
  const annualCropsForFoodT = dailyCropsForFoodT * days;
  const harvestsPerYear = input.seasonsEnabled
    ? wrData.farming.seasons.harvests_per_year_with_seasons
    : Math.max(1, input.harvestsPerYearWhenSeasonsOff);

  const smallY = fieldYieldTonnes('small', input.fertilityPct);
  const medY = fieldYieldTonnes('medium', input.fertilityPct);
  const bigY = fieldYieldTonnes('big', input.fertilityPct);
  const fieldMixYieldT =
    input.smallFields * smallY + input.mediumFields * medY + input.bigFields * bigY;
  const annualHarvestT = fieldMixYieldT * harvestsPerYear;

  const preferredYield = bigY > 0 ? bigY : medY > 0 ? medY : smallY;
  const cropsPerHarvestNeeded = annualCropsForFoodT / harvestsPerYear;
  const bigNeeded = preferredYield > 0 ? Math.ceil(cropsPerHarvestNeeded / bigY - 1e-9) : 0;
  const medNeeded = medY > 0 ? Math.ceil(cropsPerHarvestNeeded / medY - 1e-9) : 0;
  const smallNeeded = smallY > 0 ? Math.ceil(cropsPerHarvestNeeded / smallY - 1e-9) : 0;

  const winterBufferCropsT = input.seasonsEnabled ? annualCropsForFoodT : 0;
  const winterBufferFoodT = input.seasonsEnabled ? annualFoodT : 0;

  const meatDailyT = optionalNeedTonnes(input.citizens, input.freeTimePeriodsPerDay, input.meatKgPerPeriod);
  const clothesDailyT = optionalNeedTonnes(
    input.citizens,
    input.freeTimePeriodsPerDay,
    input.clothesKgPerPeriod,
  );
  const alcoholDailyT = optionalNeedTonnes(
    input.citizens,
    input.freeTimePeriodsPerDay,
    input.alcoholKgPerPeriod,
  );

  const clothing = wrBuildingById.get('clothing_factory');
  const distillery = wrBuildingById.get('distillery');
  const livestock = wrBuildingById.get('livestock_farm');
  const slaughter = wrBuildingById.get('slaughterhouse');

  const clothesOut = (clothing?.outputs[0]?.amount ?? 0) * prod;
  const alcoholOut = (distillery?.outputs[0]?.amount ?? 0) * prod;
  const livestockOut = (livestock?.outputs[0]?.amount ?? 0) * prod;
  const slaughterListedOut = (slaughter?.outputs[0]?.amount ?? 0) * prod;

  const notes = [
    wrData.citizens.food.source_quote,
    `Food factory recipe used: ${recipe.cropsIn} t crops → ${recipe.foodOut} t food per work day (dedicated wiki page).`,
    wrData.farming.seasons.planting_window,
    wrData.citizens.meat.note,
    wrData.citizens.clothes.note,
    wrData.citizens.alcohol.note,
    'Annual totals assume one wiki work-day of factory output per calendar day. Adjust if your republic runs a different work-day cadence.',
  ];
  if (slaughter?.wiki_conflict_note) notes.push(slaughter.wiki_conflict_note);

  return {
    dailyFoodT,
    annualFoodT,
    foodFactoriesExact,
    foodFactoriesCeil,
    foodFactoryWorkers: foodFactoriesCeil * recipe.workers,
    dailyCropsForFoodT,
    annualCropsForFoodT,
    harvestsPerYear,
    fieldMixYieldT,
    annualHarvestT,
    fieldsNeeded: {
      small: smallNeeded,
      medium: medNeeded,
      big: bigNeeded,
      note: 'Counts assume a uniform field size. Mix yields are reported separately from the field-size inputs.',
    },
    winterBufferCropsT,
    winterBufferFoodT,
    meatDailyT,
    clothesDailyT,
    alcoholDailyT,
    clothingFactoriesCeil: clothesOut > 0 ? Math.ceil(clothesDailyT / clothesOut - 1e-9) : 0,
    distilleriesCeil: alcoholOut > 0 ? Math.ceil(alcoholDailyT / alcoholOut - 1e-9) : 0,
    livestockFarmsCeil: livestockOut > 0 ? Math.ceil(meatDailyT / livestockOut - 1e-9) : 0,
    slaughterhousesCeil:
      slaughterListedOut > 0 ? Math.ceil(meatDailyT / slaughterListedOut - 1e-9) : 0,
    notes,
  };
}

function addAmount(
  map: Map<string, { resource: string; amount: number; unit: string }>,
  resource: string,
  amount: number,
  unit: string,
) {
  const key = `${normalizeResource(resource)}|${unit}`;
  const prev = map.get(key);
  if (prev) prev.amount += amount;
  else map.set(key, { resource: displayResource(resource), amount, unit });
}

function buildingPowerMw(b: WrBuilding): number | null {
  if (typeof b.power_mw_listed === 'number') return b.power_mw_listed;
  if (b.wattage) {
    const m = String(b.wattage).match(/([\d.]+)/);
    if (m) return Number(m[1]);
  }
  return null;
}

export interface ChainRequest {
  targetBuildingId?: string;
  targetResource?: string;
  dailyOutput?: number;
  factoryCount?: number;
  productivityPct: number;
  producerOverrides?: Record<string, string>;
}

export function planProductionChain(req: ChainRequest): ChainPlan {
  const prod = productivityFactor(req.productivityPct);
  const notes: string[] = [
    'Production figures are wiki maxima for one work day. Worker productivity scales inputs and outputs; listed worker counts stay at full staffing.',
    'Sewage consumption is not recorded on the verified building pages in this extract, so no sewage totals are invented.',
  ];

  let target: WrBuilding | undefined;
  let targetResource = req.targetResource ?? '';

  if (req.targetBuildingId) {
    target = wrBuildingById.get(req.targetBuildingId);
    if (!target) throw new Error(`Unknown building ${req.targetBuildingId}`);
    if (!targetResource) {
      targetResource = target.outputs[0]?.resource ?? target.inputs[0]?.resource ?? target.name;
    }
  } else if (req.targetResource) {
    const producers = producersOf(req.targetResource);
    const preferredId =
      req.producerOverrides?.[normalizeResource(req.targetResource)] ??
      DEFAULT_PRODUCER[normalizeResource(req.targetResource)];
    target = (preferredId && wrBuildingById.get(preferredId)) || producers[0];
    if (!target) throw new Error(`No verified producer for ${req.targetResource}`);
    targetResource = req.targetResource;
  } else {
    throw new Error('Pick a target building or resource');
  }

  const perFactoryOut = Math.max(outputAmount(target, targetResource), target.outputs[0]?.amount ?? 0);
  let factoryCountExact: number;
  if (req.factoryCount && req.factoryCount > 0) {
    factoryCountExact = req.factoryCount;
  } else {
    const daily = req.dailyOutput ?? perFactoryOut;
    const effective = perFactoryOut * prod;
    factoryCountExact = effective > 0 ? daily / effective : 0;
  }

  const demand = new Map<string, { resource: string; amount: number; unit: string; remaining: number }>();
  const produced = new Map<string, { resource: string; amount: number; unit: string }>();
  const raw = new Map<string, { resource: string; amount: number; unit: string }>();
  const rows = new Map<string, ChainBuildingRow>();
  const queue: { resource: string; amount: number; unit: string }[] = [];

  const scale = factoryCountExact * prod;

  function ensureRow(building: WrBuilding, factoriesExact: number): ChainBuildingRow {
    const existing = rows.get(building.id);
    if (existing) {
      existing.factoriesExact += factoriesExact;
      existing.factoriesCeil = Math.ceil(existing.factoriesExact - 1e-9);
      existing.workers = existing.factoriesCeil * building.workers;
      if (existing.electricityMwh != null && building.electricity_consumption_mwh_per_day != null) {
        existing.electricityMwh = existing.factoriesExact * prod * building.electricity_consumption_mwh_per_day;
      }
      const mw = buildingPowerMw(building);
      if (existing.powerMw != null && mw != null) existing.powerMw = existing.factoriesExact * mw;
      if (existing.waterM3 != null && building.water_consumption_m3_per_day != null) {
        existing.waterM3 = existing.factoriesExact * prod * building.water_consumption_m3_per_day;
      }
      existing.outputs = building.outputs.map((o) => ({
        resource: o.resource,
        amount: o.amount * existing!.factoriesExact * prod,
        unit: o.unit,
      }));
      existing.inputs = building.inputs.map((i) => ({
        resource: i.resource,
        amount: i.amount * existing!.factoriesExact * prod,
        unit: i.unit,
      }));
      return existing;
    }
    const mw = buildingPowerMw(building);
    const row: ChainBuildingRow = {
      buildingId: building.id,
      name: building.name,
      factoriesExact,
      factoriesCeil: Math.ceil(factoriesExact - 1e-9),
      workers: Math.ceil(factoriesExact - 1e-9) * building.workers,
      electricityMwh:
        building.electricity_consumption_mwh_per_day != null
          ? factoriesExact * prod * building.electricity_consumption_mwh_per_day
          : null,
      powerMw: mw != null ? factoriesExact * mw : null,
      waterM3:
        building.water_consumption_m3_per_day != null
          ? factoriesExact * prod * building.water_consumption_m3_per_day
          : null,
      outputs: building.outputs.map((o) => ({
        resource: o.resource,
        amount: o.amount * factoriesExact * prod,
        unit: o.unit,
      })),
      inputs: building.inputs.map((i) => ({
        resource: i.resource,
        amount: i.amount * factoriesExact * prod,
        unit: i.unit,
      })),
      wikiConflictNote: building.wiki_conflict_note,
      sourcePage: building.source_page,
    };
    rows.set(building.id, row);
    if (building.wiki_conflict_note) notes.push(`${building.name}: ${building.wiki_conflict_note}`);
    if (building.note) notes.push(`${building.name}: ${building.note}`);
    return row;
  }

  // Seed target building
  ensureRow(target, factoryCountExact);
  for (const o of target.outputs) {
    addAmount(produced, o.resource, o.amount * scale, o.unit);
  }
  for (const i of target.inputs) {
    queue.push({ resource: i.resource, amount: i.amount * scale, unit: i.unit });
  }

  const guard = new Set<string>();
  while (queue.length) {
    const need = queue.shift()!;
    if (need.amount <= 1e-9) continue;
    const key = normalizeResource(need.resource);
    const already = produced.get(`${key}|${need.unit}`)?.amount ?? 0;
    const take = Math.min(already, need.amount);
    if (take > 0) {
      const p = produced.get(`${key}|${need.unit}`)!;
      p.amount -= take;
    }
    const remaining = need.amount - take;
    if (remaining <= 1e-9) continue;

    if (RAW_RESOURCES.has(key) || producersOf(need.resource).length === 0) {
      addAmount(raw, need.resource, remaining, need.unit);
      continue;
    }

    const preferredId =
      req.producerOverrides?.[key] ?? DEFAULT_PRODUCER[key] ?? producersOf(need.resource)[0]?.id;
    const producer = preferredId ? wrBuildingById.get(preferredId) : undefined;
    if (!producer) {
      addAmount(raw, need.resource, remaining, need.unit);
      continue;
    }
    const out = outputAmount(producer, need.resource);
    if (out <= 0) {
      addAmount(raw, need.resource, remaining, need.unit);
      continue;
    }
    const factoriesNeeded = remaining / (out * prod);
    const cycleKey = `${producer.id}|${key}`;
    if (guard.has(cycleKey) && factoriesNeeded > 50) {
      addAmount(raw, need.resource, remaining, need.unit);
      notes.push(`Stopped expanding ${need.resource} to avoid a circular chain.`);
      continue;
    }
    guard.add(cycleKey);
    ensureRow(producer, factoriesNeeded);
    const pScale = factoriesNeeded * prod;
    for (const o of producer.outputs) {
      addAmount(produced, o.resource, o.amount * pScale, o.unit);
    }
    // consume the requested output from produced
    const p = produced.get(`${normalizeResource(need.resource)}|${need.unit}`) ??
      produced.get(`${normalizeResource(need.resource)}|${producer.outputs.find((o) => normalizeResource(o.resource) === key)?.unit ?? need.unit}`);
    if (p) p.amount = Math.max(0, p.amount - remaining);
    for (const i of producer.inputs) {
      queue.push({ resource: i.resource, amount: i.amount * pScale, unit: i.unit });
    }
  }

  const buildings = [...rows.values()].sort((a, b) => a.name.localeCompare(b.name));
  const targetKey = normalizeResource(targetResource);
  const plannedTarget = (req.dailyOutput ?? perFactoryOut * factoryCountExact * prod);
  const byproducts = [...produced.values()]
    .map((p) =>
      normalizeResource(p.resource) === targetKey
        ? { ...p, amount: Math.max(0, p.amount - plannedTarget) }
        : p,
    )
    .filter((p) => p.amount > 1e-6);
  const rawInputs = [...raw.values()].filter((p) => p.amount > 1e-9);

  const totals = {
    workers: buildings.reduce((s, b) => s + b.workers, 0),
    electricityMwh: buildings.reduce((s, b) => s + (b.electricityMwh ?? 0), 0),
    powerMw: buildings.reduce((s, b) => s + (b.powerMw ?? 0), 0),
    waterM3: buildings.reduce((s, b) => s + (b.waterM3 ?? 0), 0),
    buildingsWithUnlistedPower: buildings
      .filter((b) => b.electricityMwh == null && b.powerMw == null)
      .map((b) => b.name),
    buildingsWithUnlistedWater: buildings.filter((b) => b.waterM3 == null).map((b) => b.name),
  };

  return {
    targetBuildingId: target.id,
    targetResource: displayResource(targetResource),
    productivityPct: req.productivityPct,
    factoryCountExact,
    factoryCountCeil: Math.ceil(factoryCountExact - 1e-9),
    dailyTarget: (req.dailyOutput ?? perFactoryOut * factoryCountExact * prod),
    buildings,
    rawInputs,
    byproducts,
    totals,
    notes: [...new Set(notes)],
  };
}

export interface ProfitInput {
  buildingId: string;
  workers: number;
  productivityPct: number;
  exportPrices: Record<string, number>;
  importPrices: Record<string, number>;
}

export interface ProfitResult {
  building: WrBuilding;
  staffingRatio: number;
  throughput: number;
  outputs: { resource: string; amount: number; unit: string; price: number; revenue: number }[];
  inputs: { resource: string; amount: number; unit: string; price: number; cost: number }[];
  dailyRevenue: number;
  dailyInputCost: number;
  dailyNet: number;
  profitPerWorker: number;
}

export function calcProfit(input: ProfitInput): ProfitResult {
  const building = wrBuildingById.get(input.buildingId);
  if (!building) throw new Error(`Unknown building ${input.buildingId}`);
  const listed = building.workers;
  const staffingRatio = listed > 0 ? Math.min(1, Math.max(0, input.workers) / listed) : 1;
  const throughput = staffingRatio * productivityFactor(input.productivityPct);
  const outputs = building.outputs.map((o) => {
    const price = input.exportPrices[normalizeResource(o.resource)] ?? input.exportPrices[o.resource] ?? 0;
    const amount = o.amount * throughput;
    return { resource: o.resource, amount, unit: o.unit, price, revenue: amount * price };
  });
  const inputs = building.inputs.map((i) => {
    const price = input.importPrices[normalizeResource(i.resource)] ?? input.importPrices[i.resource] ?? 0;
    const amount = i.amount * throughput;
    return { resource: i.resource, amount, unit: i.unit, price, cost: amount * price };
  });
  const dailyRevenue = outputs.reduce((s, o) => s + o.revenue, 0);
  const dailyInputCost = inputs.reduce((s, i) => s + i.cost, 0);
  const dailyNet = dailyRevenue - dailyInputCost;
  const workersUsed = listed > 0 ? Math.min(listed, Math.max(0, input.workers)) : 0;
  return {
    building,
    staffingRatio,
    throughput,
    outputs,
    inputs,
    dailyRevenue,
    dailyInputCost,
    dailyNet,
    profitPerWorker: workersUsed > 0 ? dailyNet / workersUsed : dailyNet,
  };
}

export function defaultPlanningPrices(): Record<string, number> {
  const prices: Record<string, number> = {};
  for (const r of wrData.resources_listed_on_wiki) {
    prices[normalizeResource(r)] = 100;
  }
  for (const b of wrBuildings) {
    for (const x of [...b.inputs, ...b.outputs]) {
      prices[normalizeResource(x.resource)] ??= 100;
    }
  }
  return prices;
}

export function chainSummaryText(plan: ChainPlan): string {
  const lines = [
    `Workers & Resources production chain`,
    `Target: ${plan.targetResource} via ${wrBuildingById.get(plan.targetBuildingId)?.name}`,
    `Daily target: ${plan.dailyTarget.toFixed(2)} | Productivity: ${plan.productivityPct}%`,
    `Factories (exact / ceil): ${plan.factoryCountExact.toFixed(2)} / ${plan.factoryCountCeil}`,
    `Workers: ${plan.totals.workers}`,
    `Electricity: ${plan.totals.electricityMwh.toFixed(2)} MWh/day`,
    `Water: ${plan.totals.waterM3.toFixed(2)} m³/day`,
    '',
    'Buildings:',
    ...plan.buildings.map(
      (b) =>
        `- ${b.name}: ${b.factoriesExact.toFixed(2)} (${b.factoriesCeil} built), ${b.workers} workers`,
    ),
    '',
    'Raw / unproduced inputs:',
    ...plan.rawInputs.map((r) => `- ${r.resource}: ${r.amount.toFixed(2)} ${r.unit}`),
  ];
  return lines.join('\n');
}
