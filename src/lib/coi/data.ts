import raw from '../../data/coi_data.json';
import type { CoiData, CoiItem, CoiMachine, CoiRecipe } from './types';

export const coiData = raw as CoiData;
export const coiItems: CoiItem[] = coiData.items;
export const coiMachines: CoiMachine[] = coiData.machines;
export const coiRecipes: CoiRecipe[] = coiData.recipes;
export const coiFeaturedChains = coiData.featured_chains;

export const coiItemById = new Map(coiItems.map((item) => [item.id, item]));
export const coiMachineById = new Map(coiMachines.map((machine) => [machine.id, machine]));
export const coiRecipeById = new Map(coiRecipes.map((recipe) => [recipe.id, recipe]));

export const UTILITY_ITEMS = new Set(['worker', 'maintenance_t1', 'maintenance_t2', 'maintenance_t3', 'upoints']);

export const DEFAULT_RAW_ITEMS = new Set([
  'bauxite',
  'copper_ore',
  'gold_ore',
  'iron_ore',
  'limestone',
  'quartz',
  'rock',
  'titanium_ore',
  'uranium_ore',
  'wood',
  'coal',
  'sand',
  'dirt',
  'sulfur',
  'slag',
  'retired_waste',
  'imported_goods',
  'upoints',
  'worker',
]);

const recipesByOutput = new Map<string, CoiRecipe[]>();
const recipesByInput = new Map<string, CoiRecipe[]>();

for (const recipe of coiRecipes) {
  for (const output of recipe.outputs) {
    const list = recipesByOutput.get(output.item_id) ?? [];
    list.push(recipe);
    recipesByOutput.set(output.item_id, list);
  }
  for (const input of recipe.inputs) {
    if (input.utility) continue;
    const list = recipesByInput.get(input.item_id) ?? [];
    list.push(recipe);
    recipesByInput.set(input.item_id, list);
  }
}

export function itemName(id: string): string {
  return coiItemById.get(id)?.name ?? id.replaceAll('_', ' ');
}

export function itemUnit(id: string): string {
  const item = coiItemById.get(id);
  if (!item) return 'per 60 s';
  if (item.unit.includes('kW') || item.unit.includes('TFlops')) return item.unit;
  return item.unit;
}

export function recipesProducing(itemId: string): CoiRecipe[] {
  return recipesByOutput.get(itemId) ?? [];
}

export function recipesConsuming(itemId: string): CoiRecipe[] {
  return recipesByInput.get(itemId) ?? [];
}

export function isRateAmount(recipe: CoiRecipe, amount: { rate?: boolean; item_id: string }): boolean {
  if (amount.rate) return true;
  if (recipe.continuous) return true;
  const item = coiItemById.get(amount.item_id);
  return item?.type === 'virtual' && (item.unit.includes('kW') || item.unit.includes('TFlops'));
}

export function amountPer60s(recipe: CoiRecipe, amount: { item_id: string; amount: number; rate?: boolean }): number {
  if (isRateAmount(recipe, amount)) return amount.amount;
  if (recipe.duration_sec == null || recipe.duration_sec <= 0) return amount.amount;
  return (amount.amount * 60) / recipe.duration_sec;
}

export function recipeOutputPer60s(recipe: CoiRecipe, itemId: string): number {
  return recipe.outputs
    .filter((output) => output.item_id === itemId)
    .reduce((sum, output) => sum + amountPer60s(recipe, output), 0);
}

export function recipeInputPer60s(recipe: CoiRecipe, itemId: string): number {
  return recipe.inputs
    .filter((input) => input.item_id === itemId && !input.utility)
    .reduce((sum, input) => sum + amountPer60s(recipe, input), 0);
}

export function materialInputs(recipe: CoiRecipe): CoiAmount[] {
  return recipe.inputs.filter((input) => !input.utility && !UTILITY_ITEMS.has(input.item_id) && input.item_id !== 'electricity');
}

export function recipeLabel(recipe: CoiRecipe): string {
  const machine = coiMachineById.get(recipe.machine_id)?.name ?? recipe.machine_id;
  const inputs = materialInputs(recipe)
    .map((input) => itemName(input.item_id))
    .join(' + ');
  const outputs = recipe.outputs.map((output) => itemName(output.item_id)).join(' + ');
  return inputs ? `${machine}: ${inputs} → ${outputs}` : `${machine}: ${outputs}`;
}

function recipeScore(recipe: CoiRecipe, itemId: string): number {
  let score = 0;
  if (recipe.outputs[0]?.item_id === itemId) score += 120;
  else score -= 40;
  if (recipe.farm) {
    if (recipe.machine_id === 'farm_t2' && recipe.inputs.some((input) => input.item_id === 'fertilizer')) score += 35;
    else if (recipe.machine_id === 'farm_t1') score += 20;
    else if (recipe.machine_id === 'farm_t2') score += 15;
    else score += 5;
  }
  if (recipe.inputs.some((input) => /scrap|waste|exhaust|polluted/.test(input.item_id))) score -= 25;
  if (recipe.machine_id.includes('_t2') || recipe.machine_id.endsWith('2') || recipe.machine_id.includes('large')) score -= 4;
  if (recipe.machine_id.includes('_t3') || recipe.machine_id.includes('_t4')) score -= 8;
  score -= materialInputs(recipe).length;
  score += recipeOutputPer60s(recipe, itemId) / 1000;
  return score;
}

export const DEFAULT_RECIPE: Record<string, string> = {
  concrete_slab: 'concrete_mixer__concrete_mixing_slag',
  cement: 'rotary_kiln__cement_production',
  slag_crushed: 'crusher__slag_crushing',
  gravel: 'crusher__rock_crushing',
  steel: 'caster_cooled__steel_casting_cooled',
  molten_steel: 'oxygen_furnace__steel_smelting',
  molten_iron: 'smelting_furnace_t1__iron_smelting_t1_coal',
  iron: 'caster__iron_casting',
  iron_ore_crushed: 'crusher__iron_ore_crushing',
  diesel: 'distillation_tower_t2__crude_oil_refining_t2',
  medium_oil: 'distillation_tower_t1__crude_oil_refining_t1',
  light_oil: 'distillation_tower_t2__crude_oil_refining_t2',
  naphtha: 'distillation_tower_t3__heavy_distillate_refining',
  heavy_oil: 'distillation_tower_t1__crude_oil_refining_t1',
  fuel_gas: 'distillation_tower_t3__heavy_distillate_refining',
  crude_oil: 'oil_pump__oil_ground_pumping',
  steam_hi: 'boiler_coal__steam_generation_coal',
  steam_lp: 'turbine_high_press__turbine_high_press',
  steam_depleted: 'turbine_low_press__turbine_low_press',
  water: 'land_water_pump__land_water_pumping',
  seawater: 'ocean_water_pump_t1__ocean_water_pumping',
  oxygen: 'air_separator__air_separation',
  nitrogen: 'air_separator__air_separation',
  electricity: 'power_generator_t1__power_generator_t1',
  mech_power: 'turbine_high_press__turbine_high_press',
  potato: 'farm_t2__crop_potato_product_fertilizer',
  vegetables: 'farm_t2__crop_vegetables_product_fertilizer',
  wheat: 'farm_t2__crop_wheat_product_fertilizer',
  corn: 'farm_t2__crop_corn_product_fertilizer',
  soybean: 'farm_t2__crop_soybeans_product_fertilizer',
  canola: 'farm_t2__crop_canola_product_fertilizer',
  fertilizer: 'chemical_plant__fertilizer_production',
  hydrogen: 'electrolyzer__water_electrolysis',
};

export function defaultRecipeId(itemId: string): string | undefined {
  const explicit = DEFAULT_RECIPE[itemId];
  if (explicit && coiRecipeById.has(explicit)) return explicit;
  const candidates = recipesProducing(itemId);
  if (!candidates.length) return undefined;
  return [...candidates].sort((a, b) => recipeScore(b, itemId) - recipeScore(a, itemId) || a.id.localeCompare(b.id))[0]?.id;
}

export function featuredChain(id: string) {
  return coiFeaturedChains.find((chain) => chain.id === id);
}
