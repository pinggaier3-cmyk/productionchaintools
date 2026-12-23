import { clamp } from '../format';
import { artilleryCalc, loanCalc, popCalc, proximityCalc } from './data';
import type {
  AgeId,
  ArtilleryInput,
  ArtilleryResult,
  CapacityInput,
  CapacityResult,
  CombatInput,
  CombatResult,
  ControlBuilding,
  ControlEffects,
  EfficiencyBuilding,
  HopCostBreakdown,
  LoanInput,
  LoanResult,
  MaxControlBreakdown,
  MaxControlInput,
  PopGrowthInput,
  PopGrowthResult,
  ProximityInput,
  ProximityResult,
  RoadType,
  RouteHop,
  Topography,
  Vegetation,
} from './types';

const prox = proximityCalc.constants as {
  land_step_base_cost: number;
  road_reduction: Record<Exclude<RoadType, 'none'>, number>;
  river_reduction: number;
  sea_step_open_sea_0pct_presence: number;
  sea_step_maritime_100pct_presence: number;
  naval_societal_value_maritime_cost: string;
  overseas_trade_route_advance_open_sea_cost: number;
  proximity_per_point_max_control: number;
};

const proxMods = proximityCalc.modifiers as {
  max_control: {
    integration_status: Record<string, number>;
    location_rank: Record<string, number>;
    capital_location: number;
    buildings: Record<ControlBuilding, number>;
    friendly_armies_in_province: number;
  };
  local_proximity_efficiency: {
    topography: Record<Exclude<Topography, 'flatland'>, number>;
    vegetation: Record<Exclude<Vegetation, 'none'>, number> & { note: string };
    buildings: Record<EfficiencyBuilding, number>;
  };
};

const popConsts = popCalc.constants as {
  rural_settlement_population_growth: number;
  cheap_food_in_location: number;
  expensive_food_in_location: number;
  abundant_free_land_max: string;
  large_food_storage_in_province: string;
  province_starving: number;
  looted: number;
  war_exhaustion_per_point: number;
  approaching_capacity: number;
  overpopulation_growth: number;
};

const capMods = popCalc.modifiers.population_capacity_components as {
  town: { flat: number; percent: number };
  city: { flat: number; percent: number };
  megalopolis: { flat: number; percent: number };
  capital: { percent: number };
  coastal: { percent: number };
  development_per_point_percent: number;
  climate_percent: Record<string, number | string>;
  vegetation_flat: Record<string, number>;
};

const artConsts = artilleryCalc.constants as {
  artillery_barrage_by_age: Record<AgeId, number>;
  max_artillery_dice_bonus_initial: number;
  siege_dice_range: [number, number];
  max_breaches: number;
};

const loanConsts = loanCalc.constants as {
  base_interest: number;
  interest_range: [number, number];
  estate_loan_duration_months: number;
  loan_duration_bounds_months: [number, number];
};

export const LAND_STEP_BASE = prox.land_step_base_cost;
export const RIVER_REDUCTION = prox.river_reduction;
export const ROAD_REDUCTION = prox.road_reduction;
export const SEA_OPEN = prox.sea_step_open_sea_0pct_presence;
export const SEA_FULL = prox.sea_step_maritime_100pct_presence;
export const PORT_HARBOR_MAX_REDUCTION = 0.5;
export const PROXIMITY_PER_POINT = prox.proximity_per_point_max_control;
export const LEVY_CONTROL_FLOOR = 0.1;
export const ESTATE_BUILD_CONTROL = 0.75;
export const FOOD_STORAGE_PER_12_MONTHS = 0.0008;
export const FOOD_STORAGE_MONTH_CAP = 120;
export const ABUNDANT_FREE_LAND_MAX = 0.02;
export const PROSPERITY_MAX = 0.002;
export const PROSPERITY_MIN = -0.005;

export function newHopId(): string {
  return `hop-${Math.random().toString(36).slice(2, 9)}`;
}

export function defaultHop(kind: RouteHop['kind'] = 'land'): RouteHop {
  return {
    id: newHopId(),
    kind,
    road: 'none',
    river: false,
    adjacentRiver: false,
    harborCapacity: 0,
    maritimePresence: 0,
    topography: 'flatland',
    vegetation: 'none',
    development: 0,
    tribesmenShare: 0,
    efficiencyBuildings: [],
    extraLocalEfficiency: 0,
    navalSocietalValue: 0,
    overseasTradeRoute: false,
  };
}

export function applyProximityEfficiency(baseCost: number, efficiency: number): number {
  const denom = 1 + efficiency;
  if (denom <= 0) return Number.POSITIVE_INFINITY;
  return baseCost / denom;
}

export function landInfrastructureReduction(road: RoadType, river: boolean): number {
  const roadRed = road === 'none' ? 0 : ROAD_REDUCTION[road];
  const riverRed = river ? RIVER_REDUCTION : 0;
  return Math.min(roadRed, riverRed);
}

export function landStepBaseCost(road: RoadType, river: boolean): number {
  return LAND_STEP_BASE + landInfrastructureReduction(road, river);
}

export function portStepBaseCost(adjacentRiver: boolean, harborCapacity: number): number {
  const afterRiver = LAND_STEP_BASE + (adjacentRiver ? RIVER_REDUCTION : 0);
  const harbor = clamp(harborCapacity, 0, 1);
  return afterRiver * (1 - PORT_HARBOR_MAX_REDUCTION * harbor);
}

export function seaStepBaseCost(maritimePresence: number): number {
  const p = clamp(maritimePresence, 0, 1);
  return p * SEA_FULL + (1 - p) * SEA_OPEN;
}

export function localProximityEfficiency(hop: RouteHop): { value: number; notes: string[] } {
  const notes: string[] = [];
  let value = hop.extraLocalEfficiency;
  const onRoadOrRiver =
    hop.kind === 'land' && (hop.road !== 'none' || hop.river);
  const harborStep = hop.kind === 'port';

  if (!harborStep && hop.topography !== 'flatland') {
    value += proxMods.local_proximity_efficiency.topography[hop.topography];
  } else if (harborStep && hop.topography !== 'flatland') {
    notes.push('Terrain ignored on land-to-sea harbor steps.');
  }

  if (hop.vegetation !== 'none') {
    if (onRoadOrRiver) {
      notes.push('Vegetation ignored when travelling along a road or river.');
    } else if (!harborStep) {
      value += proxMods.local_proximity_efficiency.vegetation[hop.vegetation];
    }
  }

  const tribesmen = clamp(hop.tribesmenShare, 0, 1);
  if (tribesmen > 0) value += -1 * tribesmen;

  const development = Math.max(0, hop.development);
  if (development > 0) value += 0.5 * (development / 100);

  for (const b of hop.efficiencyBuildings) {
    value += proxMods.local_proximity_efficiency.buildings[b];
  }

  return { value, notes };
}

export function hopBaseCost(hop: RouteHop): { base: number; notes: string[] } {
  const notes: string[] = [];
  if (hop.kind === 'land') {
    const reduction = landInfrastructureReduction(hop.road, hop.river);
    if (hop.road !== 'none' && hop.river) {
      notes.push('Road and river do not stack; only the larger reduction applies.');
    }
    return { base: LAND_STEP_BASE + reduction, notes };
  }
  if (hop.kind === 'port') {
    if (hop.adjacentRiver) notes.push('Adjacent river reduces the port step by 28 before harbor capacity.');
    notes.push('Harbor capacity 1.00 applies a 50% reduction.');
    return { base: portStepBaseCost(hop.adjacentRiver, hop.harborCapacity), notes };
  }
  if (hop.kind === 'lake') {
    notes.push('Lake crossing is treated as a sea step with 100% maritime presence.');
    return { base: seaStepBaseCost(1), notes };
  }
  let base = seaStepBaseCost(hop.kind === 'strait' ? hop.maritimePresence : hop.maritimePresence);
  if (hop.kind === 'strait') {
    notes.push('Strait crossing uses the maritime presence of the sea zone it crosses.');
  }
  const naval = clamp(hop.navalSocietalValue, 0, 100);
  if (naval > 0) {
    base -= naval / 100;
    notes.push('Naval societal value reduces maritime proximity cost by up to 1 at 100 Naval.');
  }
  if (hop.overseasTradeRoute && hop.kind === 'sea') {
    base += prox.overseas_trade_route_advance_open_sea_cost;
    notes.push('Overseas trade route advance: −10 open-sea proximity cost.');
  }
  return { base, notes };
}

export function calculateHopCost(hop: RouteHop, globalEfficiency: number): HopCostBreakdown {
  const { base, notes } = hopBaseCost(hop);
  const local = localProximityEfficiency(hop);
  const totalEfficiency = globalEfficiency + local.value;
  const finalCost = applyProximityEfficiency(base, totalEfficiency);
  if (1 + totalEfficiency <= 0) {
    notes.push('Proximity efficiency at or below −100% is undefined in the verified formula; this hop is treated as impassable.');
  }
  return {
    id: hop.id,
    kind: hop.kind,
    baseCost: base,
    localEfficiency: local.value,
    totalEfficiency,
    finalCost,
    notes: [...notes, ...local.notes],
  };
}

export function calculateProximity(input: ProximityInput): ProximityResult {
  const hops = input.hops.map((h) => calculateHopCost(h, input.globalEfficiency));
  const totalCost = hops.reduce((s, h) => s + h.finalCost, 0);
  const proximity = Number.isFinite(totalCost) ? Math.max(0, input.sourceProximity - totalCost) : 0;
  return {
    sourceProximity: input.sourceProximity,
    hops,
    totalCost,
    proximity,
  };
}

export function satisfactionTerm(popSatisfaction: number): number {
  const sat = clamp(popSatisfaction, 0, 1);
  return -0.1 * (1 - sat);
}

export function armiesInLocationTerm(enabled: boolean, troops: number, population: number): number {
  if (!enabled) return 0;
  if (population <= 0) return 0;
  return 0.1 * clamp(troops / population, 0, 1);
}

export function calculateMaxControl(input: MaxControlInput): MaxControlBreakdown {
  const proximityTerm = PROXIMITY_PER_POINT * Math.max(0, input.proximity);
  const sat = satisfactionTerm(input.popSatisfaction);
  const integrationTerm = proxMods.max_control.integration_status[input.integration] ?? 0;
  const rankTerm = proxMods.max_control.location_rank[input.rank] ?? 0;
  const capitalTerm = input.capital ? proxMods.max_control.capital_location : 0;
  const buildingsTerm = input.buildings.reduce((s, b) => s + (proxMods.max_control.buildings[b] ?? 0), 0);
  const armiesLocationTerm = armiesInLocationTerm(
    input.friendlyArmiesInLocation,
    input.troopsInLocation,
    input.locationPopulation,
  );
  const armiesProvinceTerm = input.friendlyArmiesInProvince ? proxMods.max_control.friendly_armies_in_province : 0;
  const extraTerm = input.extraMaxControl;
  const raw =
    proximityTerm +
    sat +
    integrationTerm +
    rankTerm +
    capitalTerm +
    buildingsTerm +
    armiesLocationTerm +
    armiesProvinceTerm +
    extraTerm;
  return {
    proximityTerm,
    satisfactionTerm: sat,
    integrationTerm,
    rankTerm,
    capitalTerm,
    buildingsTerm,
    armiesLocationTerm,
    armiesProvinceTerm,
    extraTerm,
    raw,
    maxControl: clamp(raw, 0, 1),
  };
}

export function militaryWeightFromControl(control: number): number {
  return Math.max(LEVY_CONTROL_FLOOR, clamp(control, 0, 1));
}

export function calculateControlEffects(control: number, potentialTaxBase: number): ControlEffects {
  const c = clamp(control, 0, 1);
  return {
    control: c,
    potentialTaxBase,
    effectiveTaxBase: potentialTaxBase * c,
    localCrownPower: c,
    peasantEnfranchisement: 0.5 * c,
    marketProtection: 0.5 * c,
    militaryWeight: militaryWeightFromControl(c),
    popMercenaryDrain: -(c - 0.5),
    estatesCannotBuild: c >= ESTATE_BUILD_CONTROL,
  };
}

export function barrageForAge(age: AgeId): number {
  return artConsts.artillery_barrage_by_age[age];
}

export function artillerySiegeBonus(totalBarrage: number, fortLevel: number, maxBonus: number): number {
  const fort = Math.max(1, fortLevel);
  const raw = totalBarrage / (3 * fort);
  return Math.min(Math.max(0, maxBonus), Math.round(raw));
}

export function minArtilleryForBonus(
  bonus: number,
  fortLevel: number,
  barragePerUnit: number,
  strengthRatio: number,
  maxBonus: number,
): number {
  if (bonus <= 0) return 0;
  const per = barragePerUnit * clamp(strengthRatio, 0, 1);
  if (per <= 0) return Number.POSITIVE_INFINITY;
  for (let n = 1; n <= 500; n += 1) {
    const total = n * per;
    if (artillerySiegeBonus(total, fortLevel, maxBonus) >= bonus) return n;
  }
  return Number.POSITIVE_INFINITY;
}

export function calculateArtillery(input: ArtilleryInput): ArtilleryResult {
  const barragePerUnit = barrageForAge(input.age);
  const strength = clamp(input.strengthRatio, 0, 1);
  const count = Math.max(0, input.artilleryCount);
  const totalBarrage = count * barragePerUnit * strength;
  const fort = Math.max(1, input.fortLevel);
  const maxBonus = Math.max(0, input.maxBonus);
  const rawBonus = totalBarrage / (3 * fort);
  const siegeBonus = artillerySiegeBonus(totalBarrage, fort, maxBonus);
  const breaches = clamp(Math.round(input.breaches), 0, artConsts.max_breaches);
  const diceMin = artConsts.siege_dice_range[0];
  const diceMaxBase = artConsts.siege_dice_range[1];
  const coastal = input.coastalUnblockaded ? 1 : 0;
  const diceMinOut = diceMin - fort + breaches + siegeBonus - coastal;
  const diceMaxOut = diceMaxBase - fort + breaches + siegeBonus - coastal;
  const cap = Math.min(5, maxBonus);
  const breakpoints = [];
  for (let bonus = 1; bonus <= cap; bonus += 1) {
    const minArtillery = minArtilleryForBonus(bonus, fort, barragePerUnit, strength, maxBonus);
    breakpoints.push({
      bonus,
      minArtillery,
      totalBarrageNeeded: Number.isFinite(minArtillery) ? minArtillery * barragePerUnit * strength : Number.POSITIVE_INFINITY,
    });
  }
  return {
    barragePerUnit,
    totalBarrage,
    rawBonus,
    siegeBonus,
    diceMin: diceMinOut,
    diceMax: diceMaxOut,
    breakpoints,
  };
}

export function calculateCombat(input: CombatInput): CombatResult {
  const adjusted = input.roll - 1 + input.terrainDice + input.crossingDice;
  const diceImpactStrength = 10 + adjusted * 2;
  const diceImpactMorale = 0.05 + adjusted * 0.01;
  const regimentStrengthFactor = Math.max(0, input.menInRegiment) / 1000;
  return {
    diceImpactStrength,
    diceImpactMorale,
    regimentStrengthFactor,
    scaledStrengthDamage: diceImpactStrength * regimentStrengthFactor,
  };
}

export function prosperityModifier(prosperity: number): number {
  return clamp(prosperity, PROSPERITY_MIN, PROSPERITY_MAX);
}

export function foodStorageModifier(months: number): number {
  const stored = clamp(months, 0, FOOD_STORAGE_MONTH_CAP);
  return FOOD_STORAGE_PER_12_MONTHS * (stored / 12);
}

export function netAnnualGrowth(input: PopGrowthInput): number {
  let rate = input.baseAnnualGrowth;
  if (input.rural) rate += popConsts.rural_settlement_population_growth;
  rate += prosperityModifier(input.prosperity);
  if (input.food === 'cheap') rate += popConsts.cheap_food_in_location;
  if (input.food === 'expensive') rate += popConsts.expensive_food_in_location;
  if (input.starving) rate += popConsts.province_starving;
  if (input.looted) rate += popConsts.looted;
  rate += popConsts.war_exhaustion_per_point * Math.max(0, input.warExhaustion);
  if (input.applyMaxAbundantFreeLand) rate += ABUNDANT_FREE_LAND_MAX;
  rate += foodStorageModifier(input.foodStorageMonths);
  if (input.approachingCapacity) rate += popConsts.approaching_capacity;
  if (input.overpopulated) rate += popConsts.overpopulation_growth;
  if (input.overpopulated) return Math.min(0, rate);
  return rate;
}

export function monthlyNewPops(pops: number, annualGrowth: number): number {
  if (pops <= 0 || annualGrowth <= 0) return 0;
  return Math.ceil((pops * annualGrowth) / 12);
}

export function projectPopulation(input: PopGrowthInput): PopGrowthResult {
  const modifierSum = netAnnualGrowth({ ...input, baseAnnualGrowth: 0 });
  const net = netAnnualGrowth(input);
  const months = Math.max(0, Math.round(input.months));
  let pops = Math.max(0, input.pops);
  const monthlySeries = [];
  const firstMonth = monthlyNewPops(pops, net);
  for (let m = 1; m <= months; m += 1) {
    const added = monthlyNewPops(pops, net);
    pops += added;
    monthlySeries.push({ month: m, pops, added });
  }
  return {
    modifierSum,
    netAnnualGrowth: net,
    monthlyNewPops: firstMonth,
    projectedPops: pops,
    monthlySeries,
  };
}

export function calculateCapacity(input: CapacityInput): CapacityResult {
  const rank = input.rank === 'rural' ? { flat: 0, percent: 0 } : capMods[input.rank];
  const climateRaw = input.climate === 'none' ? 0 : capMods.climate_percent[input.climate];
  const climateOmitted = input.climate === 'cold_arid' || typeof climateRaw === 'string';
  const climatePercent = climateOmitted ? 0 : Number(climateRaw ?? 0);
  const vegetationFlat = input.vegetation === 'none' ? 0 : capMods.vegetation_flat[input.vegetation] ?? 0;
  const capitalPercent = input.capital ? capMods.capital.percent : 0;
  const coastalPercent = input.coastal ? capMods.coastal.percent : 0;
  const developmentPercent = capMods.development_per_point_percent * Math.max(0, input.development);
  const totalFlat = rank.flat + vegetationFlat;
  const totalPercent = rank.percent + capitalPercent + coastalPercent + developmentPercent + climatePercent;
  const estimatedCapacity = (Math.max(0, input.baseCapacity) + totalFlat) * (1 + totalPercent);
  return {
    rankFlat: rank.flat,
    rankPercent: rank.percent,
    capitalPercent,
    coastalPercent,
    developmentPercent,
    climatePercent: climateOmitted ? null : climatePercent,
    vegetationFlat,
    totalFlat,
    totalPercent,
    estimatedCapacity,
    climateOmitted,
  };
}

export function calculateLoan(input: LoanInput): LoanResult {
  const [minRate, maxRate] = loanConsts.interest_range;
  const [minTerm, maxTerm] = loanConsts.loan_duration_bounds_months;
  const interestRate = clamp(input.interestRate, minRate, maxRate);
  const termMonths = clamp(Math.round(input.termMonths), minTerm, maxTerm);
  const principal = Math.max(0, input.principal);
  const loanCount = Math.max(0, Math.round(input.loanCount));
  const totalPrincipal = principal * loanCount;
  const totalInterest = totalPrincipal * interestRate;
  const totalRepayment = totalPrincipal + totalInterest;
  return {
    totalPrincipal,
    totalInterest,
    totalRepayment,
    monthlyInterest: termMonths > 0 ? totalInterest / termMonths : 0,
    monthlyRepayment: termMonths > 0 ? totalRepayment / termMonths : 0,
    interestRate,
    termMonths,
  };
}

export const DEFAULT_INTEREST = loanConsts.base_interest;
export const DEFAULT_LOAN_TERM = loanConsts.estate_loan_duration_months;
export const INTEREST_RANGE = loanConsts.interest_range;
export const LOAN_TERM_RANGE = loanConsts.loan_duration_bounds_months;
