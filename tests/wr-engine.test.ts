import { describe, expect, it } from 'vitest';
import {
  calcProfit,
  dailyFoodDemandTonnes,
  fieldYieldTonnes,
  foodFactoryRecipe,
  planFarm,
  planProductionChain,
} from '../src/lib/wr/engine';
import { wrBuildings, wrData } from '../src/lib/wr/data';

describe('Workers & Resources verified math', () => {
  it('loads 39 buildings and 51 wiki resources', () => {
    expect(wrBuildings).toHaveLength(39);
    expect(wrData.resources_listed_on_wiki).toHaveLength(51);
  });

  it('uses Food factory 42 t crops → 20 t food', () => {
    const recipe = foodFactoryRecipe();
    expect(recipe.cropsIn).toBe(42);
    expect(recipe.foodOut).toBe(20);
    expect(recipe.workers).toBe(170);
  });

  it('scales field yields with fertility and keeps verified 100% values', () => {
    expect(fieldYieldTonnes('small', 100)).toBe(33);
    expect(fieldYieldTonnes('medium', 100)).toBe(100);
    expect(fieldYieldTonnes('big', 100)).toBe(300);
    expect(fieldYieldTonnes('big', 50)).toBe(150);
  });

  it('uses 1.5 kg food per citizen free-time period', () => {
    expect(wrData.citizens.food.amount_kg_per_free_time_period).toBe(1.5);
    expect(dailyFoodDemandTonnes(1000, 1)).toBeCloseTo(1.5, 8);
    expect(dailyFoodDemandTonnes(1000, 2)).toBeCloseTo(3.0, 8);
  });

  it('plans food factories from citizen demand without inventing meat rates', () => {
    const plan = planFarm({
      citizens: 1000,
      freeTimePeriodsPerDay: 1,
      fertilityPct: 100,
      seasonsEnabled: true,
      harvestsPerYearWhenSeasonsOff: 1,
      smallFields: 0,
      mediumFields: 0,
      bigFields: 0,
      meatKgPerPeriod: 0,
      clothesKgPerPeriod: 0,
      alcoholKgPerPeriod: 0,
      productivityPct: 100,
    });
    expect(plan.dailyFoodT).toBeCloseTo(1.5, 8);
    expect(plan.foodFactoriesExact).toBeCloseTo(1.5 / 20, 8);
    expect(plan.dailyCropsForFoodT).toBeCloseTo((1.5 / 20) * 42, 8);
    expect(plan.harvestsPerYear).toBe(1);
    expect(plan.winterBufferFoodT).toBeCloseTo(1.5 * 365, 6);
  });

  it('expands a steel mill into iron and coal upstream buildings', () => {
    const plan = planProductionChain({
      targetBuildingId: 'steel_mill',
      targetResource: 'Steel',
      factoryCount: 1,
      productivityPct: 100,
    });
    const mill = plan.buildings.find((b) => b.buildingId === 'steel_mill');
    expect(mill?.outputs.find((o) => o.resource === 'Steel')?.amount).toBe(43);
    expect(plan.buildings.some((b) => b.buildingId === 'iron_ore_processing_plant')).toBe(true);
    expect(plan.buildings.some((b) => b.buildingId === 'coal_ore_processing_plant')).toBe(true);
    expect(plan.totals.workers).toBeGreaterThan(500);
    expect(plan.byproducts.some((b) => b.resource === 'Steel')).toBe(false);
  });

  it('treats crops as a raw farm input for the food factory', () => {
    const plan = planProductionChain({
      targetBuildingId: 'food_factory',
      targetResource: 'Food',
      factoryCount: 1,
      productivityPct: 100,
    });
    expect(plan.rawInputs.find((r) => r.resource === 'Crops')?.amount).toBe(42);
    expect(plan.buildings.find((b) => b.buildingId === 'food_factory')?.outputs[0]?.amount).toBe(20);
  });

  it('caps profit throughput at listed staffing', () => {
    const prices = { steel: 100, iron: 100, coal: 100 };
    const capped = calcProfit({
      buildingId: 'steel_mill',
      workers: 900,
      productivityPct: 100,
      exportPrices: prices,
      importPrices: prices,
    });
    const listed = calcProfit({
      buildingId: 'steel_mill',
      workers: 500,
      productivityPct: 100,
      exportPrices: prices,
      importPrices: prices,
    });
    expect(capped.dailyNet).toBe(listed.dailyNet);
    expect(capped.profitPerWorker).toBe(listed.profitPerWorker);
  });
});
