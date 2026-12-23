import type { ReactNode } from 'react';

export const inputClass = 'mt-1 w-full rounded-md border border-[#2a3a55] bg-[#0b1220] px-3 py-2';
export const eu5Accent = '#7eb6ff';

export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="panel p-4">
      <div className="text-xs uppercase tracking-wide text-[#c5d0e0]">{label}</div>
      <div className="mt-1 font-mono text-lg text-[#7eb6ff]">{value}</div>
    </div>
  );
}

export function Num({
  label,
  value,
  onChange,
  step = 1,
  min,
  max,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  step?: number;
  min?: number;
  max?: number;
}) {
  return (
    <label className="text-sm">
      {label}
      <input
        type="number"
        step={step}
        min={min}
        max={max}
        className={inputClass}
        value={Number.isFinite(value) ? value : 0}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

export function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

export function Notes({ title = 'Formula & Patch 1.4.10 Notes', children }: { title?: string; children: ReactNode }) {
  return (
    <aside className="panel border-[#7eb6ff]/40 p-4 text-sm text-[#c5d0e0]">
      <h2 className="mb-2 font-semibold text-[#7eb6ff]">{title}</h2>
      <div className="space-y-2">{children}</div>
    </aside>
  );
}

export function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-[#2a3a55]/70 py-1 text-sm last:border-0">
      <span className="text-[#c5d0e0]">{label}</span>
      <span className="font-mono text-[#e8eef8]">{value}</span>
    </div>
  );
}
