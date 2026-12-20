import { describe, expect, it } from 'vitest';
import {
  bessemerRecipe,
  calculateBuilding,
  combineProductionMethods,
  economyOfScaleBonus,
  economyOfScaleCap,
  selectedMethods,
  throughputMultiplier,
} from '../src/lib/vic3/engine';
import { defaultPmSelection, vic3Buildings, vic3Data, vic3Goods } from '../src/lib/vic3/data';

const noEos = {
  mechanizedWorkshops: false,
  shiftWork: false,
  transportationInfrastructureIii: false,
  companyOwned: false,
};

describe('Victoria 3 v1.15 verified math', () => {
  it('loads 19 buildings, 52 goods, and 153 production methods', () => {
    expect(vic3Buildings).toHaveLength(19);
    expect(vic3Goods).toHaveLength(52);
    const pmCount = vic3Buildings.reduce(
      (s, b) => s + b.pm_groups.reduce((n, g) => n + g.production_methods.length, 0),
      0,
    );
    expect(pmCount).toBe(153);
  });

  it('records Bessemer Process as Iron 60 + Coal 30 → Steel 90', () => {
    const pm = bessemerRecipe();
    expect(pm.weekly_inputs.find((i) => i.good === 'iron')?.amount).toBe(60);
    expect(pm.weekly_inputs.find((i) => i.good === 'coal')?.amount).toBe(30);
    expect(pm.weekly_outputs.find((o) => o.good === 'steel')?.amount).toBe(90);
  });

  it('caps economy of scale and does not scale workforce with throughput', () => {
    expect(economyOfScaleCap(noEos)).toBe(20);
    expect(
      economyOfScaleCap({
        mechanizedWorkshops: true,
        shiftWork: true,
        transportationInfrastructureIii: true,
        companyOwned: true,
      }),
    ).toBe(70);
    expect(economyOfScaleBonus(25, noEos)).toBe(20);
    expect(economyOfScaleBonus(10, noEos)).toBe(10);
    expect(vic3Data.throughput.scales_workforce).toBe(false);

    const steel = vic3Buildings.find((b) => b.id === 'steel_mills')!;
    const selected = {
      ...defaultPmSelection(steel),
      'Steelmaking Process': 'pm_bessemer_process',
    };
    const base = calculateBuilding({
      buildingId: 'steel_mills',
      selectedPmIds: selected,
      level: 1,
      eos: noEos,
      extraThroughputPct: 0,
      priceModifierPct: 0,
      annualWage: 0,
    });
    const boosted = calculateBuilding({
      buildingId: 'steel_mills',
      selectedPmIds: selected,
      level: 1,
      eos: noEos,
      extraThroughputPct: 50,
      priceModifierPct: 0,
      annualWage: 0,
    });
    expect(base.employees).toBe(boosted.employees);
    expect(base.throughputMultiplier).toBeCloseTo(1.01, 8);
    expect(boosted.throughputMultiplier).toBeCloseTo(1.51, 8);
    expect(boosted.weeklyOutputs.find((o) => o.good === 'steel')!.scaled).toBeCloseTo(90 * 1.51, 6);
    expect(boosted.weeklyInputs.find((i) => i.good === 'iron')!.scaled).toBeCloseTo(60 * 1.51, 6);
    expect(base.weeklyOutputs.find((o) => o.good === 'steel')!.scaled).toBeCloseTo(90 * 1.01, 6);
    expect(throughputMultiplier(20, noEos, 0)).toBeCloseTo(1.2, 8);
  });

  it('applies signed negative PM deltas for Canned Fish and Steam Donkey', () => {
    const food = vic3Buildings.find((b) => b.id === 'food_industries')!;
    const canned = selectedMethods('food_industries', {
      ...defaultPmSelection(food),
      Base: 'pm_bakery',
      Canning: 'pm_cannery_fish',
    });
    const combined = combineProductionMethods(canned);
    expect(combined.inputs.get('grain')).toBe(20);
    expect(combined.inputs.get('fish')).toBe(30);
    expect(combined.outputs.get('groceries')).toBe(75);

    const coal = vic3Buildings.find((b) => b.id === 'coal_mines')!;
    const donkey = selectedMethods('coal_mines', {
      ...defaultPmSelection(coal),
      'Mining Equipment': 'pm_picks_and_shovels_building_coal_mine',
      'Steam Automation': 'pm_steam_donkey_building_coal_mine',
    });
    const mine = combineProductionMethods(donkey);
    expect(mine.outputs.get('coal')).toBe(22);
    expect(mine.inputs.get('engines')).toBe(1);
  });
});
