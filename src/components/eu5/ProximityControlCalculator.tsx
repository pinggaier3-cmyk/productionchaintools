import { useMemo, useState } from 'react';
import { fmt, fmtPct } from '../../lib/format';
import {
  calculateControlEffects,
  calculateMaxControl,
  calculateProximity,
  defaultHop,
} from '../../lib/eu5/engine';
import type {
  ControlBuilding,
  EfficiencyBuilding,
  HopKind,
  IntegrationStatus,
  LocationRank,
  RoadType,
  RouteHop,
  Topography,
  Vegetation,
} from '../../lib/eu5/types';
import { Notes, Num, Row, Stat, Toggle, inputClass } from './ui';

const SOURCES = [
  { id: 'capital', label: 'Capital', value: 100 },
  { id: 'local_governor', label: 'Local governor', value: 80 },
  { id: 'naval_governor', label: 'Naval governor', value: 80 },
  { id: 'kings_manor', label: "King's Manor (wiki 50; Patch 1.2 conflict)", value: 50 },
  { id: 'viceroyalty', label: 'Viceroyalty', value: 30 },
  { id: 'lieutenancy', label: 'Lieutenancy', value: 25 },
  { id: 'bulgarian', label: 'Bulgarian administration center', value: 15 },
  { id: 'custom', label: 'Bailiff / custom source', value: 100 },
] as const;

const BUILDINGS: { id: ControlBuilding; label: string }[] = [
  { id: 'local_council', label: 'Local council (+2.5%)' },
  { id: 'council_hall', label: 'Council hall (+5%)' },
  { id: 'expanded_council_hall', label: 'Expanded council hall (+10%)' },
  { id: 'minting_office', label: 'Minting office (+5%)' },
  { id: 'bailiff_rural', label: 'Rural bailiff (+20%)' },
];

const EFF_BUILDINGS: { id: EfficiencyBuilding; label: string }[] = [
  { id: 'bridge', label: 'Bridge (+10%)' },
  { id: 'pound_lock_canal', label: 'Pound lock canal (+10%)' },
  { id: 'ostrog', label: 'Ostrog (+10%)' },
  { id: 'seljuk_mint', label: 'Seljuk mint (+25%)' },
  { id: 'bulgarian_administration_center', label: 'Bulgarian admin center (+50%)' },
  { id: 'hexamilion_wall', label: 'Hexamilion wall (+50%)' },
];

export default function ProximityControlCalculator() {
  const [sourceId, setSourceId] = useState<(typeof SOURCES)[number]['id']>('capital');
  const [customSource, setCustomSource] = useState(100);
  const [globalEfficiencyPct, setGlobalEfficiencyPct] = useState(0);
  const [hops, setHops] = useState<RouteHop[]>([defaultHop('land'), defaultHop('land'), defaultHop('land')]);
  const [satisfactionPct, setSatisfactionPct] = useState(100);
  const [integration, setIntegration] = useState<IntegrationStatus>('core');
  const [rank, setRank] = useState<LocationRank>('town');
  const [capital, setCapital] = useState(false);
  const [buildings, setBuildings] = useState<ControlBuilding[]>([]);
  const [armiesLoc, setArmiesLoc] = useState(false);
  const [troops, setTroops] = useState(0);
  const [locationPop, setLocationPop] = useState(10000);
  const [armiesProv, setArmiesProv] = useState(false);
  const [extraControlPct, setExtraControlPct] = useState(0);
  const [potentialTax, setPotentialTax] = useState(1000);

  const sourceProximity = sourceId === 'custom' || sourceId === 'kings_manor' ? customSource : (SOURCES.find((s) => s.id === sourceId)?.value ?? 100);

  const proximity = useMemo(
    () =>
      calculateProximity({
        sourceProximity,
        hops,
        globalEfficiency: globalEfficiencyPct / 100,
      }),
    [sourceProximity, hops, globalEfficiencyPct],
  );

  const control = useMemo(
    () =>
      calculateMaxControl({
        proximity: proximity.proximity,
        popSatisfaction: satisfactionPct / 100,
        integration,
        rank,
        capital,
        buildings,
        friendlyArmiesInLocation: armiesLoc,
        troopsInLocation: troops,
        locationPopulation: locationPop,
        friendlyArmiesInProvince: armiesProv,
        extraMaxControl: extraControlPct / 100,
      }),
    [proximity.proximity, satisfactionPct, integration, rank, capital, buildings, armiesLoc, troops, locationPop, armiesProv, extraControlPct],
  );

  const effects = useMemo(
    () => calculateControlEffects(control.maxControl, potentialTax),
    [control.maxControl, potentialTax],
  );

  function updateHop(id: string, patch: Partial<RouteHop>) {
    setHops((prev) => prev.map((h) => (h.id === id ? { ...h, ...patch } : h)));
  }

  function moveHop(index: number, dir: -1 | 1) {
    setHops((prev) => {
      const next = [...prev];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function changeSource(id: (typeof SOURCES)[number]['id']) {
    setSourceId(id);
    const found = SOURCES.find((s) => s.id === id);
    if (found && id !== 'custom') setCustomSource(found.value);
  }

  return (
    <div className="space-y-6">
      <div className="panel grid gap-4 p-4 md:grid-cols-2">
        <label className="text-sm">
          Proximity source
          <select className={inputClass} value={sourceId} onChange={(e) => changeSource(e.target.value as typeof sourceId)}>
            {SOURCES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label} ({s.value})
              </option>
            ))}
          </select>
        </label>
        <Num
          label="Source proximity (edit for bailiff, custom, or conflicting sources)"
          value={sourceId === 'custom' || sourceId === 'kings_manor' ? customSource : sourceProximity}
          onChange={(n) => {
            setCustomSource(n);
            if (sourceId !== 'custom' && sourceId !== 'kings_manor') setSourceId('custom');
          }}
        />
        <label className="text-sm">
          Global proximity efficiency: {fmt(globalEfficiencyPct)}%
          <input
            type="range"
            min={-50}
            max={100}
            value={globalEfficiencyPct}
            onChange={(e) => setGlobalEfficiencyPct(Number(e.target.value))}
            className="mt-2 w-full"
          />
        </label>
        <Num label="Potential tax base" value={potentialTax} onChange={setPotentialTax} min={0} />
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-[#7eb6ff]">Route hops</h2>
          <div className="flex flex-wrap gap-2">
            {(['land', 'port', 'sea', 'lake', 'strait'] as HopKind[]).map((kind) => (
              <button
                key={kind}
                type="button"
                className="rounded-full border border-[#2a3a55] px-3 py-1 text-sm text-[#c5d0e0] hover:border-[#7eb6ff]"
                onClick={() => setHops((prev) => [...prev, defaultHop(kind)])}
              >
                Add {kind}
              </button>
            ))}
          </div>
        </div>
        {hops.map((hop, index) => (
          <HopCard
            key={hop.id}
            hop={hop}
            index={index}
            cost={proximity.hops[index]}
            onChange={(patch) => updateHop(hop.id, patch)}
            onRemove={() => setHops((prev) => prev.filter((h) => h.id !== hop.id))}
            onMove={(dir) => moveHop(index, dir)}
          />
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Remaining proximity" value={fmt(proximity.proximity)} />
        <Stat label="Total route cost" value={Number.isFinite(proximity.totalCost) ? fmt(proximity.totalCost) : '∞'} />
        <Stat label="Max control" value={fmtPct(control.maxControl * 100, 2)} />
        <Stat label="Effective tax base" value={fmt(effects.effectiveTaxBase)} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="panel p-4">
          <h3 className="mb-3 font-semibold text-[#7eb6ff]">Max control inputs</h3>
          <div className="grid gap-3">
            <label className="text-sm">
              Average pop satisfaction: {satisfactionPct}%
              <input type="range" min={0} max={100} value={satisfactionPct} onChange={(e) => setSatisfactionPct(Number(e.target.value))} className="mt-2 w-full" />
            </label>
            <label className="text-sm">
              Integration
              <select className={inputClass} value={integration} onChange={(e) => setIntegration(e.target.value as IntegrationStatus)}>
                <option value="conquered">Conquered (−10%)</option>
                <option value="integrated">Integrated (+5%)</option>
                <option value="core">Core (+20%)</option>
              </select>
            </label>
            <label className="text-sm">
              Location rank
              <select className={inputClass} value={rank} onChange={(e) => setRank(e.target.value as LocationRank)}>
                <option value="rural">Rural settlement (0%)</option>
                <option value="town">Town (+5%)</option>
                <option value="city">City (+10%)</option>
                <option value="megalopolis">Megalopolis (+20%)</option>
              </select>
            </label>
            <Toggle label="Capital location (+20%)" checked={capital} onChange={setCapital} />
            {BUILDINGS.map((b) => (
              <Toggle
                key={b.id}
                label={b.label}
                checked={buildings.includes(b.id)}
                onChange={(on) => setBuildings((prev) => (on ? [...prev, b.id] : prev.filter((x) => x !== b.id)))}
              />
            ))}
            <Toggle label="Friendly armies in location (up to +10%, scaled by troops / population)" checked={armiesLoc} onChange={setArmiesLoc} />
            {armiesLoc && (
              <>
                <Num label="Troops in location" value={troops} onChange={setTroops} min={0} />
                <Num label="Location population" value={locationPop} onChange={setLocationPop} min={0} />
              </>
            )}
            <Toggle label="Friendly armies in province (+1%)" checked={armiesProv} onChange={setArmiesProv} />
            <Num label="Other max control modifiers (%)" value={extraControlPct} onChange={setExtraControlPct} step={0.1} />
          </div>
        </div>
        <div className="space-y-4">
          <div className="panel p-4">
            <h3 className="mb-2 font-semibold text-[#7eb6ff]">Max control breakdown</h3>
            <Row label="Proximity × 0.75%" value={fmtPct(control.proximityTerm * 100, 2)} />
            <Row label="Pop satisfaction (−10% to 0%)" value={fmtPct(control.satisfactionTerm * 100, 2)} />
            <Row label="Integration" value={fmtPct(control.integrationTerm * 100, 2)} />
            <Row label="Location rank" value={fmtPct(control.rankTerm * 100, 2)} />
            <Row label="Capital" value={fmtPct(control.capitalTerm * 100, 2)} />
            <Row label="Buildings" value={fmtPct(control.buildingsTerm * 100, 2)} />
            <Row label="Armies in location" value={fmtPct(control.armiesLocationTerm * 100, 2)} />
            <Row label="Armies in province" value={fmtPct(control.armiesProvinceTerm * 100, 2)} />
            <Row label="Other modifiers" value={fmtPct(control.extraTerm * 100, 2)} />
            <Row label="Unclamped total" value={fmtPct(control.raw * 100, 2)} />
            <Row label="Max control (0–100%)" value={fmtPct(control.maxControl * 100, 2)} />
          </div>
          <div className="panel p-4">
            <h3 className="mb-2 font-semibold text-[#7eb6ff]">Control effects</h3>
            <Row label="Effective tax base" value={fmt(effects.effectiveTaxBase)} />
            <Row label="Local crown power (+1% per 1% control)" value={fmtPct(effects.localCrownPower * 100, 2)} />
            <Row label="Peasant enfranchisement (+0.5% per 1%)" value={fmtPct(effects.peasantEnfranchisement * 100, 2)} />
            <Row label="Market protection (+0.5% per 1%)" value={fmtPct(effects.marketProtection * 100, 2)} />
            <Row label="Levies / manpower / sailors weight" value={fmtPct(effects.militaryWeight * 100, 2)} />
            <Row label="Pop mercenary drain vs 50% control" value={fmtPct(effects.popMercenaryDrain * 100, 2)} />
            <p className="mt-2 text-sm text-[#c5d0e0]">
              {effects.estatesCannotBuild
                ? 'At 75% control or higher, estates cannot build here and the owner may destroy estate buildings.'
                : 'Estates can still build below 75% control.'}
            </p>
          </div>
        </div>
      </div>

      <Notes>
        <p>Proximity at a location equals source proximity minus the sum of final hop costs, floored at 0. Final cost = base step cost / (1 + proximity efficiency).</p>
        <p>Land steps start at 40. Gravel, paved, modern, and railroad roads reduce that by 20 / 25 / 30 / 35. A river reduces by 28. Road and river do not stack; only the larger reduction applies.</p>
        <p>A land-to-sea port step starts at 40, drops by 28 if an adjacent river is present, then multiplies by (1 − 0.5 × harbor capacity). Sea steps scale from 30 at 0% maritime presence to 5 at 100%.</p>
        <p>Max control = 0.75% per remaining proximity point + satisfaction term + integration + rank + capital + buildings + other modifiers, clamped to 0–100%.</p>
        <p>From Patch 1.4, levies, manpower, and sailors scale with control, with a 10% floor. Example: 27% control yields 27% military weight.</p>
        <p>Omitted: monthly drift of current control toward max control. The wiki only says control slowly trends; no verified rate is implemented. Enter other max-control modifiers yourself if your save shows extra values.</p>
        <p>King&apos;s Manor is listed as 50 on the Control page and was rebalanced toward 20 for some unique sources in Patch 1.2. The source field stays editable. Bailiff is not given a verified proximity-source value, so it uses the custom source field.</p>
        <p>NCountry PROXIMITY_TERRAIN_SPEED_FLOOR = 0.25 is a define name only; its exact role is undocumented and is not used here.</p>
      </Notes>
    </div>
  );
}

function HopCard({
  hop,
  index,
  cost,
  onChange,
  onRemove,
  onMove,
}: {
  hop: RouteHop;
  index: number;
  cost?: { baseCost: number; finalCost: number; totalEfficiency: number; notes: string[] };
  onChange: (patch: Partial<RouteHop>) => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
}) {
  return (
    <div className="panel p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">
          Hop {index + 1}: {hop.kind}
        </h3>
        <div className="flex gap-2 text-sm">
          <button type="button" className="rounded border border-[#2a3a55] px-2 py-1" onClick={() => onMove(-1)}>
            Up
          </button>
          <button type="button" className="rounded border border-[#2a3a55] px-2 py-1" onClick={() => onMove(1)}>
            Down
          </button>
          <button type="button" className="rounded border border-[#fb7185]/50 px-2 py-1 text-[#fb7185]" onClick={onRemove}>
            Remove
          </button>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="text-sm">
          Hop type
          <select className={inputClass} value={hop.kind} onChange={(e) => onChange({ kind: e.target.value as HopKind })}>
            <option value="land">Land (base 40)</option>
            <option value="port">Land-to-sea port</option>
            <option value="sea">Sea</option>
            <option value="lake">Lake (sea, 100% presence)</option>
            <option value="strait">Strait (sea presence)</option>
          </select>
        </label>
        {hop.kind === 'land' && (
          <>
            <label className="text-sm">
              Road
              <select className={inputClass} value={hop.road} onChange={(e) => onChange({ road: e.target.value as RoadType })}>
                <option value="none">No road</option>
                <option value="gravel_road">Gravel (−20)</option>
                <option value="paved_road">Paved (−25)</option>
                <option value="modern_road">Modern (−30)</option>
                <option value="railroad">Railroad (−35)</option>
              </select>
            </label>
            <Toggle label="River (−28, does not stack with road)" checked={hop.river} onChange={(river) => onChange({ river })} />
          </>
        )}
        {hop.kind === 'port' && (
          <>
            <Toggle label="Adjacent river (−28 before harbor)" checked={hop.adjacentRiver} onChange={(adjacentRiver) => onChange({ adjacentRiver })} />
            <label className="text-sm">
              Harbor capacity: {hop.harborCapacity.toFixed(2)}
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={hop.harborCapacity}
                onChange={(e) => onChange({ harborCapacity: Number(e.target.value) })}
                className="mt-2 w-full"
              />
            </label>
          </>
        )}
        {(hop.kind === 'sea' || hop.kind === 'strait') && (
          <>
            <label className="text-sm">
              Maritime presence: {Math.round(hop.maritimePresence * 100)}%
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={hop.maritimePresence}
                onChange={(e) => onChange({ maritimePresence: Number(e.target.value) })}
                className="mt-2 w-full"
              />
            </label>
            <label className="text-sm">
              Naval societal value: {hop.navalSocietalValue}
              <input
                type="range"
                min={0}
                max={100}
                value={hop.navalSocietalValue}
                onChange={(e) => onChange({ navalSocietalValue: Number(e.target.value) })}
                className="mt-2 w-full"
              />
            </label>
            {hop.kind === 'sea' && (
              <Toggle label="Overseas trade route advance (−10 open-sea cost)" checked={hop.overseasTradeRoute} onChange={(overseasTradeRoute) => onChange({ overseasTradeRoute })} />
            )}
          </>
        )}
        {hop.kind !== 'port' && (
          <>
            <label className="text-sm">
              Topography
              <select className={inputClass} value={hop.topography} onChange={(e) => onChange({ topography: e.target.value as Topography })}>
                <option value="flatland">Flatland</option>
                <option value="plateau">Plateau (−12.5% efficiency)</option>
                <option value="wetlands">Wetlands (−25%)</option>
                <option value="hills">Hills (−25%)</option>
                <option value="mountains">Mountains (−50%)</option>
              </select>
            </label>
            <label className="text-sm">
              Vegetation
              <select className={inputClass} value={hop.vegetation} onChange={(e) => onChange({ vegetation: e.target.value as Vegetation })}>
                <option value="none">None listed</option>
                <option value="desert">Desert (−5%)</option>
                <option value="farmland">Farmland (−5%)</option>
                <option value="woods">Woods (−12.5%)</option>
                <option value="forest">Forest (−25%)</option>
                <option value="jungle">Jungle (−50%)</option>
              </select>
            </label>
          </>
        )}
        <Num label="Development ( +50% efficiency at 100, scales)" value={hop.development} onChange={(development) => onChange({ development })} min={0} />
        <label className="text-sm">
          Local tribesmen share: {Math.round(hop.tribesmenShare * 100)}%
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={hop.tribesmenShare}
            onChange={(e) => onChange({ tribesmenShare: Number(e.target.value) })}
            className="mt-2 w-full"
          />
        </label>
        <Num label="Other local proximity efficiency (%)" value={hop.extraLocalEfficiency * 100} onChange={(n) => onChange({ extraLocalEfficiency: n / 100 })} step={0.1} />
        <div className="md:col-span-2 grid gap-2 sm:grid-cols-2">
          {EFF_BUILDINGS.map((b) => (
            <Toggle
              key={b.id}
              label={b.label}
              checked={hop.efficiencyBuildings.includes(b.id)}
              onChange={(on) =>
                onChange({
                  efficiencyBuildings: on ? [...hop.efficiencyBuildings, b.id] : hop.efficiencyBuildings.filter((x) => x !== b.id),
                })
              }
            />
          ))}
        </div>
      </div>
      {cost && (
        <p className="mt-3 font-mono text-sm text-[#7eb6ff]">
          Base {fmt(cost.baseCost)} · efficiency {fmtPct(cost.totalEfficiency * 100)} · final {Number.isFinite(cost.finalCost) ? fmt(cost.finalCost) : '∞'}
        </p>
      )}
      {cost?.notes.length ? <p className="mt-1 text-xs text-[#c5d0e0]">{cost.notes.join(' ')}</p> : null}
    </div>
  );
}
