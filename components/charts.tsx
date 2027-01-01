/** Halke SVG charts — koi library nahi, server par render */
export function BarChart({ data, height = 160, color = '#6d28d9', fmt = (v: number) => String(v) }: { data: { label: string; value: number }[]; height?: number; color?: string; fmt?: (v: number) => string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const w = 100 / Math.max(1, data.length);
  return (
    <div>
      <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" className="h-40 w-full overflow-visible" role="img">
        {[0.25, 0.5, 0.75].map((g) => <line key={g} x1="0" x2="100" y1={height * g} y2={height * g} stroke="currentColor" strokeOpacity=".07" vectorEffect="non-scaling-stroke" />)}
        {data.map((d, i) => {
          const h = (d.value / max) * (height - 4);
          return (
            <rect key={i} x={i * w + w * 0.18} width={w * 0.64} y={height - h} height={Math.max(h, d.value ? 1.5 : 0)} rx="0.8" fill={color} opacity={i === data.length - 1 ? 1 : 0.78}>
              <title>{`${d.label}: ${fmt(d.value)}`}</title>
            </rect>
          );
        })}
      </svg>
      <div className="mt-2 flex justify-between text-[10px] text-muted"><span>{data[0]?.label}</span><span>{data[Math.floor(data.length / 2)]?.label}</span><span>{data[data.length - 1]?.label}</span></div>
    </div>
  );
}

export function Spark({ values, color = '#10b981' }: { values: number[]; color?: string }) {
  const max = Math.max(1, ...values); const n = values.length;
  const pts = values.map((v, i) => `${(i / Math.max(1, n - 1)) * 100},${30 - (v / max) * 28}`).join(' ');
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="h-8 w-full">
      <polyline points={`0,30 ${pts} 100,30`} fill={color} fillOpacity=".12" stroke="none" />
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.6" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}

export function Funnel({ steps }: { steps: { label: string; value: number }[] }) {
  const top = Math.max(1, steps[0]?.value || 1);
  return (
    <div className="grid gap-2.5">
      {steps.map((s, i) => {
        const pct = Math.round((s.value / top) * 100);
        return (
          <div key={s.label}>
            <div className="mb-1 flex justify-between text-xs"><span className="font-semibold">{s.label}</span><span className="text-muted">{s.value} · {pct}%</span></div>
            <div className="h-3 rounded-full bg-slate-100 dark:bg-white/5"><div className="h-3 rounded-full" style={{ width: `${Math.max(pct, 1.5)}%`, background: `hsl(${265 - i * 22} 70% ${52 + i * 2}%)` }} /></div>
          </div>
        );
      })}
    </div>
  );
}
