import { describe, expect, it } from 'vitest';
import { COI_PRESETS, solvePreset } from '../src/lib/coi/chains';
import { coiItems, coiMachines, coiRecipes, amountPer60s, coiRecipeById } from '../src/lib/coi/data';
import { solveProductionChain } from '../src/lib/coi/engine';

describe('Captain of Industry v0.8.8d verified math', () => {
  it('loads 223 items, 116 machines, and 626 recipes', () => {
    expect(coiItems).toHaveLength(223);
    expect(coiMachines).toHaveLength(116);
    expect(coiRecipes).toHaveLength(626);
  });

  it('converts distillation stage I to the wiki per-60 s rates', () => {
    const recipe = coiRecipeById.get('distillation_tower_t1__crude_oil_refining_t1')!;
    expect(recipe.duration_sec).toBe(20);
    expect(amountPer60s(recipe, recipe.inputs.find((i) => i.item_id === 'crude_oil')!)).toBe(60);
    expect(amountPer60s(recipe, recipe.outputs.find((o) => o.item_id === 'medium_oil')!)).toBe(48);
  });

  it('solves the five featured chains from recipe data', () => {
    const oil = solvePreset(COI_PRESETS.find((p) => p.slug === 'oil-ratios')!);
    expect(oil.machines.find((m) => m.recipeId === 'distillation_tower_t1__crude_oil_refining_t1')?.machinesExact).toBeCloseTo(1, 6);
    expect(oil.machines.find((m) => m.recipeId === 'distillation_tower_t2__crude_oil_refining_t2')?.machinesExact).toBeCloseTo(1, 6);
    expect(oil.machines.find((m) => m.recipeId === 'distillation_tower_t3__heavy_distillate_refining')?.machinesExact).toBeCloseTo(1, 6);
    expect(oil.netOutputs.find((o) => o.itemId === 'diesel')?.amount).toBeCloseTo(36, 6);
    expect(oil.netOutputs.find((o) => o.itemId === 'heavy_oil')?.amount).toBeCloseTo(12, 6);

    const concrete = solvePreset(COI_PRESETS.find((p) => p.slug === 'concrete-ratios')!);
    expect(concrete.machines.find((m) => m.recipeId === 'concrete_mixer__concrete_mixing_slag')?.machinesExact).toBeCloseTo(2, 6);
    expect(concrete.machines.find((m) => m.recipeId === 'rotary_kiln__cement_production')?.machinesExact).toBeCloseTo(1, 6);
    expect(concrete.rawInputs.find((i) => i.itemId === 'limestone')?.amount).toBeCloseTo(9, 6);
    expect(concrete.rawInputs.find((i) => i.itemId === 'slag')?.amount).toBeCloseTo(18, 6);

    const steel = solvePreset(COI_PRESETS.find((p) => p.slug === 'steel-ratios')!);
    expect(steel.machines.find((m) => m.recipeId === 'smelting_furnace_t2__iron_smelting_t2')?.machinesExact).toBeCloseTo(1, 6);
    expect(steel.machines.find((m) => m.recipeId === 'oxygen_furnace__steel_smelting')?.machinesExact).toBeCloseTo(2, 6);
    expect(steel.machines.find((m) => m.recipeId === 'caster_cooled__steel_casting_cooled')?.machinesExact).toBeCloseTo(2, 6);
    expect(steel.rawInputs.find((i) => i.itemId === 'iron_ore')?.amount).toBeCloseTo(48, 6);

    const farm = solvePreset(COI_PRESETS.find((p) => p.slug === 'farm-ratios')!);
    expect(farm.machines.find((m) => m.recipeId === 'farm_t2__crop_potato_product_fertilizer')?.machinesExact).toBeCloseTo(1, 6);
    expect(farm.ratePer60s).toBeCloseTo((58 * 60) / 180, 6);

    const steam = solvePreset(COI_PRESETS.find((p) => p.slug === 'steam-power-ratios')!);
    expect(steam.machines.find((m) => m.recipeId === 'boiler_coal__steam_generation_coal')?.machinesExact).toBeCloseTo(1, 6);
    expect(steam.machines.find((m) => m.recipeId === 'turbine_high_press__turbine_high_press')?.machinesExact).toBeCloseTo(2, 6);
    expect(steam.machines.find((m) => m.recipeId === 'turbine_low_press__turbine_low_press')?.machinesExact).toBeCloseTo(2, 6);
    expect(steam.machines.find((m) => m.recipeId === 'cooling_tower_t1__steam_depleted_condensation')?.machinesExact).toBeCloseTo(2, 6);
    expect(steam.machines.find((m) => m.recipeId === 'power_generator_t1__power_generator_t1')?.machinesExact).toBeCloseTo(6, 6);
    expect(steam.rawInputs.find((i) => i.itemId === 'coal')?.amount).toBeCloseTo(30, 6);
  });

  it('lets concrete switch from slag to gravel without changing slab output', () => {
    const plan = solveProductionChain({
      itemId: 'concrete_slab',
      ratePer60s: 24,
      recipeByItem: { concrete_slab: 'concrete_mixer__concrete_mixing_gravel' },
    });
    expect(plan.machines.find((m) => m.recipeId === 'concrete_mixer__concrete_mixing_gravel')?.machinesExact).toBeCloseTo(2, 6);
    expect(plan.rawInputs.find((i) => i.itemId === 'rock')?.amount).toBeCloseTo(18, 6);
  });

  it('stops cyclic recipe selections instead of exploding machine counts', () => {
    const plan = solveProductionChain({
      itemId: 'water',
      ratePer60s: 24,
      recipeByItem: {
        water: 'cooling_tower_t1__steam_depleted_condensation',
        steam_depleted: 'turbine_low_press__turbine_low_press',
        steam_lp: 'turbine_high_press__turbine_high_press',
        steam_hi: 'boiler_coal__steam_generation_coal',
      },
    });
    expect(plan.machines.every((m) => m.machinesExact < 1000)).toBe(true);
    expect(plan.notes.some((n) => n.toLowerCase().includes('cycle'))).toBe(true);
  });
});
