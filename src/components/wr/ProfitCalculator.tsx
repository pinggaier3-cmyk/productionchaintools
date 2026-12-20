import { useMemo, useState } from 'react';
import { fmt, fmtMoney } from '../../lib/format';
import { normalizeResource, wrBuildings } from '../../lib/wr/data';
import { calcProfit, defaultPlanningPrices } from '../../lib/wr/engine';

export default function ProfitCalculator() {
  const [buildingId, setBuildingId] = useState('steel_mill');
  const building = wrBuildings.find((b) => b.id === buildingId) ?? wrBuildings[0];
  const [workers, setWorkers] = useState(building.workers);
  const [productivity, setProductivity] = useState(100);
  const [exportPrices, setExportPrices] = useState<Record<string, number>>(defaultPlanningPrices);
  const [importPrices, setImportPrices] = useState<Record<string, number>>(defaultPlanningPrices);

  const result = useMemo(
    () =>
      calcProfit({
        buildingId: building.id,
        workers,
        productivityPct: productivity,
        exportPrices,
        importPrices,
      }),
    [building.id, workers, productivity, exportPrices, importPrices],
  );

  function selectBuilding(id: string) {
    const next = wrBuildings.find((b) => b.id === id) ?? wrBuildings[0];
    setBuildingId(next.id);
    setWorkers(next.workers);
  }

  return (
    <div className="space-y-6">
      <div className="panel grid gap-4 p-4 md:grid-cols-2">
        <label className="text-sm">
          Building
          <select
            className="mt-1 w-full rounded-md border border-[#2a3a55] bg-[#0b1220] px-3 py-2"
            value={building.id}
            onChange={(e) => selectBuilding(e.target.value)}
          >
            {wrBuildings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          Workers ({building.workers} listed max; throughput caps at listed staffing)
          <input
            type="number"
            min={0}
            className="mt-1 w-full rounded-md border border-[#2a3a55] bg-[#0b1220] px-3 py-2"
            value={workers}
            onChange={(e) => setWorkers(Number(e.target.value))}
          />
        </label>
        <label className="text-sm md:col-span-2">
          Productivity: {productivity}%
          <input type="range" min={10} max={100} value={productivity} onChange={(e) => setProductivity(Number(e.target.value))} className="mt-2 w-full" />
        </label>
      </div>

      <p className="text-sm text-[#c5d0e0]">
        Border prices are editable planning defaults of 100 per unit. They are not wiki-verified customs prices. Dedicated-page recipes are used; wiki conflicts stay visible below.
      </p>
      {building.wiki_conflict_note && (
        <p className="rounded-md border border-[#f0b429]/40 bg-[#f0b429]/10 px-3 py-2 text-sm text-[#ffd56a]">
          Wiki conflict: {building.wiki_conflict_note}
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <PriceTable
          title="Export prices"
          rows={building.outputs.map((o) => o.resource)}
          prices={exportPrices}
          onChange={setExportPrices}
        />
        <PriceTable
          title="Import prices"
          rows={building.inputs.map((i) => i.resource)}
          prices={importPrices}
          onChange={setImportPrices}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Daily revenue" value={fmtMoney(result.dailyRevenue)} />
        <Stat label="Daily input cost" value={fmtMoney(result.dailyInputCost)} />
        <Stat label="Daily net profit" value={fmtMoney(result.dailyNet)} />
        <Stat label="Profit / worker" value={fmtMoney(result.profitPerWorker)} />
      </div>
      <p className="text-sm text-[#c5d0e0]">
        Throughput {fmt(result.throughput * 100)}% from staffing and productivity. Source:{' '}
        {building.source_page ? (
          <a className="break-all text-[#f0b429]" href={building.source_page}>
            {building.source_page}
          </a>
        ) : (
          'Hooded Horse wiki extract'
        )}
      </p>
    </div>
  );
}

function PriceTable({
  title,
  rows,
  prices,
  onChange,
}: {
  title: string;
  rows: string[];
  prices: Record<string, number>;
  onChange: (next: Record<string, number>) => void;
}) {
  return (
    <div className="panel p-4">
      <h3 className="mb-3 font-semibold text-[#f0b429]">{title}</h3>
      {rows.length === 0 && <p className="text-sm text-[#c5d0e0]">No listed goods.</p>}
      <div className="space-y-2">
        {rows.map((r) => {
          const key = normalizeResource(r);
          return (
            <label key={r} className="flex items-center justify-between gap-3 text-sm">
              <span>{r}</span>
              <input
                type="number"
                className="w-28 rounded-md border border-[#2a3a55] bg-[#0b1220] px-2 py-1"
                value={prices[key] ?? 0}
                onChange={(e) => onChange({ ...prices, [key]: Number(e.target.value) })}
              />
            </label>
          );
        })}
      </div>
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
