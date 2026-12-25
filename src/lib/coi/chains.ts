import { featuredChain } from './data';
import { solveProductionChain } from './engine';
import type { CoiSolveRequest } from './types';

export interface CoiPreset {
  slug: string;
  path: string;
  title: string;
  shortTitle: string;
  keyword: string;
  itemId: string;
  ratePer60s: number;
  summary: string;
  seoTitle: string;
  seoDescription: string;
  recipeByItem: Record<string, string>;
  processByItem?: Record<string, string>;
  setup: string[];
  faqs: { q: string; a: string }[];
}

export const COI_PRESETS: CoiPreset[] = [
  {
    slug: 'oil-ratios',
    path: '/captain-of-industry/oil-ratios/',
    title: 'Captain of Industry oil ratios',
    shortTitle: 'Oil Distillation',
    keyword: 'captain of industry oil ratios',
    itemId: 'naphtha',
    ratePer60s: 24,
    summary:
      'v0.8.8d crude oil distillation ratios: one Stage I, Stage II, and Stage III tower turn 60 crude oil and 12 high steam into 12 heavy oil, 36 diesel, 24 naphtha, 12 fuel gas, and 18 sour water per 60 s.',
    seoTitle: 'Captain of Industry Oil Ratios Calculator (v0.8.8d)',
    seoDescription:
      'Free, no sign-up v0.8.8d oil ratios: one Stage I–III train turns 60 crude oil into 36 diesel, 24 naphtha, and 12 fuel gas per 60 s.',
    recipeByItem: {
      naphtha: 'distillation_tower_t3__heavy_distillate_refining',
      light_oil: 'distillation_tower_t2__crude_oil_refining_t2',
      diesel: 'distillation_tower_t2__crude_oil_refining_t2',
      medium_oil: 'distillation_tower_t1__crude_oil_refining_t1',
      heavy_oil: 'distillation_tower_t1__crude_oil_refining_t1',
      crude_oil: 'oil_pump__oil_ground_pumping',
      steam_hi: 'boiler_coal__steam_generation_coal',
    },
    setup: [
      'Place Distillation Stage I, II, and III in series. Each stage uses a 20 s cycle, so one building of each stage balances exactly.',
      'Stage I converts 60 crude oil and 6 high steam into 48 medium oil, 12 heavy oil, and 18 sour water per 60 s.',
      'Stage II converts 48 medium oil and 3 high steam into 36 diesel and 30 light oil per 60 s.',
      'Stage III converts 30 light oil and 3 high steam into 24 naphtha and 12 fuel gas per 60 s.',
      'The three stages together need 12 high steam per 60 s. One coal boiler makes 48 high steam per 60 s from 48 water and 30 coal, so this train uses one quarter of a boiler.',
      'Early game, one Basic distiller turns 60 crude oil and 6 coal into 27 diesel, 15 waste water, and 36 exhaust per 60 s.',
      'Two Stage I sour-water outputs feed one Sour water stripper: 36 sour water and 3 high steam become 9 sulfur, 9 ammonia, and 21 water per 60 s.',
    ],
    faqs: [
      {
        q: 'What is the balanced Captain of Industry oil distillation ratio?',
        a: 'In v0.8.8d the balanced train is 1 Distillation Stage I : 1 Stage II : 1 Stage III. Per 60 s that train consumes 60 crude oil and 12 high steam and produces 12 heavy oil, 36 diesel, 24 naphtha, 12 fuel gas, and 18 sour water.',
      },
      {
        q: 'How much steam does one distillation train need?',
        a: 'Stage I uses 6 high steam per 60 s and Stages II and III use 3 each, for 12 high steam per 60 s. A coal boiler produces 48 high steam per 60 s.',
      },
      {
        q: 'Is the Basic distiller part of the three-stage ratio?',
        a: 'No. The Basic distiller is the early recipe: 60 crude oil and 6 coal become 27 diesel per 60 s. Switch the diesel recipe in the calculator to compare it with Stage II distillation.',
      },
    ],
  },
  {
    slug: 'concrete-ratios',
    path: '/captain-of-industry/concrete-ratios/',
    title: 'Captain of Industry concrete ratio',
    shortTitle: 'Concrete Slabs',
    keyword: 'captain of industry concrete ratio',
    itemId: 'concrete_slab',
    ratePer60s: 24,
    summary:
      'v0.8.8d concrete slab ratio: one Rotary Kiln feeds two Concrete Mixers for 24 slabs per 60 s from 9 limestone, 1.5 coal, 6 sand, 18 crushed slag or gravel, and 12 water.',
    seoTitle: 'Captain of Industry Concrete Calculator (v0.8.8d)',
    seoDescription:
      'Free, no sign-up v0.8.8d concrete ratio: 1 Rotary Kiln and 2 Mixers make 24 slabs per 60 s from limestone, coal, sand, slag, and water.',
    recipeByItem: {
      concrete_slab: 'concrete_mixer__concrete_mixing_slag',
      cement: 'rotary_kiln__cement_production',
      slag_crushed: 'crusher__slag_crushing',
      gravel: 'crusher__rock_crushing',
    },
    setup: [
      'One Concrete Mixer I uses a 40 s cycle: 1 cement, 2 sand, 6 crushed slag or gravel, and 4 water become 8 concrete slabs. That is 12 slabs per 60 s.',
      'One Rotary Kiln makes 3 cement per 60 s from 9 limestone and 1.5 coal, which is exactly two Mixer I buildings.',
      'The balanced early ratio is therefore 1 Rotary Kiln : 2 Concrete Mixers, producing 24 concrete slabs per 60 s.',
      'Mixer II makes 24 slabs per 60 s and Mixer III makes 48. Switch the concrete recipe to resize the same chain.',
      'The slag route needs 0.75 Crusher for 18 crushed slag per 60 s. The gravel route needs 0.75 Crusher and 18 rock instead.',
      'A gas Rotary Kiln makes 6 cement per 60 s from 18 limestone and 6 fuel gas, enough for two Mixer I buildings or one Mixer II.',
    ],
    faqs: [
      {
        q: 'What is the Captain of Industry concrete ratio?',
        a: 'For Mixer I in v0.8.8d, one Rotary Kiln supports two Concrete Mixers. That pair makes 24 concrete slabs per 60 s and consumes 9 limestone, 1.5 coal, 6 sand, 18 crushed slag or gravel, and 12 water.',
      },
      {
        q: 'Can slag replace gravel in concrete?',
        a: 'Yes. The Mixer I slag and gravel recipes use the same 6 aggregate per cycle. Crushed slag comes from 24 slag → 24 crushed slag per 60 s on one Crusher.',
      },
      {
        q: 'How many slabs does one Mixer I make?',
        a: 'A Concrete Mixer I makes 8 slabs every 40 s, which is 12 slabs per 60 s. Mixer II makes 24 and Mixer III makes 48 per 60 s.',
      },
    ],
  },
  {
    slug: 'farm-ratios',
    path: '/captain-of-industry/farm-ratios/',
    title: 'Captain of Industry farm ratios',
    shortTitle: 'Farm & Food',
    keyword: 'captain of industry farm ratios',
    itemId: 'potato',
    ratePer60s: (58 * 60) / 180,
    summary:
      'v0.8.8d farm ratios from the official Crops table: an Irrigated farm harvests 58 potatoes every 180 s, or 19.333 potatoes per 60 s, using Fertilizer I and water while fertility is maintained.',
    seoTitle: 'Captain of Industry Farm Ratios Calculator (v0.8.8d)',
    seoDescription:
      'Free, no sign-up v0.8.8d farm ratios: an Irrigated farm yields 19.333 potatoes per 60 s. Compare crops, greenhouses, water, and fertilizer.',
    recipeByItem: {
      potato: 'farm_t2__crop_potato_product_fertilizer',
      vegetables: 'farm_t2__crop_vegetables_product_fertilizer',
      wheat: 'farm_t2__crop_wheat_product_fertilizer',
      corn: 'farm_t2__crop_corn_product_fertilizer',
      soybean: 'farm_t2__crop_soybeans_product_fertilizer',
      canola: 'farm_t2__crop_canola_product_fertilizer',
      fertilizer: 'chemical_plant__fertilizer_production',
    },
    setup: [
      'Crop growth times are 180 s for potato and canola, 240 s for vegetables, corn, and soybeans, and 360 s for wheat.',
      'A rain-fed Farm and an Irrigated farm share the same base harvest: potato 58, vegetables 60, wheat 58, corn 66, soybean 22, canola 36.',
      'Irrigated potato output is 58 × 60 / 180 = 19.333 per 60 s. The bundled recipe uses 36.006 water and 5.25 Fertilizer I per 60 s while fertility is maintained.',
      'Greenhouse yield is 125% with 112.5% water and fertility use. Greenhouse II yield is 150% with 125% water and fertility use.',
      'Switch the crop recipe to compare Farm, Irrigated farm, Greenhouse, and Greenhouse II, or to change Fertilizer I, Fertilizer II, or organic fertilizer.',
      'Food demand per 1,000 people per 60 s is Potato 42, Vegetables 42, Corn 30, and Bread 20.',
    ],
    faqs: [
      {
        q: 'How many potatoes does one irrigated farm make?',
        a: 'In v0.8.8d an Irrigated farm harvests 58 potatoes every 180 s, which is 19.333 potatoes per 60 s, matching the rain-fed Farm base yield when soil stays wet and fertile.',
      },
      {
        q: 'Do Greenhouses change farm ratios?',
        a: 'Yes. Greenhouse yield is 1.25× base and Greenhouse II yield is 1.5× base. Water and fertility use rise to 1.125× and 1.25×. Potato output becomes 24.333 and 29 per 60 s.',
      },
      {
        q: 'How much food do 1,000 people eat?',
        a: 'The official settlement needs table lists Potato 42, Vegetables 42, Corn 30, and Bread 20 per 60 s per 1,000 people.',
      },
    ],
  },
  {
    slug: 'steel-ratios',
    path: '/captain-of-industry/steel-ratios/',
    title: 'Captain of Industry steel ratio',
    shortTitle: 'Iron & Steel',
    keyword: 'captain of industry steel ratio',
    itemId: 'steel',
    ratePer60s: 24,
    summary:
      'v0.8.8d steel ratio on the Blast furnace II route: 24 steel per 60 s from 1.5 Crushers, 1 Blast furnace II, 2 Oxygen furnaces, and 2 Cooled casters.',
    seoTitle: 'Captain of Industry Steel Ratio Calculator (v0.8.8d)',
    seoDescription:
      'Free, no sign-up v0.8.8d steel ratio: 24 steel per 60 s from 1.5 Crushers, 1 Blast furnace II, 2 Oxygen furnaces, and 2 Cooled casters.',
    recipeByItem: {
      steel: 'caster_cooled__steel_casting_cooled',
      molten_steel: 'oxygen_furnace__steel_smelting',
      molten_iron: 'smelting_furnace_t2__iron_smelting_t2',
      iron_ore_crushed: 'crusher__iron_ore_crushing',
      oxygen: 'air_separator__air_separation',
    },
    setup: [
      'Blast furnace II turns 48 crushed iron ore, 6 limestone, and 15 coal into 48 molten iron and 18 slag per 60 s.',
      'One Crusher makes 24 crushed iron ore per 60 s from 24 iron ore, so 48 crushed ore needs 1.5 Crushers.',
      'One Oxygen furnace turns 24 molten iron and 18 oxygen into 12 molten steel per 60 s. Blast furnace II therefore feeds 2 Oxygen furnaces.',
      'One Cooled caster turns 12 molten steel and 6 water into 12 steel per 60 s, so the same train needs 2 Cooled casters for 24 steel.',
      'The early Blast furnace route needs no crusher or limestone: 30 iron ore and 12 coal become 24 molten iron per 60 s, enough for 1 Oxygen furnace and 1 Cooled caster, or 12 steel per 60 s.',
      'Oxygen furnace II makes 24 molten steel per 60 s from 48 molten iron and 18 oxygen, half the oxygen of two Oxygen furnace I buildings.',
      'One Air separator makes 36 oxygen and 36 nitrogen per 60 s.',
    ],
    faqs: [
      {
        q: 'What is the Captain of Industry steel ratio?',
        a: 'On the Blast furnace II route, 24 steel per 60 s needs 1.5 Crushers, 1 Blast furnace II, 2 Oxygen furnaces, and 2 Cooled casters. Inputs are 48 iron ore, 6 limestone, 15 coal, 36 oxygen, and 12 water, with 18 slag as a byproduct.',
      },
      {
        q: 'How is Blast furnace I different from Blast furnace II?',
        a: 'Blast furnace I smelts raw iron ore: 30 iron ore and 12 coal become 24 molten iron per 60 s. Blast furnace II needs crushed ore and limestone and makes 48 molten iron per 60 s.',
      },
      {
        q: 'How much oxygen does steel need?',
        a: 'Two Oxygen furnace I buildings use 36 oxygen per 60 s to make 24 molten steel. One Oxygen furnace II makes the same 24 molten steel from 18 oxygen. One Air separator supplies 36 oxygen per 60 s.',
      },
    ],
  },
  {
    slug: 'steam-power-ratios',
    path: '/captain-of-industry/steam-power-ratios/',
    title: 'Captain of Industry steam power ratio',
    shortTitle: 'Steam Power',
    keyword: 'captain of industry steam power ratio',
    itemId: 'electricity',
    ratePer60s: 12000,
    summary:
      'v0.8.8d steam power ratio: 1 coal boiler, 2 high-pressure turbines, 2 low-pressure turbines, and 2 cooling towers make 18,000 kW mechanical power. Six small generators convert that to 12,000 kW electricity.',
    seoTitle: 'Captain of Industry Steam Power Calculator (v0.8.8d)',
    seoDescription:
      'Free, no sign-up v0.8.8d steam ratio: 1 coal boiler, 2 HP turbines, 2 LP turbines, and 2 cooling towers make 18,000 kW mechanical power.',
    recipeByItem: {
      electricity: 'power_generator_t1__power_generator_t1',
      mech_power: 'turbine_high_press__turbine_high_press',
      steam_hi: 'boiler_coal__steam_generation_coal',
      steam_lp: 'turbine_high_press__turbine_high_press',
      steam_depleted: 'turbine_low_press__turbine_low_press',
      water: 'land_water_pump__land_water_pumping',
    },
    processByItem: {
      steam_lp: 'turbine_low_press__turbine_low_press',
      steam_depleted: 'cooling_tower_t1__steam_depleted_condensation',
    },
    setup: [
      'One coal boiler turns 48 water and 30 coal into 48 high steam per 60 s.',
      'One High-pressure turbine takes 24 high steam per 60 s and makes 6,000 kW mechanical power plus 24 low steam, so one boiler feeds 2 HP turbines.',
      'One Low-pressure turbine takes 24 low steam per 60 s and makes 3,000 kW plus 24 depleted steam, so the same line needs 2 LP turbines.',
      'The T1 train therefore makes 12,000 + 6,000 = 18,000 kW mechanical power.',
      'Two cooling towers condense 48 depleted steam into 24 water per 60 s, recovering half the boiler water.',
      'A small Power generator converts 3,000 kW mechanical into 2,000 kW electricity, so 18,000 kW mechanical needs 6 generators for 12,000 kW. One large generator converts 18,000 kW mechanical into 15,000 kW.',
      'The upgraded line is 1 boiler : 1 HP turbine II : 1 LP turbine II, still 18,000 kW mechanical. A flywheel stores 500 MW-seconds on the shaft.',
    ],
    faqs: [
      {
        q: 'What is the Captain of Industry steam power ratio?',
        a: 'The T1 ratio is 1 coal boiler : 2 high-pressure turbines : 2 low-pressure turbines : 2 cooling towers. That line makes 18,000 kW mechanical power from 30 coal and 48 water per 60 s, with 24 water recovered.',
      },
      {
        q: 'How much electricity does that steam line make?',
        a: 'Six small generators convert 18,000 kW mechanical power into 12,000 kW electricity. One large generator converts the same 18,000 kW mechanical into 15,000 kW electricity.',
      },
      {
        q: 'Can a gas boiler replace the coal boiler?',
        a: 'Yes. A gas boiler makes the same 48 high steam per 60 s from 48 water and 72 fuel gas, and outputs carbon dioxide instead of exhaust.',
      },
    ],
  },
];

export function getCoiPreset(slug: string): CoiPreset | undefined {
  return COI_PRESETS.find((preset) => preset.slug === slug);
}

export function presetRequest(preset: CoiPreset): CoiSolveRequest {
  return {
    itemId: preset.itemId,
    ratePer60s: preset.ratePer60s,
    recipeByItem: preset.recipeByItem,
    processByItem: preset.processByItem,
  };
}

export function solvePreset(preset: CoiPreset) {
  return solveProductionChain(presetRequest(preset));
}

export function featuredForPreset(preset: CoiPreset) {
  const map: Record<string, string> = {
    'oil-ratios': 'oil-distillation',
    'concrete-ratios': 'concrete-slabs',
    'farm-ratios': 'farm-food',
    'steel-ratios': 'iron-and-steel',
    'steam-power-ratios': 'steam-power',
  };
  return featuredChain(map[preset.slug]);
}
