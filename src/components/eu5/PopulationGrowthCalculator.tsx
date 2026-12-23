import { useMemo, useState } from 'react';
import { fmt, fmtPct } from '../../lib/format';
import { calculateCapacity, projectPopulation } from '../../lib/eu5/engine';
import type { CapacityClimate, CapacityRank, CapacityVegetation, FoodStatus } from '../../lib/eu5/types';
import { Notes, Num, Row, Stat, Toggle, inputClass } from './ui';

export default function PopulationGrowthCalculator() {
  const [pops, setPops] = useState(10000);
  const [baseGrowthPct, setBaseGrowthPct] = useState(1);
  const [rural, setRural] = useState(false);
  const [prosperity, setProsperity] = useState(0);
  const [food, setFood] = useState<FoodStatus>('none');
  const [starving, setStarving] = useState(false);
  const [looted, setLooted] = useState(false);
  const [warExhaustion, setWarExhaustion] = useState(0);
  const [freeLandMax, setFreeLandMax] = useState(false);
  const [foodStorage, setFoodStorage] = useState(0);
  const [approaching, setApproaching] = useState(false);
  const [months, setMonths] = useState(12);

  const [baseCapacity, setBaseCapacity] = useState(10000);
  const [rank, setRank] = useState<CapacityRank>('rural');
  const [capital, setCapital] = useState(false);
  const [coastal, setCoastal] = useState(false);
  const [development, setDevelopment] = useState(0);
  const [climate, setClimate] = useState<CapacityClimate>('none');
  const [vegetation, setVegetation] = useState<CapacityVegetation>('none');

  const capacity = useMemo(
    () =>
      calculateCapacity({
        baseCapacity,
        rank,
        capital,
        coastal,
        development,
        climate,
        vegetation,
      }),
    [baseCapacity, rank, capital, coastal, development, climate, vegetation],
  );

  const overpopulated = pops > capacity.estimatedCapacity && capacity.estimatedCapacity > 0;

  const growth = useMemo(
    () =>
      projectPopulation({
        pops,
        baseAnnualGrowth: baseGrowthPct / 100,
        rural,
        prosperity,
        food,
        starving,
        looted,
        warExhaustion,
        applyMaxAbundantFreeLand: freeLandMax,
        foodStorageMonths: foodStorage,
        approachingCapacity: approaching,
        overpopulated,
        months,
      }),
    [pops, baseGrowthPct, rural, prosperity, food, starving, looted, warExhaustion, freeLandMax, foodStorage, approaching, overpopulated, months],
  );

  return (
    <div className="space-y-6">
      <div className="panel grid gap-4 p-4 md:grid-cols-2">
        <Num label="Starting population" value={pops} onChange={setPops} min={0} />
        <Num label="Base annual growth rate from your game (%)" value={baseGrowthPct} onChange={setBaseGrowthPct} step={0.01} />
        <Num label="Projection length (months)" value={months} onChange={setMonths} min={0} />
        <Toggle label="Rural settlement (+0.1% growth)" checked={rural} onChange={setRural} />
        <label className="text-sm">
          Prosperity modifier: {fmtPct(prosperity * 100, 2)} (max +0.2%, down to −0.5%)
          <input
            type="range"
            min={-0.005}
            max={0.002}
            step={0.0001}
            value={prosperity}
            onChange={(e) => setProsperity(Number(e.target.value))}
            className="mt-2 w-full"
          />
        </label>
        <label className="text-sm">
          Food status
          <select className={inputClass} value={food} onChange={(e) => setFood(e.target.value as FoodStatus)}>
            <option value="none">Neither cheap nor expensive listed</option>
            <option value="cheap">Cheap food in location (+0.2%)</option>
            <option value="expensive">Expensive food in location (−0.1%)</option>
          </select>
        </label>
        <Toggle label="Province starving (−2.5%)" checked={starving} onChange={setStarving} />
        <Toggle label="Looted (−0.5%)" checked={looted} onChange={setLooted} />
        <Num label="War exhaustion points (−0.03% growth per point)" value={warExhaustion} onChange={setWarExhaustion} min={0} step={0.1} />
        <Toggle label="Apply maximum abundant free land (+2.0%; scaling curve undocumented)" checked={freeLandMax} onChange={setFreeLandMax} />
        <Num label="Months of food stored in province (0–120)" value={foodStorage} onChange={setFoodStorage} min={0} max={120} />
        <Toggle label="Approaching capacity (−0.5%)" checked={approaching} onChange={setApproaching} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Net annual growth" value={fmtPct(growth.netAnnualGrowth * 100, 3)} />
        <Stat label="New pops this month" value={fmt(growth.monthlyNewPops, 0)} />
        <Stat label={`Population after ${months} months`} value={fmt(growth.projectedPops, 0)} />
        <Stat label="Capacity estimate" value={fmt(capacity.estimatedCapacity, 0)} />
      </div>

      {overpopulated && (
        <p className="panel border-[#fb7185]/40 p-4 text-sm text-[#fb7185]">
          Population is above the capacity estimate, so growth is capped at zero. Migration away is mentioned by the wiki but has no verified monthly formula here.
        </p>
      )}

      <div className="panel grid gap-4 p-4 md:grid-cols-2">
        <h3 className="md:col-span-2 font-semibold text-[#7eb6ff]">Population capacity modifiers</h3>
        <Num label="In-game base capacity (wiki omits the base value)" value={baseCapacity} onChange={setBaseCapacity} min={0} />
        <label className="text-sm">
          Location rank
          <select className={inputClass} value={rank} onChange={(e) => setRank(e.target.value as CapacityRank)}>
            <option value="rural">Rural (no rank flat or %)</option>
            <option value="town">Town (+20,000 and +10%)</option>
            <option value="city">City (+100,000 and +25%)</option>
            <option value="megalopolis">Megalopolis (+400,000 and +50%)</option>
          </select>
        </label>
        <Toggle label="Capital (+10%)" checked={capital} onChange={setCapital} />
        <Toggle label="Coastal (+25%)" checked={coastal} onChange={setCoastal} />
        <Num label="Development (+2.5% capacity per point)" value={development} onChange={setDevelopment} min={0} />
        <label className="text-sm">
          Climate
          <select className={inputClass} value={climate} onChange={(e) => setClimate(e.target.value as CapacityClimate)}>
            <option value="none">None selected</option>
            <option value="arctic">Arctic (−33%)</option>
            <option value="continental">Continental (+50%)</option>
            <option value="mediterranean">Mediterranean (+150%)</option>
            <option value="oceanic">Oceanic (+100%)</option>
            <option value="cold_arid">Cold arid (value omitted — see wiki)</option>
            <option value="subtropical">Subtropical (+100%)</option>
            <option value="tropical">Tropical (+50%)</option>
          </select>
        </label>
        <label className="text-sm">
          Vegetation
          <select className={inputClass} value={vegetation} onChange={(e) => setVegetation(e.target.value as CapacityVegetation)}>
            <option value="none">None selected</option>
            <option value="desert">Desert (+10,000)</option>
            <option value="sparse">Sparse (+25,000)</option>
            <option value="grasslands">Grasslands (+50,000)</option>
            <option value="farmlands">Farmlands (+100,000)</option>
            <option value="woods">Woods (+50,000)</option>
            <option value="forest">Forest (+25,000)</option>
            <option value="jungle">Jungle (+50,000)</option>
          </select>
        </label>
      </div>

      <div className="panel p-4">
        <h3 className="mb-2 font-semibold text-[#7eb6ff]">Capacity breakdown</h3>
        <Row label="User base capacity" value={fmt(baseCapacity, 0)} />
        <Row label="Rank flat" value={fmt(capacity.rankFlat, 0)} />
        <Row label="Vegetation flat" value={fmt(capacity.vegetationFlat, 0)} />
        <Row label="Rank %" value={fmtPct(capacity.rankPercent * 100)} />
        <Row label="Capital %" value={fmtPct(capacity.capitalPercent * 100)} />
        <Row label="Coastal %" value={fmtPct(capacity.coastalPercent * 100)} />
        <Row label="Development %" value={fmtPct(capacity.developmentPercent * 100)} />
        <Row label="Climate %" value={capacity.climateOmitted ? 'omitted' : fmtPct((capacity.climatePercent ?? 0) * 100)} />
        <Row label="Planning estimate" value={fmt(capacity.estimatedCapacity, 0)} />
      </div>

      <Notes>
        <p>Monthly births = ceil(pops × annual growth rate / 12). Wiki example: 10,000 pops at 1% growth → 8.33, rounded up to 9 per month.</p>
        <p>The wiki does not state a base population growth rate. Enter the annual rate from your game, then apply the verified Patch 1.4.10 modifiers.</p>
        <p>Rural +0.1%. Prosperity scales up to +0.2% and down to −0.5%. Cheap food +0.2%. Expensive food −0.1%. Starvation −2.5%. Looted −0.5%. War exhaustion −0.03% per point.</p>
        <p>Food storage adds +0.08% per 12 months stored, up to 120 months (wiki reference v1.1.10). Abundant free land is +2.0% in game data at maximum; the scaling curve is undocumented, so only the maximum is offered as a toggle.</p>
        <p>Available free land is omitted because wiki prose and game data conflict. FOOD_SURPLUS_POP_GROWTH, FOOD_STORAGE_POP_GROWTH, and GROWTH_DAMPING_START are define names only and are not used as formulas.</p>
        <p>Population capacity base and the full stacking formula are omitted. This planner adds verified flats to the base you type, then applies verified percents: (base + flats) × (1 + percents). Treat the estimate as a planning aid and compare it with the in-game capacity tooltip.</p>
        <p>Cold arid climate is listed as “see wiki” in the extract, so no numeric climate modifier is applied for that option.</p>
      </Notes>
    </div>
  );
}
