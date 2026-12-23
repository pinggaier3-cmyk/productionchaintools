import { useEffect, useMemo, useState } from 'react';
import { fmt } from '../../lib/format';
import { COI_PRESETS } from '../../lib/coi/chains';
import {
  coiItemById,
  coiItems,
  defaultRecipeId,
  itemName,
  recipeLabel,
  recipesProducing,
} from '../../lib/coi/data';
import { chainSummaryText, consumerRecipesFor, solveProductionChain } from '../../lib/coi/engine';

interface Props {
  initialItemId?: string;
  initialRate?: number;
  initialRecipes?: Record<string, string>;
  initialProcess?: Record<string, string>;
  compact?: boolean;
}

function readQuery() {
  if (typeof window === 'undefined') return {};
  const params = new URLSearchParams(window.location.search);
  return {
    item: params.get('item') ?? undefined,
    rate: params.get('rate') ?? undefined,
    preset: params.get('preset') ?? undefined,
  };
}

export default function ProductionCalculator({
  initialItemId = 'steel',
  initialRate = 24,
  initialRecipes = {},
  initialProcess = {},
  compact = false,
}: Props) {
  const [itemId, setItemId] = useState(initialItemId);
  const [rate, setRate] = useState(initialRate);
  const [query, setQuery] = useState('');
  const [recipeByItem, setRecipeByItem] = useState<Record<string, string>>(initialRecipes);
  const [processByItem, setProcessByItem] = useState<Record<string, string>>(initialProcess);
  const [copied, setCopied] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const q = readQuery();
    if (q.preset) {
      const preset = COI_PRESETS.find((entry) => entry.slug === q.preset || entry.itemId === q.preset);
      if (preset) {
        setItemId(preset.itemId);
        setRate(preset.ratePer60s);
        setRecipeByItem(preset.recipeByItem);
        setProcessByItem(preset.processByItem ?? {});
      }
    }
    if (q.item && coiItemById.has(q.item)) setItemId(q.item);
    if (q.rate && Number.isFinite(Number(q.rate))) setRate(Number(q.rate));
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated || typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    url.searchParams.set('item', itemId);
    url.searchParams.set('rate', String(rate));
    window.history.replaceState({}, '', url);
  }, [hydrated, itemId, rate]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? coiItems.filter(
          (item) =>
            item.name.toLowerCase().includes(q) ||
            item.id.includes(q) ||
            item.category.toLowerCase().includes(q),
        )
      : coiItems;
    return [...list].sort((a, b) => a.name.localeCompare(b.name));
  }, [query]);

  const plan = useMemo(() => {
    try {
      return solveProductionChain({
        itemId,
        ratePer60s: rate,
        recipeByItem,
        processByItem,
      });
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Unable to solve chain' };
    }
  }, [itemId, rate, recipeByItem, processByItem]);

  const switchableItems = useMemo(() => {
    if ('error' in plan) return [];
    const ids = new Set<string>([itemId, ...plan.machines.flatMap((row) => row.inputs.map((input) => input.itemId))]);
    return [...ids]
      .filter((id) => recipesProducing(id).length > 1)
      .filter((id) => {
        const category = coiItemById.get(id)?.category;
        return id === itemId || (category !== 'Waste and pollution' && id !== 'exhaust' && id !== 'slag');
      })
      .sort((a, b) => itemName(a).localeCompare(itemName(b)));
  }, [plan, itemId]);

  function applyPreset(slug: string) {
    const preset = COI_PRESETS.find((entry) => entry.slug === slug);
    if (!preset) return;
    setItemId(preset.itemId);
    setRate(preset.ratePer60s);
    setRecipeByItem(preset.recipeByItem);
    setProcessByItem(preset.processByItem ?? {});
    setQuery('');
  }

  function chooseItem(nextId: string) {
    setItemId(nextId);
    const produced = recipesProducing(nextId)[0];
    if (produced) {
      const perMachine = produced.outputs.find((output) => output.item_id === nextId);
      if (perMachine && (!rate || rate <= 0)) setRate(perMachine.amount);
    }
  }

  async function copySummary() {
    if ('error' in plan) return;
    await navigator.clipboard.writeText(chainSummaryText(plan));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  const selectedItem = coiItemById.get(itemId);

  return (
    <div className="space-y-6">
      <div className="panel grid gap-4 p-4 md:grid-cols-2">
        <label className="text-sm md:col-span-2">
          Search items ({coiItems.length})
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Steel, concrete slab, diesel, potato…"
            className="mt-1 w-full rounded-md border border-[#2a3a55] bg-[#0b1220] px-3 py-2"
          />
        </label>
        <label className="text-sm">
          Target item
          <select
            className="mt-1 w-full rounded-md border border-[#2a3a55] bg-[#0b1220] px-3 py-2"
            value={itemId}
            onChange={(e) => chooseItem(e.target.value)}
          >
            {filteredItems.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} · {item.category}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          Target output per 60 s
          <input
            type="number"
            min={0}
            step="0.001"
            className="mt-1 w-full rounded-md border border-[#2a3a55] bg-[#0b1220] px-3 py-2"
            value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
          />
        </label>
        <div className="md:col-span-2">
          <p className="mb-2 text-xs uppercase tracking-wide text-[#c5d0e0]">Featured chain presets</p>
          <div className="flex flex-wrap gap-2">
            {COI_PRESETS.map((preset) => (
              <button
                key={preset.slug}
                type="button"
                onClick={() => applyPreset(preset.slug)}
                className="rounded-full border border-[#2a3a55] px-3 py-1 text-sm text-[#c5d0e0] hover:border-[#7dd3fc] hover:text-[#7dd3fc]"
              >
                {preset.shortTitle}
              </button>
            ))}
          </div>
        </div>
      </div>

      {selectedItem && (
        <p className="text-sm text-[#c5d0e0]">
          Solving {fmt(rate, 3)} {selectedItem.name} per 60 s. Official wiki rates use 60 seconds as one in-game month.
        </p>
      )}

      {'error' in plan ? (
        <p className="text-[#fb7185]">{plan.error}</p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Machines (exact / built)" value={`${fmt(plan.totals.machinesExact, 3)} / ${plan.totals.machinesCeil}`} />
            <Stat label="Workers" value={fmt(plan.totals.workers, 2)} />
            <Stat label="Power" value={`${fmt(plan.totals.powerKw, 1)} kW`} />
            <Stat label="Maintenance / 60 s" value={fmt(plan.totals.maintenanceTotal, 2)} />
          </div>
          {plan.totals.computingTflops > 0 && (
            <p className="text-sm text-[#c5d0e0]">Computing: {fmt(plan.totals.computingTflops, 2)} TFlops</p>
          )}

          {switchableItems.length > 0 && (
            <div className="panel space-y-3 p-4">
              <h3 className="font-semibold text-[#7dd3fc]">Recipe switcher</h3>
              <p className="text-sm text-[#c5d0e0]">
                Items with more than one verified recipe can be switched here, including Blast furnace I vs II, slag vs gravel concrete, and Farm vs Greenhouse tiers.
              </p>
              <div className="grid gap-3 md:grid-cols-2">
                {switchableItems.map((id) => {
                  const options = recipesProducing(id);
                  const current = recipeByItem[id] ?? plan.recipeChoices[id] ?? defaultRecipeId(id) ?? options[0]?.id;
                  return (
                    <label key={id} className="text-sm">
                      {itemName(id)}
                      <select
                        className="mt-1 w-full rounded-md border border-[#2a3a55] bg-[#0b1220] px-3 py-2"
                        value={current}
                        onChange={(e) => setRecipeByItem((prev) => ({ ...prev, [id]: e.target.value }))}
                      >
                        {options.map((recipe) => (
                          <option key={recipe.id} value={recipe.id}>
                            {recipeLabel(recipe)}
                          </option>
                        ))}
                      </select>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={copySummary}
              className="rounded-md bg-[#7dd3fc] px-4 py-2 text-sm font-semibold text-[#0b1220]"
            >
              {copied ? 'Copied' : 'Copy summary'}
            </button>
            <a
              className="rounded-md border border-[#2a3a55] px-4 py-2 text-sm text-[#c5d0e0] no-underline hover:border-[#7dd3fc]"
              href={`?item=${encodeURIComponent(itemId)}&rate=${encodeURIComponent(String(rate))}`}
            >
              Shareable link
            </a>
          </div>

          <p className="text-xs text-[#c5d0e0] md:hidden">Swipe the table sideways to see inputs and outputs.</p>
          <div className="panel table-scroll overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-[#182338] text-[#7dd3fc]">
                <tr>
                  <th className="px-3 py-2">Machine / recipe</th>
                  <th className="px-3 py-2">Exact</th>
                  <th className="px-3 py-2">Built</th>
                  <th className="px-3 py-2">Workers</th>
                  <th className="px-3 py-2">Power</th>
                  <th className="px-3 py-2">Outputs / 60 s</th>
                  <th className="px-3 py-2">Inputs / 60 s</th>
                </tr>
              </thead>
              <tbody>
                {plan.machines.map((row) => (
                  <tr key={row.recipeId} className="border-t border-[#2a3a55]">
                    <td className="px-3 py-2">
                      <div>{row.machineName}</div>
                      <div className="text-xs text-[#c5d0e0]">{row.recipeLabel}</div>
                    </td>
                    <td className="px-3 py-2 font-mono">{fmt(row.machinesExact, 3)}</td>
                    <td className="px-3 py-2 font-mono">{row.machinesCeil}</td>
                    <td className="px-3 py-2 font-mono">{fmt(row.workers, 2)}</td>
                    <td className="px-3 py-2 font-mono">{fmt(row.powerKw, 1)} kW</td>
                    <td className="px-3 py-2">
                      {row.outputs.map((output) => `${fmt(output.amount, 3)} ${output.name}`).join(', ') || '—'}
                    </td>
                    <td className="px-3 py-2">
                      {row.inputs.map((input) => `${fmt(input.amount, 3)} ${input.name}`).join(', ') || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="panel p-4">
              <h3 className="mb-2 font-semibold text-[#3dd68c]">Total raw inputs / 60 s</h3>
              <ul className="space-y-1 text-sm">
                {plan.rawInputs.length === 0 && <li>None</li>}
                {plan.rawInputs.map((row) => (
                  <li key={row.itemId}>
                    {fmt(row.amount, 3)} {row.name}
                  </li>
                ))}
              </ul>
            </div>
            <div className="panel p-4">
              <h3 className="mb-2 font-semibold text-[#f0b429]">Net byproducts / outputs / 60 s</h3>
              <ul className="space-y-1 text-sm">
                {plan.netOutputs.length === 0 && <li>None</li>}
                {plan.netOutputs.map((row) => (
                  <li key={row.itemId} className="space-y-1">
                    <div>
                      {fmt(row.amount, 3)} {row.name}
                    </div>
                    {!compact && consumerRecipesFor(row.itemId).length > 0 && (
                      <select
                        className="w-full rounded-md border border-[#2a3a55] bg-[#0b1220] px-2 py-1 text-xs"
                        value={processByItem[row.itemId] ?? ''}
                        onChange={(e) =>
                          setProcessByItem((prev) => {
                            const next = { ...prev };
                            if (e.target.value) next[row.itemId] = e.target.value;
                            else delete next[row.itemId];
                            return next;
                          })
                        }
                      >
                        <option value="">Leave as byproduct</option>
                        {consumerRecipesFor(row.itemId).map((recipe) => (
                          <option key={recipe.id} value={recipe.id}>
                            Process with {recipeLabel(recipe)}
                          </option>
                        ))}
                      </select>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <ul className="space-y-1 text-xs text-[#c5d0e0]">
            {plan.notes.map((note) => (
              <li key={note}>• {note}</li>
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
      <div className="mt-1 font-mono text-lg text-[#7dd3fc]">{value}</div>
    </div>
  );
}
