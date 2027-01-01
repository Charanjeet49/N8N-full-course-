/** Halke SVG charts — koi library nahi, server par render. Hover par <title> se value dikhti hai. */
type Pt = { label: string; value: number };

const nice = (v: number) => { if (v <= 5) return 5; const p = 10 ** Math.floor(Math.log10(v)); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; };

function XLabels({ data }: { data: Pt[] }) {
  const n = data.length; const idx = n <= 8 ? data.map((_, i) => i) : [0, Math.round(n * 0.25), Math.round(n * 0.5), Math.round(n * 0.75), n - 1];
  return <div className="relative mt-2 h-4 text-[10px] text-muted">{idx.map((i) => <span key={i} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${n === 1 ? 50 : (i / (n - 1)) * 100}%` }}>{data[i]?.label}</span>)}</div>;
}

export function BarChart({ data, height = 160, color = '#6d28d9', fmt = (v: number) => String(v) }: { data: Pt[]; height?: number; color?: string; fmt?: (v: number) => string }) {
  const max = nice(Math.max(1, ...data.map((d) => d.value)));
  const w = 100 / Math.max(1, data.length);
  return (
    <div className="relative pl-7">
      <div className="absolute inset-y-0 left-0 flex w-6 flex-col justify-between pb-6 text-right text-[10px] text-muted"><span>{fmt(max)}</span><span>{fmt(max / 2)}</span><span>0</span></div>
      <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" className="h-40 w-full overflow-visible" role="img">
        {[0, 0.5, 1].map((g) => <line key={g} x1="0" x2="100" y1={height * g} y2={height * g} stroke="currentColor" strokeOpacity=".08" vectorEffect="non-scaling-stroke" />)}
        {data.map((d, i) => {
          const h = (d.value / max) * height;
          return <rect key={i} x={i * w + w * 0.16} width={w * 0.68} y={height - h} height={Math.max(h, d.value ? 1.5 : 0)} rx="0.6" fill={color} opacity={i === data.length - 1 ? 1 : 0.8}><title>{`${d.label}: ${fmt(d.value)}`}</title></rect>;
        })}
      </svg>
      <XLabels data={data} />
    </div>
  );
}

/** Area/line chart; `compare` = pichhla period (dotted line) */
export function AreaChart({ data, compare, color = '#7c3aed', height = 120, fmt = (v: number) => String(v), id = 'a' }: { data: Pt[]; compare?: Pt[]; color?: string; height?: number; fmt?: (v: number) => string; id?: string }) {
  const max = nice(Math.max(1, ...data.map((d) => d.value), ...(compare || []).map((d) => d.value)));
  const n = data.length;
  const x = (i: number) => (n === 1 ? 50 : (i / (n - 1)) * 100);
  const y = (v: number) => height - (v / max) * (height - 4);
  const line = (pts: Pt[]) => pts.map((p, i) => `${x(i)},${y(p.value)}`).join(' ');
  return (
    <div className="relative pl-8">
      <div className="absolute inset-y-0 left-0 flex w-7 flex-col justify-between pb-6 text-right text-[10px] text-muted"><span>{fmt(max)}</span><span>{fmt(Math.round(max / 2))}</span><span>0</span></div>
      <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" className="h-44 w-full overflow-visible" role="img">
        <defs><linearGradient id={`g-${id}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".32" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
        {[0, 0.5, 1].map((g) => <line key={g} x1="0" x2="100" y1={height * g} y2={height * g} stroke="currentColor" strokeOpacity=".08" vectorEffect="non-scaling-stroke" />)}
        {compare && <polyline points={line(compare)} fill="none" stroke="currentColor" strokeOpacity=".35" strokeWidth="1.5" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />}
        <polygon points={`0,${height} ${line(data)} 100,${height}`} fill={`url(#g-${id})`} />
        <polyline points={line(data)} fill="none" stroke={color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        {data.map((d, i) => <rect key={i} x={x(i) - 50 / n} width={100 / n} y="0" height={height} fill="transparent"><title>{`${d.label}: ${fmt(d.value)}${compare?.[i] ? `  (pehle: ${fmt(compare[i].value)})` : ''}`}</title></rect>)}
      </svg>
      <XLabels data={data} />
    </div>
  );
}

export function Spark({ values, color = '#10b981' }: { values: number[]; color?: string }) {
  const max = Math.max(1, ...values); const n = values.length;
  const pts = values.map((v, i) => `${(i / Math.max(1, n - 1)) * 100},${30 - (v / max) * 28}`).join(' ');
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="h-9 w-full">
      <polyline points={`0,30 ${pts} 100,30`} fill={color} fillOpacity=".14" stroke="none" />
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.8" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}

export function Funnel({ steps }: { steps: Pt[] }) {
  const top = Math.max(1, steps[0]?.value || 1);
  return (
    <div className="grid gap-2">
      {steps.map((s, i) => {
        const p = Math.round((s.value / top) * 100);
        const prev = i ? steps[i - 1].value : 0;
        const lost = i && prev ? Math.round(((prev - s.value) / prev) * 100) : 0;
        return (
          <div key={s.label} className="grid grid-cols-[9rem_1fr_4.5rem] items-center gap-3 text-xs">
            <span className="truncate font-semibold">{s.label}</span>
            <div className="h-7 rounded-lg bg-slate-100 dark:bg-white/5"><div className="flex h-7 items-center rounded-lg px-2 text-[11px] font-bold text-white" style={{ width: `${Math.max(p, 4)}%`, background: `linear-gradient(90deg, hsl(${268 - i * 14} 72% 52%), hsl(${250 - i * 14} 72% 60%))` }}>{s.value}</div></div>
            <span className="text-right text-muted">{p}%{lost > 0 && <small className="block text-[10px] text-red-500">−{lost}%</small>}</span>
          </div>
        );
      })}
    </div>
  );
}

export function Donut({ parts, size = 148, center, sub }: { parts: { label: string; value: number; color: string }[]; size?: number; center?: string | number; sub?: string }) {
  const total = parts.reduce((a, b) => a + b.value, 0);
  const r = 15.9; let acc = 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 36 36" className="size-full -rotate-90">
        <circle cx="18" cy="18" r={r} fill="none" stroke="currentColor" strokeOpacity=".08" strokeWidth="4" />
        {total > 0 && parts.map((p) => { const len = (p.value / total) * 100; const el = <circle key={p.label} cx="18" cy="18" r={r} fill="none" stroke={p.color} strokeWidth="4" strokeDasharray={`${len} ${100 - len}`} strokeDashoffset={-acc}><title>{`${p.label}: ${p.value}`}</title></circle>; acc += len; return el; })}
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center"><b className="text-2xl font-extrabold leading-none">{center ?? total}</b>{sub && <small className="mt-1 text-[10px] text-muted">{sub}</small>}</div>
    </div>
  );
}

/** Hafte ke din × ghante heatmap */
export function HeatGrid({ grid }: { grid: number[][] }) {
  const max = Math.max(1, ...grid.flat());
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return (
    <div className="overflow-x-auto">
      <div className="min-w-[560px]">
        {grid.map((row, w) => (
          <div key={w} className="flex items-center gap-[3px] py-[1.5px]">
            <span className="w-9 shrink-0 text-[10px] text-muted">{days[w]}</span>
            {row.map((v, h) => <span key={h} title={`${days[w]} ${h}:00 — ${v} views`} className="h-5 flex-1 rounded-[4px]" style={{ background: v ? `rgb(124 58 237 / ${0.12 + (v / max) * 0.88})` : 'rgb(148 163 184 / .12)' }} />)}
          </div>
        ))}
        <div className="flex gap-[3px] pl-9 pt-1 text-[9px] text-muted">{Array.from({ length: 24 }, (_, h) => <span key={h} className="flex-1 text-center">{h % 3 === 0 ? h : ''}</span>)}</div>
      </div>
    </div>
  );
}

export function HBars({ items, color = '#7c3aed', fmt = (v: number) => String(v), empty = 'Abhi data nahi' }: { items: Pt[]; color?: string; fmt?: (v: number) => string; empty?: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  if (!items.length) return <p className="py-6 text-center text-sm text-muted">{empty}</p>;
  return (
    <ul className="grid gap-2.5">
      {items.map((i) => (
        <li key={i.label} className="text-xs">
          <div className="mb-1 flex justify-between gap-3"><span className="truncate font-medium">{i.label}</span><b>{fmt(i.value)}</b></div>
          <div className="h-1.5 rounded-full bg-slate-100 dark:bg-white/5"><div className="h-1.5 rounded-full" style={{ width: `${(i.value / max) * 100}%`, background: color }} /></div>
        </li>
      ))}
    </ul>
  );
}

export function Delta({ value, invert = false }: { value: number; invert?: boolean }) {
  if (!value) return <span className="a-chip bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-slate-400">0%</span>;
  const good = invert ? value < 0 : value > 0;
  return <span className={`a-chip ${good ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300'}`}>{value > 0 ? '▲' : '▼'} {Math.abs(value)}%</span>;
}

export function Kpi({ label, value, sub, delta, spark, color, icon }: { label: string; value: string | number; sub?: string; delta?: number; spark?: number[]; color?: string; icon?: string }) {
  return (
    <div className="a-card relative overflow-hidden p-5">
      <div className="flex items-center justify-between gap-2"><small className="text-xs font-semibold text-muted">{icon && <span className="mr-1">{icon}</span>}{label}</small>{delta !== undefined && <Delta value={delta} />}</div>
      <b className="mt-2 block text-3xl font-extrabold tracking-tight">{value}</b>
      {sub && <small className="mt-0.5 block text-xs text-muted">{sub}</small>}
      {spark && <div className="-mx-5 -mb-5 mt-3"><Spark values={spark} color={color} /></div>}
    </div>
  );
}

export function Bar({ value, max = 100, color = '#7c3aed' }: { value: number; max?: number; color?: string }) {
  return <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-white/5"><div className="h-1.5 rounded-full" style={{ width: `${Math.min(100, (value / Math.max(1, max)) * 100)}%`, background: color }} /></div>;
}
