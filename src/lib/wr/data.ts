import raw from '../../data/wr_sr_data.json';
import type { WrBuilding, WrData } from './types';

export const wrData = raw as WrData;

export const wrBuildings: WrBuilding[] = wrData.buildings;

export const wrBuildingById = new Map(wrBuildings.map((b) => [b.id, b]));

const ALIASES: Record<string, string> = {
  fabrics: 'fabric',
  fabric: 'fabric',
  'electro components': 'electronic components',
  'electronic components': 'electronic components',
  concrete: 'concrete',
  gravel: 'gravel',
  cement: 'cement',
};

export function normalizeResource(name: string): string {
  const key = name.trim().toLowerCase();
  return ALIASES[key] ?? key;
}

export function displayResource(name: string): string {
  const n = normalizeResource(name);
  const listed = wrData.resources_listed_on_wiki.find((r) => normalizeResource(r) === n);
  if (listed) return listed;
  return name.replace(/\b\w/g, (c) => c.toUpperCase());
}

export const DEFAULT_PRODUCER: Record<string, string> = {
  food: 'food_factory',
  alcohol: 'distillery',
  steel: 'steel_mill',
  cement: 'cement_plant_large',
  concrete: 'concrete_plant',
  asphalt: 'asphalt_plant',
  bricks: 'brick_factory',
  'prefab panels': 'prefab_panels_factory',
  chemicals: 'chemical_plant_large',
  explosives: 'explosives_factory',
  gravel: 'gravel_processing_plant',
  'quarried stone': 'gravel_quarry_large',
  'coal ore': 'coal_mine',
  'iron ore': 'iron_mine',
  wood: 'woodcutting_post',
  boards: 'sawmill',
  fabric: 'fabric_factory',
  clothes: 'clothing_factory',
  coal: 'coal_ore_processing_plant',
  fuel: 'oil_refinery',
  bitumen: 'oil_refinery',
  oil: 'pumpjack',
  iron: 'iron_ore_processing_plant',
  livestock: 'livestock_farm',
  plastics: 'plastics_factory',
  'electronic components': 'electrical_components_factory',
  electronics: 'electronics_assembly_hall',
  bauxite: 'bauxite_processing_plant',
  aluminium: 'aluminium_plant',
  'aluminium oxide': 'alumina_plant',
  'mechanical components': 'mechanical_components_factory',
  power: 'nuclear_power_plant_single',
};

export function producersOf(resource: string): WrBuilding[] {
  const n = normalizeResource(resource);
  return wrBuildings.filter((b) => b.outputs.some((o) => normalizeResource(o.resource) === n));
}

export function outputAmount(building: WrBuilding, resource: string): number {
  const n = normalizeResource(resource);
  return building.outputs.find((o) => normalizeResource(o.resource) === n)?.amount ?? 0;
}
