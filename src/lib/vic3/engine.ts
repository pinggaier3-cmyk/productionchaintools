import { clamp } from '../format';
import {
  defaultPmSelection,
  findPm,
  goodBasePrice,
  vic3BuildingById,
  vic3Data,
} from './data';
import type { EosToggles, Vic3CalcInput, Vic3CalcResult, Vic3Pm } from './types';

export function economyOfScaleCap(eos: EosToggles): number {
  const e = vic3Data.economy_of_scale;
  let cap = e.base_cap_pct;
  if (eos.mechanizedWorkshops) cap += e.cap_increase_mechanized_workshops_pct;
  if (eos.shiftWork) cap += e.cap_increase_shift_work_pct;
  if (eos.transportationInfrastructureIii) cap += e.cap_increase_transportation_infrastructure_iii_pct;
  if (eos.companyOwned) cap += e.company_owned_bonus_up_to_pct;
  return Math.min(cap, e.max_economy_of_scale_pct);
}

export function economyOfScaleBonus(level: number, eos: EosToggles): number {
  const perLevel = vic3Data.economy_of_scale.throughput_per_building_level_pct;
  return Math.min(Math.max(0, level) * perLevel, economyOfScaleCap(eos));
}

export function throughputMultiplier(level: number, eos: EosToggles, extraThroughputPct: number): number {
  return 1 + economyOfScaleBonus(level, eos) / 100 + extraThroughputPct / 100;
}

function addGood(map: Map<string, number>, good: string, amount: number) {
  map.set(good, (map.get(good) ?? 0) + amount);
}

export function combineProductionMethods(pms: Vic3Pm[]) {
  const inputs = new Map<string, number>();
  const outputs = new Map<string, number>();
  const workforce = new Map<string, number>();
  for (const pm of pms) {
    for (const i of pm.weekly_inputs) addGood(inputs, i.good, i.amount);
    for (const o of pm.weekly_outputs) addGood(outputs, o.good, o.amount);
    for (const w of pm.workforce) {
      workforce.set(w.profession, (workforce.get(w.profession) ?? 0) + w.change);
    }
  }
  return { inputs, outputs, workforce };
}

export function selectedMethods(
  buildingId: string,
  selectedPmIds: Record<string, string>,
): Vic3Pm[] {
  const building = vic3BuildingById.get(buildingId);
  if (!building) throw new Error(`Unknown building ${buildingId}`);
  const defaults = defaultPmSelection(building);
  return building.pm_groups.map((group) => {
    const id = selectedPmIds[group.group] ?? defaults[group.group];
    const pm = findPm(building, id) ?? group.production_methods[0];
    return pm;
  });
}

export function calculateBuilding(input: Vic3CalcInput): Vic3CalcResult {
  const building = vic3BuildingById.get(input.buildingId);
  if (!building) throw new Error(`Unknown building ${input.buildingId}`);
  const level = clamp(Math.round(input.level), 1, 100);
  const selected = selectedMethods(building.id, input.selectedPmIds);
  const combined = combineProductionMethods(selected);
  const eosCapPct = economyOfScaleCap(input.eos);
  const eosBonusPct = economyOfScaleBonus(level, input.eos);
  const throughput = throughputMultiplier(level, input.eos, input.extraThroughputPct);
  const priceFactor = 1 + clamp(input.priceModifierPct, -75, 75) / 100;

  const weeklyInputs = [...combined.inputs.entries()]
    .filter(([, amount]) => Math.abs(amount) > 1e-9)
    .map(([good, amount]) => {
      const base = goodBasePrice(good);
      const unitPrice = base == null ? 0 : base * priceFactor;
      const scaled = amount * level * throughput;
      return { good, amount: amount * level, scaled, unitPrice, cost: scaled * unitPrice };
    })
    .sort((a, b) => a.good.localeCompare(b.good));

  const weeklyOutputs = [...combined.outputs.entries()]
    .filter(([, amount]) => Math.abs(amount) > 1e-9)
    .map(([good, amount]) => {
      const base = goodBasePrice(good);
      const unitPrice = base == null ? 0 : base * priceFactor;
      const scaled = amount * level * throughput;
      return { good, amount: amount * level, scaled, unitPrice, revenue: scaled * unitPrice };
    })
    .sort((a, b) => a.good.localeCompare(b.good));

  const workforce = [...combined.workforce.entries()]
    .map(([profession, change]) => ({ profession, employees: change * level }))
    .filter((w) => w.employees !== 0)
    .sort((a, b) => a.profession.localeCompare(b.profession));

  const employees = workforce.reduce((s, w) => s + w.employees, 0);
  const weeklyRevenue = weeklyOutputs.reduce((s, o) => s + o.revenue, 0);
  const weeklyInputCost = weeklyInputs.reduce((s, i) => s + i.cost, 0);
  const weeklyWageBill = employees * (input.annualWage / 52);
  const weeklyBalance = weeklyRevenue - weeklyInputCost - weeklyWageBill;

  return {
    building,
    selected,
    level,
    eosCapPct,
    eosBonusPct,
    throughputMultiplier: throughput,
    weeklyInputs,
    weeklyOutputs,
    workforce,
    employees,
    weeklyRevenue,
    weeklyInputCost,
    weeklyWageBill,
    weeklyBalance,
    productivityPerEmployee: employees !== 0 ? weeklyBalance / employees : 0,
  };
}

export function compareProductionMethods(
  current: Vic3CalcInput,
  target: Vic3CalcInput,
) {
  const a = calculateBuilding(current);
  const b = calculateBuilding({ ...target, buildingId: current.buildingId, level: current.level, eos: current.eos, extraThroughputPct: current.extraThroughputPct, priceModifierPct: current.priceModifierPct, annualWage: current.annualWage });
  const goods = new Set([
    ...a.weeklyInputs.map((g) => g.good),
    ...a.weeklyOutputs.map((g) => g.good),
    ...b.weeklyInputs.map((g) => g.good),
    ...b.weeklyOutputs.map((g) => g.good),
  ]);
  const goodDeltas = [...goods].sort().map((good) => {
    const inA = a.weeklyInputs.find((g) => g.good === good)?.scaled ?? 0;
    const inB = b.weeklyInputs.find((g) => g.good === good)?.scaled ?? 0;
    const outA = a.weeklyOutputs.find((g) => g.good === good)?.scaled ?? 0;
    const outB = b.weeklyOutputs.find((g) => g.good === good)?.scaled ?? 0;
    return {
      good,
      inputDelta: inB - inA,
      outputDelta: outB - outA,
      netDelta: outB - inB - (outA - inA),
    };
  });
  const professions = new Set([...a.workforce.map((w) => w.profession), ...b.workforce.map((w) => w.profession)]);
  const workforceDeltas = [...professions].sort().map((profession) => ({
    profession,
    current: a.workforce.find((w) => w.profession === profession)?.employees ?? 0,
    target: b.workforce.find((w) => w.profession === profession)?.employees ?? 0,
    delta:
      (b.workforce.find((w) => w.profession === profession)?.employees ?? 0) -
      (a.workforce.find((w) => w.profession === profession)?.employees ?? 0),
  }));
  return {
    current: a,
    target: b,
    goodDeltas,
    workforceDeltas,
    balanceDelta: b.weeklyBalance - a.weeklyBalance,
    productivityDelta: b.productivityPerEmployee - a.productivityPerEmployee,
  };
}

export function bessemerRecipe() {
  const building = vic3BuildingById.get('steel_mills');
  const pm = building?.pm_groups
    .flatMap((g) => g.production_methods)
    .find((p) => p.id === 'pm_bessemer_process');
  if (!pm) throw new Error('Bessemer Process missing');
  return pm;
}
