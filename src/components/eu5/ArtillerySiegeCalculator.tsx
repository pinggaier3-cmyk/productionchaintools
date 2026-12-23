import { useMemo, useState } from 'react';
import { fmt, fmtPct } from '../../lib/format';
import { artilleryCalc } from '../../lib/eu5/data';
import { barrageForAge, calculateArtillery, calculateCombat } from '../../lib/eu5/engine';
import type { AgeId } from '../../lib/eu5/types';
import { Notes, Num, Row, Stat, Toggle, inputClass } from './ui';

const AGES: { id: AgeId; label: string }[] = [
  { id: 'age_1_traditions', label: 'Age of Traditions (barrage 1)' },
  { id: 'age_2_renaissance', label: 'Renaissance (barrage 3)' },
  { id: 'age_3_discovery', label: 'Discovery (barrage 4)' },
  { id: 'age_4_reformation', label: 'Reformation (barrage 5)' },
  { id: 'age_5_absolutism', label: 'Absolutism (barrage 7)' },
  { id: 'age_6_revolutions', label: 'Revolutions (barrage 9)' },
];

const bombard = artilleryCalc.constants.bombard_efficiency_by_age as Record<string, number>;

export default function ArtillerySiegeCalculator() {
  const [age, setAge] = useState<AgeId>('age_2_renaissance');
  const [fortLevel, setFortLevel] = useState(2);
  const [artilleryCount, setArtilleryCount] = useState(4);
  const [strengthPct, setStrengthPct] = useState(100);
  const [maxBonus, setMaxBonus] = useState(5);
  const [breaches, setBreaches] = useState(0);
  const [coastal, setCoastal] = useState(false);
  const [roll, setRoll] = useState(9);
  const [terrain, setTerrain] = useState(0);
  const [crossing, setCrossing] = useState(0);
  const [men, setMen] = useState(1000);

  const siege = useMemo(
    () =>
      calculateArtillery({
        age,
        fortLevel,
        artilleryCount,
        strengthRatio: strengthPct / 100,
        maxBonus,
        breaches,
        coastalUnblockaded: coastal,
      }),
    [age, fortLevel, artilleryCount, strengthPct, maxBonus, breaches, coastal],
  );

  const combat = useMemo(
    () => calculateCombat({ roll, terrainDice: terrain, crossingDice: crossing, menInRegiment: men }),
    [roll, terrain, crossing, men],
  );

  return (
    <div className="space-y-6">
      <div className="panel grid gap-4 p-4 md:grid-cols-2">
        <label className="text-sm">
          Age
          <select className={inputClass} value={age} onChange={(e) => setAge(e.target.value as AgeId)}>
            {AGES.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </select>
        </label>
        <Num label="Fort level" value={fortLevel} onChange={setFortLevel} min={1} />
        <Num label="Artillery regiments" value={artilleryCount} onChange={setArtilleryCount} min={0} />
        <label className="text-sm">
          Regiment strength ratio: {strengthPct}%
          <input type="range" min={0} max={100} value={strengthPct} onChange={(e) => setStrengthPct(Number(e.target.value))} className="mt-2 w-full" />
        </label>
        <Num label="Artillery bonus cap (starts at 5, raisable by modifiers)" value={maxBonus} onChange={setMaxBonus} min={0} />
        <Num label="Breaches (0–3, +1 siege dice each)" value={breaches} onChange={setBreaches} min={0} max={3} />
        <Toggle label="Coastal fort that is not blockaded (−1 siege dice)" checked={coastal} onChange={setCoastal} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Barrage per regiment" value={fmt(siege.barragePerUnit * (strengthPct / 100))} />
        <Stat label="Total barrage" value={fmt(siege.totalBarrage)} />
        <Stat label="Siege bonus" value={`+${siege.siegeBonus}`} />
        <Stat label="Siege dice range" value={`${fmt(siege.diceMin, 0)} … ${fmt(siege.diceMax, 0)}`} />
      </div>

      <div className="panel overflow-x-auto">
        <h3 className="px-3 py-2 font-semibold text-[#7eb6ff]">Breakpoints for +1 to +{Math.min(5, maxBonus)}</h3>
        <table className="min-w-full text-left text-sm">
          <thead className="bg-[#182338]">
            <tr>
              <th className="px-3 py-2">Bonus</th>
              <th className="px-3 py-2">Minimum artillery</th>
              <th className="px-3 py-2">Total barrage needed</th>
            </tr>
          </thead>
          <tbody>
            {siege.breakpoints.map((b) => (
              <tr key={b.bonus} className="border-t border-[#2a3a55]">
                <td className="px-3 py-2">+{b.bonus}</td>
                <td className="px-3 py-2 font-mono">{Number.isFinite(b.minArtillery) ? b.minArtillery : '—'}</td>
                <td className="px-3 py-2 font-mono">{Number.isFinite(b.totalBarrageNeeded) ? fmt(b.totalBarrageNeeded) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="panel p-4">
        <h3 className="mb-2 font-semibold text-[#7eb6ff]">Siege result detail</h3>
        <Row label="Unrounded barrage / (3 × fort level)" value={fmt(siege.rawBonus, 3)} />
        <Row label="Rounded bonus after cap" value={`+${siege.siegeBonus}`} />
        <Row label="Age barrage at full strength" value={String(barrageForAge(age))} />
        <p className="mt-2 text-sm text-[#c5d0e0]">
          Siege dice use a 1–14 roll, −1 per fort level, + artillery bonus, +1 per breach, and −1 if the fort is coastal and not blockaded. A siege is won at result 20.
        </p>
      </div>

      <div className="panel grid gap-4 p-4 md:grid-cols-2">
        <h3 className="md:col-span-2 font-semibold text-[#7eb6ff]">Base combat strength and morale damage</h3>
        <Num label="Dice roll" value={roll} onChange={setRoll} />
        <Num label="Terrain dice modifier" value={terrain} onChange={setTerrain} />
        <Num label="Crossing dice modifier" value={crossing} onChange={setCrossing} />
        <Num label="Men in regiment" value={men} onChange={setMen} min={0} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Base strength dice impact" value={fmt(combat.diceImpactStrength)} />
        <Stat label="Base morale dice impact" value={fmt(combat.diceImpactMorale, 3)} />
        <Stat label="Regiment strength factor" value={fmt(combat.regimentStrengthFactor, 3)} />
        <Stat label="Strength × men/1000" value={fmt(combat.scaledStrengthDamage)} />
      </div>

      <div className="panel p-4 text-sm text-[#c5d0e0]">
        <h3 className="mb-2 font-semibold text-[#7eb6ff]">Verified combat reference</h3>
        <p>Bombard efficiency by age: Traditions {fmtPct(bombard.age_1 * 100)}, Renaissance {fmtPct(bombard.age_2 * 100)}, Discovery {fmtPct(bombard.age_3 * 100)}, Reformation {fmtPct(bombard.age_4 * 100)}, Absolutism {fmtPct(bombard.age_5 * 100)}, Revolutions {fmtPct(bombard.age_6 * 100)}.</p>
        <p className="mt-2">Bombard phase lasts 5 hours. Each hour, artillery has a chance equal to bombardment efficiency + 10% to damage an enemy regiment in the same section. Siege regiments for artillery define: 2. Max breaches: 3. Land morale: 3. Levy discipline penalty: −10%. Levy combat efficiency base: 75%. Experience damage reduction: 0.5% per point, up to 50%. Cavalry takes 75% damage; artillery takes 125%. Each battle section holds at most 125% of battle frontage.</p>
      </div>

      <Notes>
        <p>Patch 1.4 artillery bonus = total barrage / (3 × fort level), rounded to the nearest integer, then capped at +5 unless you raise the cap. Each regiment contributes age barrage × strength ratio.</p>
        <p>Worked example: 4 Renaissance cannons at full strength vs fort level 2 → total barrage 12; 12 / 6 = 2 → +2.</p>
        <p>Base land strength damage = 10 + (roll − 1 + terrain + crossing) × 2. Base morale damage = 0.05 + (roll − 1 + terrain + crossing) × 0.01. Strength damage then scales by men in regiment / 1000.</p>
        <p>Military tactics damage reduction is omitted. The wiki describes that function as unclear, so this tool shows the base dice impact only.</p>
        <p>The pre-1.4 artillery formula is obsolete and is not used.</p>
      </Notes>
    </div>
  );
}
