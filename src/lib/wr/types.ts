export interface WrAmount {
  resource: string;
  amount: number;
  unit: string;
  raw?: string;
}

export interface WrBuilding {
  id: string;
  name: string;
  category: string;
  source_type?: string;
  source_page?: string;
  workers: number;
  outputs: WrAmount[];
  inputs: WrAmount[];
  export_storage?: string | null;
  import_storage?: string | null;
  electricity_consumption_mwh_per_day?: number | null;
  water_consumption_m3_per_day?: number | null;
  water_minimum_quality_pct?: number | null;
  pollution_wiki_value?: string | null;
  wiki_conflict_note?: string | null;
  note?: string | null;
  power_mw_listed?: number | null;
  wattage?: string | null;
  outputs_raw?: string | null;
  engineers?: number;
  buildings_table_values?: Record<string, unknown>;
}

export interface WrField {
  name: string;
  area_ha: number;
  yield_t_at_100pct_fertility: number;
  workers_listed: number;
  source_page: string;
}

export interface WrData {
  game: string;
  source: string;
  wiki_current_game_version: string;
  wiki_current_game_version_released: string;
  units: Record<string, string>;
  source_rules: string[];
  buildings: WrBuilding[];
  farming: {
    fields: WrField[];
    yield_basis: string;
    seasons: {
      planting_window: string;
      harvests_per_year_with_seasons: number;
      winter_wither_deadline: string;
      source_page: string;
    };
    farms: { name: string; vehicle_slots: number; crops_storage_t: number }[];
    grain_storage_t: number;
    livestock_hall_range_storage_t: number;
    outdated_note: string;
  };
  citizens: {
    food: {
      amount_kg_per_free_time_period: number;
      amount_t_per_free_time_period: number;
      source_page: string;
      source_quote: string;
    };
    schedule: {
      work_shift_hours: number;
      free_time_hours: number;
      source_page: string;
      note: string;
    };
    meat: { wiki_statement: string; user_configurable: boolean; default_kg_per_free_time_period: null; note: string };
    clothes: { user_configurable: boolean; default_kg_per_free_time_period: null; note: string };
    alcohol: { user_configurable: boolean; default_kg_per_free_time_period: null; note: string };
    electronics: { user_configurable: boolean; default_kg_per_free_time_period: null; note: string };
  };
  resources_listed_on_wiki: string[];
}

export interface ChainBuildingRow {
  buildingId: string;
  name: string;
  factoriesExact: number;
  factoriesCeil: number;
  workers: number;
  electricityMwh: number | null;
  powerMw: number | null;
  waterM3: number | null;
  outputs: { resource: string; amount: number; unit: string }[];
  inputs: { resource: string; amount: number; unit: string }[];
  wikiConflictNote?: string | null;
  sourcePage?: string;
}

export interface ChainPlan {
  targetBuildingId: string;
  targetResource: string;
  productivityPct: number;
  factoryCountExact: number;
  factoryCountCeil: number;
  dailyTarget: number;
  buildings: ChainBuildingRow[];
  rawInputs: { resource: string; amount: number; unit: string }[];
  byproducts: { resource: string; amount: number; unit: string }[];
  totals: {
    workers: number;
    electricityMwh: number;
    powerMw: number;
    waterM3: number;
    buildingsWithUnlistedPower: string[];
    buildingsWithUnlistedWater: string[];
  };
  notes: string[];
}
