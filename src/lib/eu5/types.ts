export type RoadType = 'none' | 'gravel_road' | 'paved_road' | 'modern_road' | 'railroad';
export type HopKind = 'land' | 'port' | 'sea' | 'lake' | 'strait';
export type Topography = 'flatland' | 'plateau' | 'wetlands' | 'hills' | 'mountains';
export type Vegetation = 'none' | 'desert' | 'farmland' | 'woods' | 'forest' | 'jungle';
export type IntegrationStatus = 'conquered' | 'integrated' | 'core';
export type LocationRank = 'rural' | 'town' | 'city' | 'megalopolis';
export type ControlBuilding =
  | 'local_council'
  | 'council_hall'
  | 'expanded_council_hall'
  | 'minting_office'
  | 'bailiff_rural';
export type EfficiencyBuilding =
  | 'bridge'
  | 'pound_lock_canal'
  | 'ostrog'
  | 'seljuk_mint'
  | 'bulgarian_administration_center'
  | 'hexamilion_wall';
export type AgeId =
  | 'age_1_traditions'
  | 'age_2_renaissance'
  | 'age_3_discovery'
  | 'age_4_reformation'
  | 'age_5_absolutism'
  | 'age_6_revolutions';
export type FoodStatus = 'none' | 'cheap' | 'expensive';
export type CapacityClimate =
  | 'none'
  | 'arctic'
  | 'continental'
  | 'mediterranean'
  | 'oceanic'
  | 'cold_arid'
  | 'subtropical'
  | 'tropical';
export type CapacityVegetation =
  | 'none'
  | 'desert'
  | 'sparse'
  | 'grasslands'
  | 'farmlands'
  | 'woods'
  | 'forest'
  | 'jungle';
export type CapacityRank = 'rural' | 'town' | 'city' | 'megalopolis';

export interface RouteHop {
  id: string;
  kind: HopKind;
  road: RoadType;
  river: boolean;
  adjacentRiver: boolean;
  harborCapacity: number;
  maritimePresence: number;
  topography: Topography;
  vegetation: Vegetation;
  development: number;
  tribesmenShare: number;
  efficiencyBuildings: EfficiencyBuilding[];
  extraLocalEfficiency: number;
  navalSocietalValue: number;
  overseasTradeRoute: boolean;
}

export interface ProximityInput {
  sourceProximity: number;
  hops: RouteHop[];
  globalEfficiency: number;
}

export interface HopCostBreakdown {
  id: string;
  kind: HopKind;
  baseCost: number;
  localEfficiency: number;
  totalEfficiency: number;
  finalCost: number;
  notes: string[];
}

export interface ProximityResult {
  sourceProximity: number;
  hops: HopCostBreakdown[];
  totalCost: number;
  proximity: number;
}

export interface MaxControlInput {
  proximity: number;
  popSatisfaction: number;
  integration: IntegrationStatus;
  rank: LocationRank;
  capital: boolean;
  buildings: ControlBuilding[];
  friendlyArmiesInLocation: boolean;
  troopsInLocation: number;
  locationPopulation: number;
  friendlyArmiesInProvince: boolean;
  extraMaxControl: number;
}

export interface MaxControlBreakdown {
  proximityTerm: number;
  satisfactionTerm: number;
  integrationTerm: number;
  rankTerm: number;
  capitalTerm: number;
  buildingsTerm: number;
  armiesLocationTerm: number;
  armiesProvinceTerm: number;
  extraTerm: number;
  raw: number;
  maxControl: number;
}

export interface ControlEffects {
  control: number;
  potentialTaxBase: number;
  effectiveTaxBase: number;
  localCrownPower: number;
  peasantEnfranchisement: number;
  marketProtection: number;
  militaryWeight: number;
  popMercenaryDrain: number;
  estatesCannotBuild: boolean;
}

export interface ArtilleryInput {
  age: AgeId;
  fortLevel: number;
  artilleryCount: number;
  strengthRatio: number;
  maxBonus: number;
  breaches: number;
  coastalUnblockaded: boolean;
}

export interface ArtilleryResult {
  barragePerUnit: number;
  totalBarrage: number;
  rawBonus: number;
  siegeBonus: number;
  diceMin: number;
  diceMax: number;
  breakpoints: { bonus: number; minArtillery: number; totalBarrageNeeded: number }[];
}

export interface CombatInput {
  roll: number;
  terrainDice: number;
  crossingDice: number;
  menInRegiment: number;
}

export interface CombatResult {
  diceImpactStrength: number;
  diceImpactMorale: number;
  regimentStrengthFactor: number;
  scaledStrengthDamage: number;
}

export interface PopGrowthInput {
  pops: number;
  baseAnnualGrowth: number;
  rural: boolean;
  prosperity: number;
  food: FoodStatus;
  starving: boolean;
  looted: boolean;
  warExhaustion: number;
  applyMaxAbundantFreeLand: boolean;
  foodStorageMonths: number;
  approachingCapacity: boolean;
  overpopulated: boolean;
  months: number;
}

export interface PopGrowthResult {
  modifierSum: number;
  netAnnualGrowth: number;
  monthlyNewPops: number;
  projectedPops: number;
  monthlySeries: { month: number; pops: number; added: number }[];
}

export interface CapacityInput {
  baseCapacity: number;
  rank: CapacityRank;
  capital: boolean;
  coastal: boolean;
  development: number;
  climate: CapacityClimate;
  vegetation: CapacityVegetation;
}

export interface CapacityResult {
  rankFlat: number;
  rankPercent: number;
  capitalPercent: number;
  coastalPercent: number;
  developmentPercent: number;
  climatePercent: number | null;
  vegetationFlat: number;
  totalFlat: number;
  totalPercent: number;
  estimatedCapacity: number;
  climateOmitted: boolean;
}

export interface LoanInput {
  principal: number;
  loanCount: number;
  interestRate: number;
  termMonths: number;
}

export interface LoanResult {
  totalPrincipal: number;
  totalInterest: number;
  totalRepayment: number;
  monthlyInterest: number;
  monthlyRepayment: number;
  interestRate: number;
  termMonths: number;
}
