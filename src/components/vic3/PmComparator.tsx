import { useMemo, useState } from 'react';
import { fmt, fmtMoney } from '../../lib/format';
import { defaultPmSelection, goodName, vic3Buildings } from '../../lib/vic3/data';
import { compareProductionMethods } from '../../lib/vic3/engine';

export default function PmComparator() {
  const [buildingId, setBuildingId] = useState('steel_mills');
  const building = vic3Buildings.find((b) => b.id === buildingId) ?? vic3Buildings[0];
  const [current, setCurrent] = useState<Record<string, string>>(() => defaultPmSelection(building));
  const [target, setTarget] = useState<Record<string, string>>(() => {
    const sel = defaultPmSelection(building);
    const steel = building.pm_groups.find((g) => g.group === 'Steelmaking Process');
    if (steel) sel['Steelmaking Process'] = 'pm_bessemer_process';
    return sel;
  });
  const [level, setLevel] = useState(10);
  const [wage, setWage] = useState(0);

  const cmp = useMemo(
    () =>
      compareProductionMethods(
        {
          buildingId: building.id,
          selectedPmIds: current,
          level,
          eos: {
            mechanizedWorkshops: false,
            shiftWork: false,
            transportationInfrastructureIii: false,
            companyOwned: false,
          },
          extraThroughputPct: 0,
          priceModifierPct: 0,
          annualWage: wage,
        },
        {
          buildingId: building.id,
          selectedPmIds: target,
          level,
          eos: {
            mechanizedWorkshops: false,
            shiftWork: false,
            transportationInfrastructureIii: false,
            companyOwned: false,
          },
          extraThroughputPct: 0,
          priceModifierPct: 0,
          annualWage: wage,
        },
      ),
    [building.id, current, target, level, wage],
  );

  function changeBuilding(id: string) {
    const next = vic3Buildings.find((b) => b.id === id) ?? vic3Buildings[0];
    setBuildingId(next.id);
    setCurrent(defaultPmSelection(next));
    setTarget(defaultPmSelection(next));
  }

  return (
    <div className="space-y-6">
      <div className="panel grid gap-4 p-4 md:grid-cols-3">
        <label className="text-sm">
          Building
          <select className="mt-1 w-full rounded-md border border-[#2a3a55] bg-[#0b1220] px-3 py-2" value={building.id} onChange={(e) => changeBuilding(e.target.value)}>
            {vic3Buildings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          Level: {level}
          <input type="range" min={1} max={100} value={level} onChange={(e) => setLevel(Number(e.target.value))} className="mt-2 w-full" />
        </label>
        <label className="text-sm">
          Average annual wage
          <input type="number" min={0} className="mt-1 w-full rounded-md border border-[#2a3a55] bg-[#0b1220] px-3 py-2" value={wage} onChange={(e) => setWage(Number(e.target.value))} />
        </label>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <PmPick title="Current PMs" building={building} selected={current} onChange={setCurrent} />
        <PmPick title="Target PMs" building={building} selected={target} onChange={setTarget} />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Current weekly balance" value={fmtMoney(cmp.current.weeklyBalance)} />
        <Stat label="Target weekly balance" value={fmtMoney(cmp.target.weeklyBalance)} />
        <Stat label="Balance delta" value={fmtMoney(cmp.balanceDelta)} />
      </div>
      <p className="text-sm text-[#c5d0e0]">Productivity per employee change: {fmtMoney(cmp.productivityDelta)}</p>

      <div className="panel overflow-x-auto">
        <h3 className="px-3 py-2 font-semibold text-[#f0b429]">Scaled weekly good deltas (target − current)</h3>
        <table className="min-w-full text-left text-sm">
          <thead className="bg-[#182338]">
            <tr>
              <th className="px-3 py-2">Good</th>
              <th className="px-3 py-2">Input delta</th>
              <th className="px-3 py-2">Output delta</th>
              <th className="px-3 py-2">Net delta</th>
            </tr>
          </thead>
          <tbody>
            {cmp.goodDeltas.map((g) => (
              <tr key={g.good} className="border-t border-[#2a3a55]">
                <td className="px-3 py-2">{goodName(g.good)}</td>
                <td className="px-3 py-2 font-mono">{fmt(g.inputDelta)}</td>
                <td className="px-3 py-2 font-mono">{fmt(g.outputDelta)}</td>
                <td className="px-3 py-2 font-mono">{fmt(g.netDelta)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="panel overflow-x-auto">
        <h3 className="px-3 py-2 font-semibold text-[#3dd68c]">Workforce role shifts</h3>
        <table className="min-w-full text-left text-sm">
          <thead className="bg-[#182338]">
            <tr>
              <th className="px-3 py-2">Profession</th>
              <th className="px-3 py-2">Current</th>
              <th className="px-3 py-2">Target</th>
              <th className="px-3 py-2">Delta</th>
            </tr>
          </thead>
          <tbody>
            {cmp.workforceDeltas.map((w) => (
              <tr key={w.profession} className="border-t border-[#2a3a55]">
                <td className="px-3 py-2">{w.profession}</td>
                <td className="px-3 py-2 font-mono">{fmt(w.current, 0)}</td>
                <td className="px-3 py-2 font-mono">{fmt(w.target, 0)}</td>
                <td className="px-3 py-2 font-mono">{fmt(w.delta, 0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function PmPick({
  title,
  building,
  selected,
  onChange,
}: {
  title: string;
  building: (typeof vic3Buildings)[number];
  selected: Record<string, string>;
  onChange: (next: Record<string, string>) => void;
}) {
  return (
    <div className="panel space-y-3 p-4">
      <h3 className="font-semibold text-[#f0b429]">{title}</h3>
      {building.pm_groups.map((g) => (
        <label key={g.group} className="block text-sm">
          {g.group}
          <select
            className="mt-1 w-full rounded-md border border-[#2a3a55] bg-[#0b1220] px-3 py-2"
            value={selected[g.group]}
            onChange={(e) => onChange({ ...selected, [g.group]: e.target.value })}
          >
            {g.production_methods.map((pm) => (
              <option key={pm.id} value={pm.id}>
                {pm.name}
              </option>
            ))}
          </select>
        </label>
      ))}
    </div>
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
