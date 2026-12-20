import { useMemo, useState } from 'react';
import { fmt } from '../../lib/format';
import { wrBuildings } from '../../lib/wr/data';
import { chainSummaryText, planProductionChain } from '../../lib/wr/engine';

interface Props {
  initialBuildingId?: string;
  initialResource?: string;
  initialDailyOutput?: number;
}

export default function ProductionCalculator({
  initialBuildingId = 'food_factory',
  initialResource,
  initialDailyOutput,
}: Props) {
  const [mode, setMode] = useState<'building' | 'resource'>('building');
  const [buildingId, setBuildingId] = useState(initialBuildingId);
  const [resource, setResource] = useState(
    initialResource ?? wrBuildings.find((b) => b.id === initialBuildingId)?.outputs[0]?.resource ?? 'Food',
  );
  const [targetMode, setTargetMode] = useState<'output' | 'factories'>('output');
  const [dailyOutput, setDailyOutput] = useState(
    initialDailyOutput ??
      wrBuildings.find((b) => b.id === initialBuildingId)?.outputs[0]?.amount ??
      20,
  );
  const [factoryCount, setFactoryCount] = useState(1);
  const [productivityPct, setProductivityPct] = useState(100);
  const [copied, setCopied] = useState(false);

  const resources = useMemo(() => {
    const set = new Set<string>();
    for (const b of wrBuildings) for (const o of b.outputs) set.add(o.resource);
    return [...set].sort();
  }, []);

  const plan = useMemo(() => {
    try {
      return planProductionChain({
        targetBuildingId: mode === 'building' ? buildingId : undefined,
        targetResource: mode === 'resource' ? resource : initialResource ?? undefined,
        dailyOutput: targetMode === 'output' ? dailyOutput : undefined,
        factoryCount: targetMode === 'factories' ? factoryCount : undefined,
        productivityPct,
      });
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Unable to plan chain' };
    }
  }, [mode, buildingId, resource, targetMode, dailyOutput, factoryCount, productivityPct, initialResource]);

  async function copySummary() {
    if ('error' in plan) return;
    await navigator.clipboard.writeText(chainSummaryText(plan));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="space-y-6">
      <div className="panel grid gap-4 p-4 md:grid-cols-2">
        <label className="text-sm">
          Target type
          <select
            className="mt-1 w-full rounded-md border border-[#2a3a55] bg-[#0b1220] px-3 py-2"
            value={mode}
            onChange={(e) => setMode(e.target.value as 'building' | 'resource')}
          >
            <option value="building">Building</option>
            <option value="resource">Output resource</option>
          </select>
        </label>
        {mode === 'building' ? (
          <label className="text-sm">
            Building
            <select
              className="mt-1 w-full rounded-md border border-[#2a3a55] bg-[#0b1220] px-3 py-2"
              value={buildingId}
              onChange={(e) => {
                setBuildingId(e.target.value);
                const b = wrBuildings.find((x) => x.id === e.target.value);
                if (b?.outputs[0]) {
                  setResource(b.outputs[0].resource);
                  setDailyOutput(b.outputs[0].amount);
                }
              }}
            >
              {wrBuildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label className="text-sm">
            Output resource
            <select
              className="mt-1 w-full rounded-md border border-[#2a3a55] bg-[#0b1220] px-3 py-2"
              value={resource}
              onChange={(e) => setResource(e.target.value)}
            >
              {resources.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="text-sm">
          Planning mode
          <select
            className="mt-1 w-full rounded-md border border-[#2a3a55] bg-[#0b1220] px-3 py-2"
            value={targetMode}
            onChange={(e) => setTargetMode(e.target.value as 'output' | 'factories')}
          >
            <option value="output">Target daily output</option>
            <option value="factories">Factory count</option>
          </select>
        </label>
        {targetMode === 'output' ? (
          <label className="text-sm">
            Daily output
            <input
              type="number"
              min={0}
              step="0.1"
              className="mt-1 w-full rounded-md border border-[#2a3a55] bg-[#0b1220] px-3 py-2"
              value={dailyOutput}
              onChange={(e) => setDailyOutput(Number(e.target.value))}
            />
          </label>
        ) : (
          <label className="text-sm">
            Factory count
            <input
              type="number"
              min={0}
              step="0.1"
              className="mt-1 w-full rounded-md border border-[#2a3a55] bg-[#0b1220] px-3 py-2"
              value={factoryCount}
              onChange={(e) => setFactoryCount(Number(e.target.value))}
            />
          </label>
        )}
        <label className="text-sm md:col-span-2">
          Worker productivity: {productivityPct}%
          <input
            type="range"
            min={10}
            max={100}
            value={productivityPct}
            onChange={(e) => setProductivityPct(Number(e.target.value))}
            className="mt-2 w-full"
          />
        </label>
      </div>

      {'error' in plan ? (
        <p className="text-[#fb7185]">{plan.error}</p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Factories (exact / built)" value={`${fmt(plan.factoryCountExact)} / ${plan.factoryCountCeil}`} />
            <Stat label="Workers" value={fmt(plan.totals.workers, 0)} />
            <Stat label="Electricity" value={`${fmt(plan.totals.electricityMwh)} MWh/day`} />
            <Stat label="Water" value={`${fmt(plan.totals.waterM3)} m³/day`} />
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={copySummary}
              className="rounded-md bg-[#f0b429] px-4 py-2 text-sm font-semibold text-[#0b1220]"
            >
              {copied ? 'Copied' : 'Copy summary'}
            </button>
            <p className="text-sm text-[#c5d0e0]">Sewage is omitted because the verified building pages in this extract do not list sewage rates.</p>
          </div>
          <p className="text-xs text-[#c5d0e0] md:hidden">Swipe the table sideways to see inputs and outputs.</p>
          <div className="panel table-scroll overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-[#182338] text-[#f0b429]">
                <tr>
                  <th className="px-3 py-2">Building</th>
                  <th className="px-3 py-2">Exact</th>
                  <th className="px-3 py-2">Built</th>
                  <th className="px-3 py-2">Workers</th>
                  <th className="px-3 py-2">Outputs / day</th>
                  <th className="px-3 py-2">Inputs / day</th>
                </tr>
              </thead>
              <tbody>
                {plan.buildings.map((b) => (
                  <tr key={b.buildingId} className="border-t border-[#2a3a55]">
                    <td className="px-3 py-2">
                      <div>{b.name}</div>
                      {b.wikiConflictNote && (
                        <div className="mt-1 text-xs text-[#ffd56a]">Wiki conflict: {b.wikiConflictNote}</div>
                      )}
                    </td>
                    <td className="px-3 py-2 font-mono">{fmt(b.factoriesExact)}</td>
                    <td className="px-3 py-2 font-mono">{b.factoriesCeil}</td>
                    <td className="px-3 py-2 font-mono">{b.workers}</td>
                    <td className="px-3 py-2">
                      {b.outputs.map((o) => `${fmt(o.amount)} ${o.unit} ${o.resource}`).join(', ') || '—'}
                    </td>
                    <td className="px-3 py-2">
                      {b.inputs.map((i) => `${fmt(i.amount)} ${i.unit} ${i.resource}`).join(', ') || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="panel p-4">
              <h3 className="mb-2 font-semibold text-[#3dd68c]">Raw / farm / utility inputs</h3>
              <ul className="space-y-1 text-sm">
                {plan.rawInputs.length === 0 && <li>None</li>}
                {plan.rawInputs.map((r) => (
                  <li key={`${r.resource}-${r.unit}`}>
                    {fmt(r.amount)} {r.unit} {r.resource}
                  </li>
                ))}
              </ul>
            </div>
            <div className="panel p-4">
              <h3 className="mb-2 font-semibold text-[#f0b429]">Byproducts</h3>
              <ul className="space-y-1 text-sm">
                {plan.byproducts.length === 0 && <li>None</li>}
                {plan.byproducts.map((r) => (
                  <li key={`${r.resource}-${r.unit}`}>
                    {fmt(r.amount)} {r.unit} {r.resource}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <ul className="space-y-1 text-xs text-[#c5d0e0]">
            {plan.notes.map((n) => (
              <li key={n}>• {n}</li>
            ))}
          </ul>
        </>
      )}
    </div>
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
