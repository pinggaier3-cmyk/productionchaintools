export interface Vic3GoodAmount {
  good: string;
  amount: number;
  wiki_display?: string;
  wiki_color?: string;
}

export interface Vic3Workforce {
  profession: string;
  change: number;
}

export interface Vic3Pm {
  id: string;
  wiki_anchor?: string;
  source_section?: string;
  name: string;
  requirements?: string[];
  weekly_inputs: Vic3GoodAmount[];
  weekly_outputs: Vic3GoodAmount[];
  workforce: Vic3Workforce[];
  workforce_total_change: number;
  other_modifiers?: Record<string, unknown>;
  baseline?: boolean;
  note?: string;
}

export interface Vic3PmGroup {
  group: string;
  production_methods: Vic3Pm[];
}

export interface Vic3Building {
  id: string;
  name: string;
  category: string;
  building_group: string;
  required_technology?: string | null;
  construction_cost?: number | null;
  pm_count?: number;
  pm_groups: Vic3PmGroup[];
  sources?: string[];
}

export interface Vic3Good {
  id: string;
  name: string;
  category: string;
  base_price: number;
  traded_quantity?: number | string | null;
  prestige_factor?: number | null;
  convoy_cost_multiplier?: number | null;
  consumption_tax_cost?: number | string | null;
  obsession_chance?: number | null;
  local_good?: boolean;
  note?: string;
}

export interface Vic3Data {
  game: string;
  version: string;
  generated_from: Record<string, string>;
  units: Record<string, string>;
  buildings: Vic3Building[];
  goods: Vic3Good[];
  economy_of_scale: {
    throughput_per_building_level_pct: number;
    base_cap_pct: number;
    cap_increase_mechanized_workshops_pct: number;
    cap_increase_shift_work_pct: number;
    cap_increase_transportation_infrastructure_iii_pct: number;
    company_owned_bonus_up_to_pct: number;
    company_owned_bonus_note: string;
    max_economy_of_scale_pct: number;
    max_cap_check: string;
    applies_to: string;
  };
  throughput: {
    scales_inputs: boolean;
    scales_outputs: boolean;
    scales_workforce: boolean;
    stacking: string;
    rule: string;
    company_throughput_note: string;
  };
}

export interface EosToggles {
  mechanizedWorkshops: boolean;
  shiftWork: boolean;
  transportationInfrastructureIii: boolean;
  companyOwned: boolean;
}

export interface Vic3CalcInput {
  buildingId: string;
  selectedPmIds: Record<string, string>;
  level: number;
  eos: EosToggles;
  extraThroughputPct: number;
  priceModifierPct: number;
  annualWage: number;
}

export interface Vic3CalcResult {
  building: Vic3Building;
  selected: Vic3Pm[];
  level: number;
  eosCapPct: number;
  eosBonusPct: number;
  throughputMultiplier: number;
  weeklyInputs: { good: string; amount: number; scaled: number; unitPrice: number; cost: number }[];
  weeklyOutputs: { good: string; amount: number; scaled: number; unitPrice: number; revenue: number }[];
  workforce: { profession: string; employees: number }[];
  employees: number;
  weeklyRevenue: number;
  weeklyInputCost: number;
  weeklyWageBill: number;
  weeklyBalance: number;
  productivityPerEmployee: number;
}
