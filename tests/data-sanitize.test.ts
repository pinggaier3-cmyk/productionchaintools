import { describe, expect, it } from 'vitest';
import wr from '../src/data/wr_sr_data.json';
import vic3 from '../src/data/vic3_data.json';
import coi from '../src/data/coi_data.json';

describe('verified data files', () => {
  it('keeps sanitized W&R storage strings and original recipe numbers', () => {
    const food = wr.buildings.find((b) => b.id === 'food_factory');
    expect(food?.export_storage).toBe('25t Food');
    expect(food?.import_storage).toBe('72t Crops');
    expect(food?.outputs[0]?.amount).toBe(20);
    expect(food?.inputs[0]?.amount).toBe(42);
    const blob = JSON.stringify(wr);
    expect(blob.includes('{{')).toBe(false);
    expect(blob.includes('Resource icon')).toBe(false);
  });

  it('preserves Victoria 3 baseline flags and negative deltas', () => {
    const coal = vic3.buildings.find((b) => b.id === 'coal_mines');
    const donkey = coal?.pm_groups
      .flatMap((g) => g.production_methods)
      .find((pm) => pm.id === 'pm_steam_donkey_building_coal_mine');
    expect(donkey?.weekly_outputs.find((o) => o.good === 'coal')?.amount).toBe(-3);
    const food = vic3.buildings.find((b) => b.id === 'food_industries');
    const fish = food?.pm_groups
      .flatMap((g) => g.production_methods)
      .find((pm) => pm.id === 'pm_cannery_fish');
    expect(fish?.weekly_inputs.find((i) => i.good === 'grain')?.amount).toBe(-20);
  });

  it('keeps Captain of Industry v0.8.8d counts and featured oil totals', () => {
    expect(coi.metadata.version).toBe('0.8.8d');
    expect(coi.items).toHaveLength(223);
    expect(coi.machines).toHaveLength(116);
    expect(coi.recipes).toHaveLength(626);
    const oil = coi.featured_chains.find((chain) => chain.id === 'oil-distillation');
    expect(oil?.per_60s.inputs.crude_oil).toBe(60);
    expect(oil?.per_60s.outputs.diesel).toBe(36);
  });
});
