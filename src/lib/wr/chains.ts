export interface WrChainPage {
  slug: string;
  title: string;
  targetBuildingId: string;
  targetResource: string;
  dailyOutput: number;
  summary: string;
  seoTitle: string;
  seoDescription: string;
  walkthrough: string[];
  faqs: { q: string; a: string }[];
}

export const WR_CHAINS: WrChainPage[] = [
  {
    slug: 'food',
    title: 'Food production chain',
    targetBuildingId: 'food_factory',
    targetResource: 'Food',
    dailyOutput: 20,
    summary:
      'Plan Food factory throughput from verified wiki rates: 42 t crops become 20 t food per work day, with 170 workers, 7.6 MWh, and 3.4 m³ water.',
    seoTitle: 'Workers & Resources Food Chain Calculator',
    seoDescription:
      'Free, no sign-up W&R food chain calculator: 42 t crops become 20 t food per work day, with 170 workers, 7.6 MWh, and 3.4 m³ water.',
    walkthrough: [
      'The dedicated Food factory page lists 42 t crops consumed and 20 t food produced per work day.',
      'Crops are treated as a farm input. Field yields at 100% fertility are Small 33 t, Medium 100 t, and Big 300 t.',
      'Citizen satiety uses the verified 1.5 kg (0.0015 t) of food per free-time period.',
      'If seasons are enabled, planting runs February 22–May 22 and fields yield one harvest per year.',
    ],
    faqs: [
      {
        q: 'Why does the Buildings table show 20.4 t food?',
        a: 'The dedicated Food factory page lists 20 t. The Buildings statistics table lists 20.4 t. This site uses the dedicated page and surfaces the conflict note.',
      },
      {
        q: 'How much food does one citizen eat?',
        a: 'The Citizens wiki page states that every free-time period a citizen requires 1.5 kg (0.0015 t) of food from a store.',
      },
    ],
  },
  {
    slug: 'steel',
    title: 'Steel production chain',
    targetBuildingId: 'steel_mill',
    targetResource: 'Steel',
    dailyOutput: 43,
    summary:
      'Expand a steel mill into iron ore, coal ore, processing plants, mines, workers, power, and water using dedicated-page rates.',
    seoTitle: 'Workers & Resources Steel Chain Calculator',
    seoDescription:
      'Free, no sign-up W&R steel chain calculator. Expand a steel mill into iron ore, coal, processing plants, mines, workers, power, and water.',
    walkthrough: [
      'The steel mill dedicated page lists 200 t iron + 357 t coal → 43 t steel per work day.',
      'Iron comes from the iron ore processing plant (225 t iron ore → 105 t iron).',
      'Coal comes from the coal ore processing plant (210 t coal ore → 120 t coal).',
      'Mines list 4.0 t iron ore per worker and 4.2 t coal ore per worker at listed staffing, before deposit quality.',
    ],
    faqs: [
      {
        q: 'Why is steel 43 t here and 40 t on the Buildings table?',
        a: 'The dedicated steel mill page lists 43 t steel and 357 t coal. The Buildings table lists 40 t steel and 375 t coal. Dedicated pages win, and the conflict is shown on the calculator.',
      },
      {
        q: 'Does mine quality change output?',
        a: 'The wiki notes that actual mine output equals listed max multiplied by resource quality at the location. The calculator uses listed maxima unless you lower productivity.',
      },
    ],
  },
  {
    slug: 'oil-refinery',
    title: 'Oil refinery chain',
    targetBuildingId: 'oil_refinery',
    targetResource: 'Fuel',
    dailyOutput: 125,
    summary:
      'Size pumpjacks and oil refineries from verified rates: one pumpjack lists 7.0 t oil, and one refinery converts 250 t oil into 125 t fuel and 75 t bitumen.',
    seoTitle: 'Workers & Resources Oil Refinery Calculator',
    seoDescription:
      'Free, no sign-up W&R oil chain calculator: one pumpjack lists 7.0 t oil, and one refinery turns 250 t oil into 125 t fuel and 75 t bitumen.',
    walkthrough: [
      'Pumpjack output is recorded as 7.0 t oil per work day with 0 workers and 0.065 MWh.',
      'The oil refinery consumes 250 t oil and produces 125 t fuel plus 75 t bitumen, with 500 workers.',
      'Bitumen is a co-product. Asphalt plants consume bitumen and gravel.',
    ],
    faqs: [
      {
        q: 'Does the calculator hide bitumen?',
        a: 'No. Fuel is the default target, and leftover bitumen is listed as a byproduct.',
      },
      {
        q: 'Are pumpjack workers required?',
        a: 'The verified extract lists 0 workers for the pumpjack. Electricity is listed as 0.065 MWh per day.',
      },
    ],
  },
  {
    slug: 'clothes',
    title: 'Clothes production chain',
    targetBuildingId: 'clothing_factory',
    targetResource: 'Clothes',
    dailyOutput: 1.2,
    summary:
      'Trace clothes back through fabric, crops, and chemicals using fabric factory and clothing factory wiki rates.',
    seoTitle: 'Workers & Resources Clothes Chain Calculator',
    seoDescription:
      'Free, no sign-up W&R clothes chain calculator. Trace clothes through fabric, crops, and chemicals using verified factory wiki rates.',
    walkthrough: [
      'The clothing factory consumes 2.4 t fabric and produces 1.2 t clothes with 80 workers.',
      'The fabric factory consumes 20 t crops and 0.5 t chemicals to produce 5.0 t fabric with 100 workers.',
      'Chemicals expand into gravel, wood, crops, oil, and water according to the selected chemical plant.',
    ],
    faqs: [
      {
        q: 'Does the wiki list a clothes consumption rate per citizen?',
        a: 'No kilogram amount is given. The food and population planner therefore leaves clothes as a user-adjustable input.',
      },
    ],
  },
  {
    slug: 'alcohol',
    title: 'Alcohol production chain',
    targetBuildingId: 'distillery',
    targetResource: 'Alcohol',
    dailyOutput: 6,
    summary:
      'Plan distillery crop demand from the dedicated page: 30 t crops → 6.0 t alcohol, 100 workers, 13 MWh, 2.0 m³ water.',
    seoTitle: 'Workers & Resources Alcohol Chain Calculator',
    seoDescription:
      'Free, no sign-up W&R alcohol chain calculator: 30 t crops become 6.0 t alcohol, with 100 workers, 13 MWh, and 2.0 m³ water.',
    walkthrough: [
      'The distillery dedicated page lists 30.0 t crops and 6.0 t alcohol per work day.',
      'Crops are a farm input. Use the food and farm planner to size fields for the same crop budget.',
    ],
    faqs: [
      {
        q: 'Is alcohol demand fixed by the wiki?',
        a: 'The verified citizen extract does not give a per-citizen alcohol amount, so planners keep that value user-configurable.',
      },
    ],
  },
  {
    slug: 'chemicals',
    title: 'Chemicals production chain',
    targetBuildingId: 'chemical_plant_large',
    targetResource: 'Chemicals',
    dailyOutput: 9.4,
    summary:
      'Compare small and large chemical plants and expand gravel, wood, crops, oil, and water into a full upstream chain.',
    seoTitle: 'Workers & Resources Chemicals Chain Calculator',
    seoDescription:
      'Free, no sign-up W&R chemicals chain calculator. Compare small and large plants and expand gravel, wood, crops, oil, and water upstream.',
    walkthrough: [
      'The large chemical plant lists 8.4 t gravel, 9.8 t wood, 9.1 t crops, 14.0 t oil, and 119 m³ water → 9.4 t chemicals.',
      'The small chemical plant lists 0.72 t gravel, 0.84 t wood, 0.78 t crops, 1.2 t oil, and 10 m³ water → 0.81 t chemicals.',
      'Dedicated-page values are used where they differ from the Buildings table.',
    ],
    faqs: [
      {
        q: 'Why do chemical plant numbers disagree across wiki pages?',
        a: 'The dedicated Chemical plant page and the Buildings table list different worker and recipe values. This site uses the dedicated page and shows the conflict note.',
      },
    ],
  },
  {
    slug: 'plastics',
    title: 'Plastics production chain',
    targetBuildingId: 'plastics_factory',
    targetResource: 'Plastics',
    dailyOutput: 6.6,
    summary:
      'Use the plastics resource-page maximum of 6.6 t/day and the listed oil and chemical ratios, then expand oil and chemicals upstream.',
    seoTitle: 'Workers & Resources Plastics Chain Calculator',
    seoDescription:
      'Free, no sign-up W&R plastics chain calculator using the 6.6 t/day resource-page maximum and listed oil and chemical input ratios.',
    walkthrough: [
      'The plastics resource page lists 6.6 t/day maximum output.',
      'Inputs are recorded as 4.09 t oil and 0.45 t chemicals per 1 t plastics, scaled to 6.6 t.',
      'The Buildings table lists a different 15 t output with 10 t chemicals and 35 t oil; that conflict is shown, and the resource-page values are used.',
    ],
    faqs: [
      {
        q: 'Why is plastics output 6.6 t instead of 15 t?',
        a: 'The plastics resource page lists 6.6 t/day. The Buildings table lists 15 t. The extract uses the resource page and records the conflict.',
      },
    ],
  },
  {
    slug: 'prefab-panels',
    title: 'Prefab panels chain',
    targetBuildingId: 'prefab_panels_factory',
    targetResource: 'Prefab panels',
    dailyOutput: 71,
    summary:
      'Size prefab panel factories and the cement, gravel, coal, and quarry chain behind them.',
    seoTitle: 'Workers & Resources Prefab Panels Calculator',
    seoDescription:
      'Free, no sign-up W&R prefab panels calculator. Size factories and the cement, gravel, coal, and quarry chain behind 71 t daily output.',
    walkthrough: [
      'The dedicated prefab panels page lists 9.8 t cement + 65 t gravel → 71 t prefab panels.',
      'The wiki infobox also mentions 33 t cement, flagged as a likely copy from construction concrete cost. The calculator uses 9.8 t and shows the conflict.',
    ],
    faqs: [
      {
        q: 'Which cement input is used?',
        a: '9.8 t cement from the dedicated-page consumption used in the verified extract. The 33 t infobox figure is disclosed in the conflict note.',
      },
    ],
  },
  {
    slug: 'bricks-cement',
    title: 'Bricks and cement chain',
    targetBuildingId: 'cement_plant',
    targetResource: 'Cement',
    dailyOutput: 81,
    summary:
      'Plan cement plants, brick factories, gravel processing, and coal supply from verified construction-industry rates.',
    seoTitle: 'Workers & Resources Cement Chain Calculator',
    seoDescription:
      'Free, no sign-up W&R bricks and cement calculator. Plan cement plants, brick factories, gravel processing, and coal from verified rates.',
    walkthrough: [
      'The cement plant lists 22 t coal + 210 t gravel → 81 t cement.',
      'The large cement plant lists 28 t coal + 240 t gravel → 108 t cement.',
      'The brick factory lists 33 t coal → 51 t bricks.',
    ],
    faqs: [
      {
        q: 'Should I use the small or large cement plant?',
        a: 'The production calculator defaults cement to the large plant. You can retarget the small cement plant from the building picker.',
      },
    ],
  },
  {
    slug: 'wood-boards',
    title: 'Wood and boards chain',
    targetBuildingId: 'sawmill',
    targetResource: 'Boards',
    dailyOutput: 140,
    summary:
      'Convert woodcutting-post output into sawmill boards: 189 t wood per post and 180 t wood → 140 t boards per sawmill.',
    seoTitle: 'Workers & Resources Boards Chain Calculator',
    seoDescription:
      'Free, no sign-up W&R wood and boards calculator: 189 t wood per cutting post and 180 t wood become 140 t boards per sawmill work day.',
    walkthrough: [
      'The woodcutting post lists 6.3 t wood per worker × 30 workers = 189 t.',
      'The sawmill lists 180 t wood → 140 t boards with 20 workers and 1.6 MWh.',
    ],
    faqs: [
      {
        q: 'Is woodcutting output affected by forest coverage?',
        a: 'The verified extract records listed maxima. Use the productivity slider if your posts are below the wiki maximum.',
      },
    ],
  },
  {
    slug: 'meat-livestock',
    title: 'Meat and livestock chain',
    targetBuildingId: 'livestock_farm',
    targetResource: 'Livestock',
    dailyOutput: 10,
    summary:
      'Plan livestock farms from dedicated-page rates (20 t crops + 12 m³ water → 10 t livestock) and review the slaughterhouse wiki conflict.',
    seoTitle: 'Workers & Resources Livestock Chain Calculator',
    seoDescription:
      'Free, no sign-up W&R livestock chain calculator: 20 t crops + 12 m³ water become 10 t livestock, with the slaughterhouse wiki conflict shown.',
    walkthrough: [
      'The livestock farm dedicated page lists 20 t crops and 12 m³ water for 10 t livestock, plus a 2.30 m³/day water note.',
      'The slaughterhouse has no dedicated page. The Buildings table lists Livestock 125 t production and Livestock 250 t consumption, which the extract flags as garbled.',
      'Export storage on that table row is Meat 5 t. The calculator does not invent a meat conversion ratio.',
    ],
    faqs: [
      {
        q: 'Why is slaughterhouse output still labeled Livestock?',
        a: 'That is how the Hooded Horse Buildings table currently records the row. The conflict note is shown in full, and 125 t is not treated as verified meat output.',
      },
    ],
  },
  {
    slug: 'electronics',
    title: 'Electronics production chain',
    targetBuildingId: 'electronics_assembly_hall',
    targetResource: 'Electronics',
    dailyOutput: 4.5,
    summary:
      'Expand electronics through electronic components, plastics, steel, chemicals, and mechanical components using Buildings-table rates recorded in the verified extract.',
    seoTitle: 'Workers & Resources Electronics Calculator',
    seoDescription:
      'Free, no sign-up W&R electronics chain calculator. Expand components, plastics, steel, chemicals, and mechanical parts from verified rates.',
    walkthrough: [
      'The electronics assembly hall lists 1.5 t electronic components + 2.25 t plastics + 1.5 t mechanical components → 4.5 t electronics.',
      'The electrical components factory lists 1.5 t plastics + 1.5 t steel + 1.2 t chemicals → 3.75 t electronic components.',
      'The mechanical components factory lists 22 t steel → 15 t mechanical components.',
    ],
    faqs: [
      {
        q: 'Where do these electronics numbers come from?',
        a: 'They are recorded from the Hooded Horse Buildings statistics table because those rows have no separate dedicated-page recipe in the extract. Source type is buildings_table.',
      },
    ],
  },
];

export function getWrChain(slug: string): WrChainPage | undefined {
  return WR_CHAINS.find((c) => c.slug === slug);
}
