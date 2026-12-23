import { describe, expect, it } from 'vitest';
import { eu5Data, eu5Meta } from '../src/lib/eu5/data';
import {
  applyProximityEfficiency,
  artillerySiegeBonus,
  calculateArtillery,
  calculateCapacity,
  calculateCombat,
  calculateControlEffects,
  calculateLoan,
  calculateMaxControl,
  calculateProximity,
  defaultHop,
  landStepBaseCost,
  monthlyNewPops,
  portStepBaseCost,
  projectPopulation,
  seaStepBaseCost,
} from '../src/lib/eu5/engine';

describe('EU5 Patch 1.4.10 verified extract', () => {
  it('records Patch 1.4.10 metadata and four calculators', () => {
    expect(eu5Meta.patch_version).toContain('1.4.10');
    expect(eu5Data.calculators).toHaveLength(4);
  });
});

describe('proximity and control', () => {
  it('matches the wiki worked example with no roads', () => {
    const hops = [defaultHop('land'), defaultHop('land'), defaultHop('land')];
    const result = calculateProximity({ sourceProximity: 100, hops, globalEfficiency: 0 });
    expect(result.hops.every((h) => h.finalCost === 40)).toBe(true);
    expect(result.proximity).toBe(0);
    const control = calculateMaxControl({
      proximity: result.proximity,
      popSatisfaction: 1,
      integration: 'core',
      rank: 'town',
      capital: false,
      buildings: [],
      friendlyArmiesInLocation: false,
      troopsInLocation: 0,
      locationPopulation: 1,
      friendlyArmiesInProvince: false,
      extraMaxControl: 0,
    });
    expect(control.maxControl).toBeCloseTo(0.25);
  });

  it('matches the paved-road worked example', () => {
    const hops = [defaultHop('land'), defaultHop('land'), defaultHop('land')].map((h) => ({
      ...h,
      road: 'paved_road' as const,
    }));
    const result = calculateProximity({ sourceProximity: 100, hops, globalEfficiency: 0 });
    expect(result.hops[0].finalCost).toBe(15);
    expect(result.proximity).toBe(55);
    const control = calculateMaxControl({
      proximity: 55,
      popSatisfaction: 1,
      integration: 'core',
      rank: 'town',
      capital: false,
      buildings: [],
      friendlyArmiesInLocation: false,
      troopsInLocation: 0,
      locationPopulation: 1,
      friendlyArmiesInProvince: false,
      extraMaxControl: 0,
    });
    expect(control.maxControl).toBeCloseTo(0.6625);
  });

  it('applies only the larger of road and river reductions', () => {
    expect(landStepBaseCost('gravel_road', true)).toBe(12);
    expect(landStepBaseCost('railroad', true)).toBe(5);
    expect(landStepBaseCost('none', true)).toBe(12);
  });

  it('scales sea steps from 30 to 5 and ports by river and harbor capacity', () => {
    expect(seaStepBaseCost(0)).toBe(30);
    expect(seaStepBaseCost(1)).toBe(5);
    expect(seaStepBaseCost(0.5)).toBe(17.5);
    expect(portStepBaseCost(false, 0)).toBe(40);
    expect(portStepBaseCost(true, 0)).toBe(12);
    expect(portStepBaseCost(false, 1)).toBe(20);
    expect(portStepBaseCost(true, 1)).toBe(6);
  });

  it('divides step cost by 1 plus proximity efficiency', () => {
    expect(applyProximityEfficiency(40, 0)).toBe(40);
    expect(applyProximityEfficiency(40, 1)).toBe(20);
    const hop = { ...defaultHop('land'), extraLocalEfficiency: 0 };
    const result = calculateProximity({ sourceProximity: 100, hops: [hop], globalEfficiency: 0.25 });
    expect(result.hops[0].finalCost).toBeCloseTo(32);
    expect(result.proximity).toBeCloseTo(68);
  });

  it('applies satisfaction, capital, buildings, and clamps max control', () => {
    const control = calculateMaxControl({
      proximity: 100,
      popSatisfaction: 0,
      integration: 'conquered',
      rank: 'rural',
      capital: true,
      buildings: ['local_council', 'minting_office'],
      friendlyArmiesInLocation: false,
      troopsInLocation: 0,
      locationPopulation: 1,
      friendlyArmiesInProvince: false,
      extraMaxControl: 0,
    });
    expect(control.satisfactionTerm).toBeCloseTo(-0.1);
    expect(control.capitalTerm).toBe(0.2);
    expect(control.buildingsTerm).toBeCloseTo(0.075);
    expect(control.maxControl).toBeCloseTo(0.75 - 0.1 - 0.1 + 0.2 + 0.075);
  });

  it('scales tax, crown power, and Patch 1.4 levies with a 10% floor', () => {
    const mid = calculateControlEffects(0.27, 1000);
    expect(mid.effectiveTaxBase).toBeCloseTo(270);
    expect(mid.localCrownPower).toBeCloseTo(0.27);
    expect(mid.peasantEnfranchisement).toBeCloseTo(0.135);
    expect(mid.marketProtection).toBeCloseTo(0.135);
    expect(mid.militaryWeight).toBeCloseTo(0.27);
    expect(calculateControlEffects(0.04, 100).militaryWeight).toBe(0.1);
  });
});

describe('artillery, siege, and combat', () => {
  it('matches the renaissance fort-2 worked example', () => {
    const result = calculateArtillery({
      age: 'age_2_renaissance',
      fortLevel: 2,
      artilleryCount: 4,
      strengthRatio: 1,
      maxBonus: 5,
      breaches: 0,
      coastalUnblockaded: false,
    });
    expect(result.totalBarrage).toBe(12);
    expect(result.siegeBonus).toBe(2);
    expect(result.diceMin).toBe(1 - 2 + 2);
    expect(result.diceMax).toBe(14 - 2 + 2);
  });

  it('matches the wiki barrage-3 fort table after rounding and the +5 cap', () => {
    const table: Record<number, { fort1: number; fort2: number }> = {
      1: { fort1: 1, fort2: 1 },
      2: { fort1: 2, fort2: 1 },
      3: { fort1: 3, fort2: 2 },
      4: { fort1: 4, fort2: 2 },
      5: { fort1: 5, fort2: 3 },
      6: { fort1: 5, fort2: 3 },
      7: { fort1: 5, fort2: 4 },
    };
    for (const [count, expected] of Object.entries(table)) {
      expect(artillerySiegeBonus(Number(count) * 3, 1, 5)).toBe(expected.fort1);
      expect(artillerySiegeBonus(Number(count) * 3, 2, 5)).toBe(expected.fort2);
    }
  });

  it('uses verified base dice damage formulas', () => {
    const combat = calculateCombat({ roll: 9, terrainDice: -1, crossingDice: -1, menInRegiment: 1000 });
    expect(combat.diceImpactStrength).toBe(10 + (9 - 1 - 1 - 1) * 2);
    expect(combat.diceImpactMorale).toBeCloseTo(0.05 + (9 - 1 - 1 - 1) * 0.01);
    expect(combat.scaledStrengthDamage).toBe(combat.diceImpactStrength);
  });
});

describe('population growth and capacity', () => {
  it('rounds monthly births up as in the wiki example', () => {
    expect(monthlyNewPops(10000, 0.01)).toBe(9);
  });

  it('applies verified growth modifiers on top of a user-supplied base rate', () => {
    const result = projectPopulation({
      pops: 10000,
      baseAnnualGrowth: 0.01,
      rural: true,
      prosperity: 0.002,
      food: 'cheap',
      starving: false,
      looted: false,
      warExhaustion: 0,
      applyMaxAbundantFreeLand: false,
      foodStorageMonths: 0,
      approachingCapacity: false,
      overpopulated: false,
      months: 1,
    });
    expect(result.netAnnualGrowth).toBeCloseTo(0.01 + 0.001 + 0.002 + 0.002);
    expect(result.monthlyNewPops).toBe(Math.ceil((10000 * result.netAnnualGrowth) / 12));
  });

  it('caps growth at zero when overpopulated', () => {
    const result = projectPopulation({
      pops: 10000,
      baseAnnualGrowth: 0.02,
      rural: false,
      prosperity: 0,
      food: 'none',
      starving: false,
      looted: false,
      warExhaustion: 0,
      applyMaxAbundantFreeLand: false,
      foodStorageMonths: 0,
      approachingCapacity: false,
      overpopulated: true,
      months: 12,
    });
    expect(result.netAnnualGrowth).toBe(0);
    expect(result.projectedPops).toBe(10000);
  });

  it('lists verified capacity modifiers and estimates from a user base', () => {
    const cap = calculateCapacity({
      baseCapacity: 10000,
      rank: 'town',
      capital: true,
      coastal: true,
      development: 10,
      climate: 'oceanic',
      vegetation: 'farmlands',
    });
    expect(cap.rankFlat).toBe(20000);
    expect(cap.rankPercent).toBe(0.1);
    expect(cap.capitalPercent).toBe(0.1);
    expect(cap.coastalPercent).toBe(0.25);
    expect(cap.developmentPercent).toBeCloseTo(0.25);
    expect(cap.climatePercent).toBe(1);
    expect(cap.vegetationFlat).toBe(100000);
    expect(cap.estimatedCapacity).toBeCloseTo((10000 + 20000 + 100000) * (1 + 0.1 + 0.1 + 0.25 + 0.25 + 1));
  });
});

describe('loans', () => {
  it('uses the labelled principal times rate approximation and estate default term', () => {
    const loan = calculateLoan({
      principal: 1000,
      loanCount: 1,
      interestRate: 0.1,
      termMonths: 60,
    });
    expect(loan.totalInterest).toBeCloseTo(100);
    expect(loan.totalRepayment).toBeCloseTo(1100);
    expect(loan.monthlyRepayment).toBeCloseTo(1100 / 60);
    expect(loan.monthlyInterest).toBeCloseTo(100 / 60);
  });

  it('clamps interest to 1–25% and term to 12–360 months', () => {
    const loan = calculateLoan({
      principal: 500,
      loanCount: 2,
      interestRate: 0.4,
      termMonths: 8,
    });
    expect(loan.interestRate).toBe(0.25);
    expect(loan.termMonths).toBe(12);
    expect(loan.totalPrincipal).toBe(1000);
  });
});
