import { useMemo, useState } from 'react';
import { fmt, fmtMoney } from '../../lib/format';
import { defaultPmSelection, goodName, vic3Buildings, vic3Data } from '../../lib/vic3/data';
import { calculateBuilding } from '../../lib/vic3/engine';
import type { EosToggles } from '../../lib/vic3/types';

interface Props {
  initialBuildingId?: string;
}

export default function BuildingCalculator({ initialBuildingId = 'steel_mills' }: Props) {
  const [buildingId, setBuildingId] = useState(initialBuildingId);
  const building = vic3Buildings.find((b) => b.id === buildingId) ?? vic3Buildings[0];
  const [selected, setSelected] = useState<Record<string, string>>(() => defaultPmSelection(building));
  const [level, setLevel] = useState(1);
  const [eos, setEos] = useState<EosToggles>({
    mechanizedWorkshops: false,
    shiftWork: false,
    transportationInfrastructureIii: false,
    companyOwned: false,
  });
  const [extra, setExtra] = useState(0);
  const [priceMod, setPriceMod] = useState(0);
  const [wage, setWage] = useState(0);

  const result = useMemo(
    () =>
      calculateBuilding({
        buildingId: building.id,
        selectedPmIds: selected,
        level,
        eos,
        extraThroughputPct: extra,
        priceModifierPct: priceMod,
        annualWage: wage,
      }),
    [building.id, selected, level, eos, extra, priceMod, wage],
  );

  function changeBuilding(id: string) {
    const next = vic3Buildings.find((b) => b.id === id) ?? vic3Buildings[0];
    setBuildingId(next.id);
    setSelected(defaultPmSelection(next));
  }

  return (
    <div className="space-y-6">
      <div className="panel grid gap-4 p-4 md:grid-cols-2">
        <label className="text-sm">
          Building
          <select
            className="mt-1 w-full rounded-md border border-[#2a3a55] bg-[#0b1220] px-3 py-2"
            value={building.id}
            onChange={(e) => changeBuilding(e.target.value)}
          >
            {vic3Buildings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          Building level: {level}
          <input type="range" min={1} max={100} value={level} onChange={(e) => setLevel(Number(e.target.value))} className="mt-2 w-full" />
        </label>
        {building.pm_groups.map((g) => (
          <label key={g.group} className="text-sm">
            {g.group}
            <select
              className="mt-1 w-full rounded-md border border-[#2a3a55] bg-[#0b1220] px-3 py-2"
              value={selected[g.group]}
              onChange={(e) => setSelected({ ...selected, [g.group]: e.target.value })}
            >
              {g.production_methods.map((pm) => (
                <option key={pm.id} value={pm.id}>
                  {pm.name}
                  {pm.baseline ? ' (baseline)' : ''}
                </option>
              ))}
            </select>
          </label>
        ))}
        <label className="text-sm">
          Extra throughput %: {extra}
          <input type="range" min={-50} max={100} value={extra} onChange={(e) => setExtra(Number(e.target.value))} className="mt-2 w-full" />
        </label>
        <label className="text-sm">
          Market price modifier vs base: {priceMod}%
          <input type="range" min={-75} max={75} value={priceMod} onChange={(e) => setPriceMod(Number(e.target.value))} className="mt-2 w-full" />
        </label>
        <label className="text-sm">
          Average annual wage (wiki extract has no default wage; 0 means wages omitted)
          <input
            type="number"
            min={0}
            className="mt-1 w-full rounded-md border border-[#2a3a55] bg-[#0b1220] px-3 py-2"
            value={wage}
            onChange={(e) => setWage(Number(e.target.value))}
          />
        </label>
      </div>

      <div className="panel grid gap-2 p-4 text-sm md:grid-cols-2">
        <Toggle label={`Mechanized Workshops (+${vic3Data.economy_of_scale.cap_increase_mechanized_workshops_pct}% cap)`} checked={eos.mechanizedWorkshops} onChange={(v) => setEos({ ...eos, mechanizedWorkshops: v })} />
        <Toggle label={`Shift Work (+${vic3Data.economy_of_scale.cap_increase_shift_work_pct}% cap)`} checked={eos.shiftWork} onChange={(v) => setEos({ ...eos, shiftWork: v })} />
        <Toggle label={`Transportation Infrastructure III (+${vic3Data.economy_of_scale.cap_increase_transportation_infrastructure_iii_pct}% cap)`} checked={eos.transportationInfrastructureIii} onChange={(v) => setEos({ ...eos, transportationInfrastructureIii: v })} />
        <Toggle label={`Company-owned (+${vic3Data.economy_of_scale.company_owned_bonus_up_to_pct}% cap)`} checked={eos.companyOwned} onChange={(v) => setEos({ ...eos, companyOwned: v })} />
      </div>

      <p className="text-sm text-[#c5d0e0]">
        Economy of Scale: +{vic3Data.economy_of_scale.throughput_per_building_level_pct}% per level, base cap {vic3Data.economy_of_scale.base_cap_pct}%, max {vic3Data.economy_of_scale.max_economy_of_scale_pct}%. {vic3Data.throughput.rule} Weekly wages use annual wage ÷ 52. Construction and infrastructure have no goods-table base price, so they add 0 to cash balance.
      </p>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="EoS cap / bonus" value={`${result.eosCapPct}% / ${result.eosBonusPct}%`} />
        <Stat label="Throughput" value={`${fmt(result.throughputMultiplier * 100)}%`} />
        <Stat label="Employees" value={fmt(result.employees, 0)} />
        <Stat label="Weekly balance" value={fmtMoney(result.weeklyBalance)} />
        <Stat label="Weekly revenue" value={fmtMoney(result.weeklyRevenue)} />
        <Stat label="Input cost" value={fmtMoney(result.weeklyInputCost)} />
        <Stat label="Wage bill" value={fmtMoney(result.weeklyWageBill)} />
        <Stat label="Balance / employee" value={fmtMoney(result.productivityPerEmployee)} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <GoodsTable title="Scaled weekly inputs" rows={result.weeklyInputs.map((r) => ({ good: r.good, unscaled: r.amount, scaled: r.scaled, money: r.cost }))} />
        <GoodsTable title="Scaled weekly outputs" rows={result.weeklyOutputs.map((r) => ({ good: r.good, unscaled: r.amount, scaled: r.scaled, money: r.revenue }))} />
      </div>

      <div className="panel p-4">
        <h3 className="mb-2 font-semibold text-[#3dd68c]">Workforce (not scaled by throughput)</h3>
        <ul className="grid gap-1 text-sm md:grid-cols-2">
          {result.workforce.map((w) => (
            <li key={w.profession}>
              {w.profession}: {fmt(w.employees, 0)}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="panel p-4">
      <div className="text-xs uppercase tracking-wide text-[#c5d0e0]">{label}</div>
      <div className="mt-1 font-mono text-lg text-[#3dd68c]">{value}</div>
    </div>
  );
}

function GoodsTable({
  title,
  rows,
}: {
  title: string;
  rows: { good: string; unscaled: number; scaled: number; money: number }[];
}) {
  return (
    <div className="panel overflow-x-auto">
      <h3 className="px-3 py-2 font-semibold text-[#f0b429]">{title}</h3>
      <table className="min-w-full text-left text-sm">
        <thead className="bg-[#182338]">
          <tr>
            <th className="px-3 py-2">Good</th>
            <th className="px-3 py-2">Level only</th>
            <th className="px-3 py-2">Scaled</th>
            <th className="px-3 py-2">Cash</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.good} className="border-t border-[#2a3a55]">
              <td className="px-3 py-2">{goodName(r.good)}</td>
              <td className="px-3 py-2 font-mono">{fmt(r.unscaled)}</td>
              <td className="px-3 py-2 font-mono">{fmt(r.scaled)}</td>
              <td className="px-3 py-2 font-mono">{fmtMoney(r.money)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
