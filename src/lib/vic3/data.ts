import raw from '../../data/vic3_data.json';
import type { Vic3Building, Vic3Data, Vic3Good, Vic3Pm } from './types';

export const vic3Data = raw as Vic3Data;
export const vic3Buildings: Vic3Building[] = vic3Data.buildings;
export const vic3Goods: Vic3Good[] = vic3Data.goods;
export const vic3BuildingById = new Map(vic3Buildings.map((b) => [b.id, b]));
export const vic3GoodById = new Map(vic3Goods.map((g) => [g.id, g]));

export function slugifyBuilding(id: string): string {
  return id.replaceAll('_', '-');
}

export function buildingIdFromSlug(slug: string): string {
  return slug.replaceAll('-', '_');
}

export function defaultPmSelection(building: Vic3Building): Record<string, string> {
  const selected: Record<string, string> = {};
  for (const group of building.pm_groups) {
    const baseline = group.production_methods.find((pm) => pm.baseline);
    selected[group.group] = (baseline ?? group.production_methods[0]).id;
  }
  return selected;
}

export function findPm(building: Vic3Building, pmId: string): Vic3Pm | undefined {
  for (const group of building.pm_groups) {
    const pm = group.production_methods.find((p) => p.id === pmId);
    if (pm) return pm;
  }
  return undefined;
}

export function goodName(id: string): string {
  return vic3GoodById.get(id)?.name ?? id.replaceAll('_', ' ');
}

export function goodBasePrice(id: string): number | null {
  const g = vic3GoodById.get(id);
  return g ? g.base_price : null;
}
