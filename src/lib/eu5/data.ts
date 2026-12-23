import raw from '../../data/eu5_data.json';

export const eu5Data = raw;
export const eu5Meta = eu5Data.metadata;
export const eu5Calculators = eu5Data.calculators;

export const proximityCalc = eu5Calculators.find((c) => c.slug === 'eu5-proximity-control-calculator')!;
export const popCalc = eu5Calculators.find((c) => c.slug === 'eu5-population-growth-calculator')!;
export const loanCalc = eu5Calculators.find((c) => c.slug === 'eu5-loan-calculator')!;
export const artilleryCalc = eu5Calculators.find((c) => c.slug === 'eu5-artillery-siege-calculator')!;

export const PATCH_LABEL = 'Patch 1.4.10';
export const PATCH_DATE = '2026-12-09';

export const EU5_ROUTES = [
  {
    href: '/europa-universalis-5/proximity-control-calculator/',
    title: 'Proximity & Control Calculator',
    blurb: 'Route hops, roads, rivers, ports, sea presence, max control, and Patch 1.4 levy scaling.',
    keywords: 'eu5 proximity calculator, eu5 control calculator',
  },
  {
    href: '/europa-universalis-5/artillery-siege-calculator/',
    title: 'Artillery & Siege Calculator',
    blurb: 'Patch 1.4 barrage bonus, fort breakpoints, siege dice range, and base combat dice damage.',
    keywords: 'eu5 artillery calculator, eu5 combat calculator',
  },
  {
    href: '/europa-universalis-5/population-growth-calculator/',
    title: 'Population Growth & Capacity Planner',
    blurb: 'Monthly pop births from a user-supplied growth rate plus verified capacity modifiers.',
    keywords: 'eu5 pop growth calculator',
  },
  {
    href: '/europa-universalis-5/loan-calculator/',
    title: 'Loan & Debt Calculator',
    blurb: 'User-entered principal, 1–25% interest, 12–360 month terms, and bankruptcy penalties.',
    keywords: 'eu5 loan calculator',
  },
] as const;

export const HUB_FAQS = [
  {
    q: 'Which Europa Universalis V patch do these calculators use?',
    a: 'Every formula and constant is taken from the bundled Patch 1.4.10 extract verified on 2026-12-23 against eu5.paradoxwikis.com, Module:Defines/List, and Module:Modifier/List. Patch 1.4.10 was released on 2026-12-09.',
  },
  {
    q: 'Are these official Paradox Interactive tools?',
    a: 'No. Production Chain Tools is an unofficial fan-made calculator hub. It is not affiliated with, endorsed by, or sponsored by Paradox Interactive or Paradox Development Studio.',
  },
  {
    q: 'Why do some fields ask me to type an in-game value?',
    a: 'If the verified extract marks a mechanic as omitted, the calculator leaves that field as a user input. Examples include monthly control drift, base population growth, population capacity base, estate or bank loan size, and military tactics damage reduction.',
  },
  {
    q: 'How is EU5 proximity converted into max control?',
    a: 'Each remaining proximity point contributes 0.75% max control. Pop satisfaction ranges from −10% at 0% satisfaction to 0% at 100%. Integration, location rank, capital (+20%), and listed buildings are then added and the result is clamped to 0–100%.',
  },
  {
    q: 'How does the Patch 1.4 artillery siege bonus work?',
    a: 'Total barrage is artillery count times the age barrage value, scaled by regiment strength. The siege bonus is that total divided by 3 times fort level, rounded to the nearest integer, and capped at +5 unless you raise the cap.',
  },
];
