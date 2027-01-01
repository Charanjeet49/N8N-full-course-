/** Pichhle 17 hafton ka activity heatmap (GitHub jaisa) */
export function Heatmap({ data, weeks = 17 }: { data: { date: string; seconds: number }[]; weeks?: number }) {
  const map = new Map(data.map((d) => [d.date, d.seconds]));
  const ist = new Date(Date.now() + 5.5 * 3600e3);
  const today = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate()));
  const start = new Date(today.getTime() - ((weeks - 1) * 7 + today.getUTCDay()) * 864e5);
  const cols: { date: string; s: number; future: boolean }[][] = [];
  for (let w = 0; w < weeks; w++) {
    const col = [];
    for (let d = 0; d < 7; d++) {
      const dt = new Date(start.getTime() + (w * 7 + d) * 864e5);
      const k = dt.toISOString().slice(0, 10);
      col.push({ date: k, s: map.get(k) || 0, future: dt > today });
    }
    cols.push(col);
  }
  const shade = (s: number) => (s === 0 ? 'bg-slate-100 dark:bg-white/5' : s < 600 ? 'bg-brand-200 dark:bg-brand-900' : s < 1800 ? 'bg-brand-400 dark:bg-brand-700' : s < 3600 ? 'bg-brand-600' : 'bg-brand-800 dark:bg-brand-400');
  return (
    <div className="flex gap-1 overflow-x-auto pb-1">
      {cols.map((col, i) => (
        <div key={i} className="grid gap-1">
          {col.map((c) => <span key={c.date} title={`${c.date}: ${Math.round(c.s / 60)} min`} className={`size-3 rounded-[3px] ${c.future ? 'opacity-0' : shade(c.s)}`} />)}
        </div>
      ))}
    </div>
  );
}
