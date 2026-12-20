import { useMemo, useState } from 'react';
import { fmt } from '../../lib/format';
import { wrData } from '../../lib/wr/data';
import { fieldYieldTonnes, planFarm } from '../../lib/wr/engine';

export default function FoodFarmCalculator() {
  const [citizens, setCitizens] = useState(1000);
  const [periods, setPeriods] = useState(1);
  const [fertility, setFertility] = useState(100);
  const [seasons, setSeasons] = useState(true);
  const [harvestsOff, setHarvestsOff] = useState(1);
  const [small, setSmall] = useState(0);
  const [medium, setMedium] = useState(0);
  const [big, setBig] = useState(4);
  const [meat, setMeat] = useState(0);
  const [clothes, setClothes] = useState(0);
  const [alcohol, setAlcohol] = useState(0);
  const [productivity, setProductivity] = useState(100);

  const plan = useMemo(
    () =>
      planFarm({
        citizens,
        freeTimePeriodsPerDay: periods,
        fertilityPct: fertility,
        seasonsEnabled: seasons,
        harvestsPerYearWhenSeasonsOff: harvestsOff,
        smallFields: small,
        mediumFields: medium,
        bigFields: big,
        meatKgPerPeriod: meat,
        clothesKgPerPeriod: clothes,
        alcoholKgPerPeriod: alcohol,
        productivityPct: productivity,
      }),
    [citizens, periods, fertility, seasons, harvestsOff, small, medium, big, meat, clothes, alcohol, productivity],
  );

  return (
    <div className="space-y-6">
      <div className="panel grid gap-4 p-4 md:grid-cols-2">
        <Num label="Citizens" value={citizens} onChange={setCitizens} />
        <Num label="Free-time periods / day" value={periods} onChange={setPeriods} step={0.5} />
        <label className="text-sm">
          Fertility: {fertility}%
          <input type="range" min={0} max={100} value={fertility} onChange={(e) => setFertility(Number(e.target.value))} className="mt-2 w-full" />
        </label>
        <label className="text-sm">
          Factory productivity: {productivity}%
          <input type="range" min={10} max={100} value={productivity} onChange={(e) => setProductivity(Number(e.target.value))} className="mt-2 w-full" />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={seasons} onChange={(e) => setSeasons(e.target.checked)} />
          Seasons enabled (1 harvest/year, planting {wrData.farming.seasons.planting_window})
        </label>
        {!seasons && <Num label="Harvests / year (wiki does not fix this when seasons are off)" value={harvestsOff} onChange={setHarvestsOff} />}
        <Num label="Small fields in mix (33 t at 100%)" value={small} onChange={setSmall} />
        <Num label="Medium fields in mix (100 t at 100%)" value={medium} onChange={setMedium} />
        <Num label="Big fields in mix (300 t at 100%)" value={big} onChange={setBig} />
        <label className="text-sm">
          Meat kg / free-time period (wiki has no kg constant): {meat}
          <input type="range" min={0} max={3} step={0.1} value={meat} onChange={(e) => setMeat(Number(e.target.value))} className="mt-2 w-full" />
        </label>
        <label className="text-sm">
          Clothes kg / free-time period (wiki has no kg constant): {clothes}
          <input type="range" min={0} max={1} step={0.05} value={clothes} onChange={(e) => setClothes(Number(e.target.value))} className="mt-2 w-full" />
        </label>
        <label className="text-sm">
          Alcohol kg / free-time period (wiki has no kg constant): {alcohol}
          <input type="range" min={0} max={1} step={0.05} value={alcohol} onChange={(e) => setAlcohol(Number(e.target.value))} className="mt-2 w-full" />
        </label>
      </div>

      <p className="text-sm text-[#c5d0e0]">
        Verified food rate: {wrData.citizens.food.source_quote} The wiki does not fix meat, clothes, or alcohol kilograms per citizen; those sliders stay at 0 until you set a planning value.
      </p>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Daily food" value={`${fmt(plan.dailyFoodT, 3)} t`} />
        <Stat label="Annual food" value={`${fmt(plan.annualFoodT)} t`} />
        <Stat label="Food factories" value={`${fmt(plan.foodFactoriesExact)} / ${plan.foodFactoriesCeil}`} />
        <Stat label="Food factory workers" value={fmt(plan.foodFactoryWorkers, 0)} />
        <Stat label="Annual crops for food" value={`${fmt(plan.annualCropsForFoodT)} t`} />
        <Stat label="Mix harvest / year" value={`${fmt(plan.annualHarvestT)} t`} />
        <Stat label="Winter crop buffer" value={`${fmt(plan.winterBufferCropsT)} t`} />
        <Stat label="Winter food buffer" value={`${fmt(plan.winterBufferFoodT)} t`} />
      </div>

      <div className="panel p-4 text-sm">
        <h3 className="mb-2 font-semibold text-[#f0b429]">Field counts for the food crop budget</h3>
        <p>At {fertility}% fertility: small {fmt(fieldYieldTonnes('small', fertility))} t, medium {fmt(fieldYieldTonnes('medium', fertility))} t, big {fmt(fieldYieldTonnes('big', fertility))} t per harvest.</p>
        <p className="mt-2">Uniform-size counts: {fmt(plan.fieldsNeeded.small, 0)} small, {fmt(plan.fieldsNeeded.medium, 0)} medium, or {fmt(plan.fieldsNeeded.big, 0)} big fields.</p>
        <p className="mt-2 text-[#c5d0e0]">{plan.fieldsNeeded.note}</p>
      </div>

      {(meat > 0 || clothes > 0 || alcohol > 0) && (
        <div className="panel p-4 text-sm">
          <h3 className="mb-2 font-semibold text-[#3dd68c]">Optional goods from your sliders</h3>
          <p>Meat {fmt(plan.meatDailyT, 3)} t/day → {fmt(plan.livestockFarmsCeil, 0)} livestock farms at the dedicated-page 10 t livestock rate. Slaughterhouse counts are shown only as a planning hint because the wiki table labels that row Livestock, not Meat.</p>
          <p>Clothes {fmt(plan.clothesDailyT, 3)} t/day → {fmt(plan.clothingFactoriesCeil, 0)} clothing factories.</p>
          <p>Alcohol {fmt(plan.alcoholDailyT, 3)} t/day → {fmt(plan.distilleriesCeil, 0)} distilleries.</p>
        </div>
      )}

      <ul className="space-y-1 text-xs text-[#c5d0e0]">
        {plan.notes.map((n) => (
          <li key={n}>• {n}</li>
        ))}
      </ul>
    </div>
  );
}

function Num({
  label,
  value,
  onChange,
  step = 1,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  step?: number;
}) {
  return (
    <label className="text-sm">
      {label}
      <input
        type="number"
        min={0}
        step={step}
        className="mt-1 w-full rounded-md border border-[#2a3a55] bg-[#0b1220] px-3 py-2"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="panel p-4">
      <div className="text-xs uppercase tracking-wide text-[#c5d0e0]">{label}</div>
      <div className="mt-1 font-mono text-lg text-[#f0b429]">{value}</div>
    </div>
  );
}
