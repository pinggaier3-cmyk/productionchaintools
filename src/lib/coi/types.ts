export interface CoiAmount {
  item_id: string;
  amount: number;
  utility?: boolean;
  rate?: boolean;
  unit?: string;
}

export interface CoiItem {
  id: string;
  name: string;
  category: string;
  type: string;
  unit: string;
  official_wiki?: string;
}

export interface CoiMachine {
  id: string;
  name: string;
  category: string;
  workers: number;
  electricity_kw: number;
  computing_tflops: number;
  maintenance_tier: string | null;
  maintenance_per_60s: number;
  footprint: string | null;
  official_wiki?: string | null;
  power_produced_kw?: number | null;
  mechanical_power_produced_kw?: number | null;
}

export interface CoiRecipe {
  id: string;
  name: string;
  machine_id: string;
  duration_sec: number | null;
  inputs: CoiAmount[];
  outputs: CoiAmount[];
  workers?: number;
  maintenance_tier?: string;
  maintenance_per_60s?: number;
  continuous?: boolean;
  farm?: boolean;
  no_material_input?: boolean;
  power_kw?: number;
  computing_tflops?: number;
  note?: string;
}

export interface CoiFeaturedChain {
  id: string;
  title: string;
  verified_against: string[];
  base_ratio: string;
  per_60s: {
    inputs: Record<string, number>;
    outputs: Record<string, number>;
  };
  steps?: Array<{
    recipe_id: string;
    machine_id: string;
    machines: number;
    label: string;
    inputs_per_60s: Record<string, number>;
    outputs_per_60s: Record<string, number>;
  }>;
  alternatives?: CoiFeaturedChain['steps'];
  explanation: string;
  early_ratio?: string;
  notes_oxygen?: string;
  mixer_variants_per_60s?: Record<string, Record<string, number>>;
  farm_tiers?: Record<
    string,
    {
      name: string;
      workers: number;
      yield_multiplier: number;
      water_fertility_multiplier: number;
      note?: string;
    }
  >;
  fertility_per_unit_pct?: Record<string, number>;
  crops_base?: Record<
    string,
    { growth_sec: number; base_yield: number; water_per_60s: number; fertility_pct_per_60s: number }
  >;
  rows?: Array<Record<string, string | number>>;
  food_consumption?: Record<
    string,
    { category: string; consumed_per_60s_per_1000_people: number; unity_when_provided: number }
  >;
  flywheel?: { storage_capacity: string; note: string };
}

export interface CoiData {
  metadata: {
    game: string;
    version: string;
    verified_date: string;
    units: Record<string, string>;
    counts: { items: number; machines: number; recipes: number; featured_chains: number };
    source: string;
  };
  items: CoiItem[];
  machines: CoiMachine[];
  recipes: CoiRecipe[];
  featured_chains: CoiFeaturedChain[];
}

export interface CoiSolveRequest {
  itemId: string;
  ratePer60s: number;
  recipeByItem?: Record<string, string>;
  processByItem?: Record<string, string>;
  rawItems?: string[];
}

export interface CoiFlow {
  itemId: string;
  name: string;
  amount: number;
  unit: string;
}

export interface CoiMachineRow {
  recipeId: string;
  machineId: string;
  machineName: string;
  recipeLabel: string;
  machinesExact: number;
  machinesCeil: number;
  workers: number;
  powerKw: number;
  computingTflops: number;
  maintenancePer60s: number;
  inputs: CoiFlow[];
  outputs: CoiFlow[];
  note?: string;
}

export interface CoiPlan {
  itemId: string;
  itemName: string;
  ratePer60s: number;
  unit: string;
  machines: CoiMachineRow[];
  rawInputs: CoiFlow[];
  netOutputs: CoiFlow[];
  recipeChoices: Record<string, string>;
  processChoices: Record<string, string>;
  totals: {
    machinesExact: number;
    machinesCeil: number;
    workers: number;
    powerKw: number;
    computingTflops: number;
    maintenanceT1: number;
    maintenanceT2: number;
    maintenanceT3: number;
    maintenanceTotal: number;
  };
  notes: string[];
}
