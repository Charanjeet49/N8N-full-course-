import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { courseMeta } from '@/lib/content';
import { courseAnalytics, delta, SEGMENTS, type Segment, type StudentRow } from '@/lib/analytics';
import { AreaChart, Bar, BarChart, Donut, Funnel, HBars, HeatGrid, Kpi } from '@/components/charts';
import { fmtDuration, timeAgo } from '@/lib/stats';

export const metadata: Metadata = { title: 'Analytics' };

const TABS = [['overview', '📊 Overview'], ['students', '👥 Students'], ['lessons', '📚 Lessons'], ['engagement', '⚡ Engagement']] as const;
type Tab = (typeof TABS)[number][0];
const SORTS: Record<string, [string, (a: StudentRow, b: StudentRow) => number]> = {
  progress: ['Progress', (a, b) => b.daysDone - a.daysDone || b.totalSec - a.totalSec],
  time: ['Time (period)', (a, b) => b.rangeSec - a.rangeSec],
  total: ['Total time', (a, b) => b.totalSec - a.totalSec],
  idle: ['Sabse zyada gayab', (a, b) => (b.daysIdle ?? 9999) - (a.daysIdle ?? 9999)],
  recent: ['Recent active', (a, b) => (b.lastActive?.getTime() || 0) - (a.lastActive?.getTime() || 0)],
  quiz: ['Quiz score', (a, b) => (b.quizAvg ?? -1) - (a.quizAvg ?? -1)],
  xp: ['XP', (a, b) => b.xp - a.xp],
  name: ['Naam', (a, b) => a.name.localeCompare(b.name)],
};

const Card = ({ title, sub, children, className = '', action }: { title: string; sub?: string; children: React.ReactNode; className?: string; action?: React.ReactNode }) => (
  <section className={`a-card p-6 ${className}`}>
    <div className="mb-4 flex items-start justify-between gap-3"><div><h2 className="font-bold">{title}</h2>{sub && <p className="mt-0.5 text-xs text-muted">{sub}</p>}</div>{action}</div>
    {children}
  </section>
);

export default async function Analytics({ searchParams }: { searchParams: Promise<{ course?: string; range?: string; tab?: string; seg?: string; sort?: string; q?: string }> }) {
  const sp = await searchParams;
  const courses = await db.course.findMany({ orderBy: { sortOrder: 'asc' } });
  const course = courses.find((c) => c.slug === sp.course) || courses.find((c) => c.isDefault) || courses[0];
  if (!course) return <p>Koi course nahi.</p>;
  const meta = courseMeta(course.slug);
  const totalDays = meta?.totalDays || 25;
  const range = [7, 14, 30, 90, 365].includes(Number(sp.range)) ? Number(sp.range) : 30;
  const tab: Tab = (TABS.map((t) => t[0]) as string[]).includes(sp.tab || '') ? (sp.tab as Tab) : 'overview';
  const a = await courseAnalytics({ courseId: course.id, totalDays, titles: (meta?.days || []).map((d) => d.title), range });

  const qs = (o: Record<string, string | undefined>) => '?' + new URLSearchParams(Object.entries({ course: course.slug, range: String(range), tab, ...o }).filter(([, v]) => v) as [string, string][]).toString();
  const rangeLabel = range === 365 ? '1 saal' : `${range} din`;
  const waNum = (p: string | null) => (p || '').replace(/\D/g, '').replace(/^(\d{10})$/, '91$1');

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="a-kicker">Analytics</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">{course.title}</h1>
          <p className="mt-1 text-sm text-muted">{a.enrolled} students ke paas access · pichhle {rangeLabel} ka data · {a.kpi.liveNow ? <b className="text-emerald-600">● {a.kpi.liveNow} abhi online</b> : 'abhi koi online nahi'}</p>
        </div>
        <form className="flex flex-wrap gap-2">
          <input type="hidden" name="tab" value={tab} />
          {courses.length > 1 && <select name="course" defaultValue={course.slug} className="a-input !w-auto !py-1.5">{courses.map((c) => <option key={c.id} value={c.slug}>{c.title}</option>)}</select>}
          <div className="flex rounded-xl border border-slate-200 bg-white p-0.5 dark:border-white/10 dark:bg-white/5">
            {[7, 14, 30, 90, 365].map((r) => <a key={r} href={qs({ range: String(r) })} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${r === range ? 'bg-brand-700 text-white' : 'text-muted hover:text-ink dark:hover:text-white'}`}>{r === 365 ? '1Y' : `${r}D`}</a>)}
          </div>
          <a href={`/admin/analytics/export?course=${course.slug}&range=${range}`} className="a-btn a-btn-ghost a-btn-sm">⬇ CSV</a>
        </form>
      </div>

      <nav className="mt-6 flex gap-1 overflow-x-auto border-b border-slate-200 dark:border-white/10">
        {TABS.map(([k, t]) => <a key={k} href={qs({ tab: k, seg: undefined, sort: undefined })} className={`-mb-px shrink-0 border-b-2 px-4 py-2.5 text-sm font-semibold ${tab === k ? 'border-brand-600 text-brand-700 dark:text-brand-300' : 'border-transparent text-muted hover:text-ink dark:hover:text-white'}`}>{t}</a>)}
      </nav>

      {tab === 'overview' && (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Kpi icon="🔥" label="Active students" value={a.kpi.active.cur} sub={`${a.kpi.today} aaj · ${a.enrolled ? Math.round((a.kpi.active.cur / a.enrolled) * 100) : 0}% of enrolled`} delta={delta(a.kpi.active.cur, a.kpi.active.prev)} spark={a.charts.active.map((x) => x.value)} color="#10b981" />
            <Kpi icon="⏱" label="Total padhai" value={fmtDuration(a.kpi.seconds.cur)} sub={a.kpi.active.cur ? `~${fmtDuration(Math.round(a.kpi.seconds.cur / a.kpi.active.cur))} har active student` : '—'} delta={delta(a.kpi.seconds.cur, a.kpi.seconds.prev)} spark={a.charts.minutes.map((x) => x.value)} color="#7c3aed" />
            <Kpi icon="✅" label="Din complete kiye" value={a.kpi.completions.cur} sub={`Quiz avg ${a.quizAvg === null ? '—' : `${a.quizAvg}%`}`} delta={delta(a.kpi.completions.cur, a.kpi.completions.prev)} spark={a.charts.completions.map((x) => x.value)} color="#0ea5e9" />
            <Kpi icon="🆕" label="Naye registrations" value={a.kpi.signups.cur} sub={`${a.kpi.leads.cur} naye leads · ${a.kpi.views.cur} page views`} delta={delta(a.kpi.signups.cur, a.kpi.signups.prev)} spark={a.charts.signups.map((x) => x.value)} color="#f59e0b" />
          </div>

          {!!a.insights.length && (
            <section className="mt-6 rounded-2xl border border-brand-200 bg-gradient-to-br from-brand-50 to-white p-6 dark:border-brand-400/20 dark:from-brand-500/10 dark:to-transparent">
              <h2 className="font-bold">💡 Aapke liye insights</h2>
              <ul className="mt-3 grid gap-2 md:grid-cols-2">
                {a.insights.map((i) => {
                  const dot = { good: 'bg-emerald-500', warn: 'bg-amber-500', bad: 'bg-red-500', info: 'bg-brand-500' }[i.tone];
                  const body = <><span className={`mt-1.5 size-2 shrink-0 rounded-full ${dot}`} /><span className="flex-1">{i.text}</span>{i.href && <span className="text-brand-600">→</span>}</>;
                  return <li key={i.text}>{i.href ? <a href={qs(Object.fromEntries(new URLSearchParams(i.href.slice(1))))} className="flex gap-3 rounded-xl bg-white/70 p-3 text-sm hover:bg-white dark:bg-black/20">{body}</a> : <div className="flex gap-3 rounded-xl bg-white/70 p-3 text-sm dark:bg-black/20">{body}</div>}</li>;
                })}
              </ul>
            </section>
          )}

          <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
            <Card title="🔥 Roz active students" sub="Dotted line = usse pichhla period">
              <AreaChart id="act" data={a.charts.active} compare={a.charts.activePrev} color="#10b981" />
              <div className="mt-6"><h3 className="mb-3 text-sm font-bold">⏱ Roz padhai (minutes)</h3><BarChart data={a.charts.minutes} fmt={(v) => `${v}m`} /></div>
            </Card>
            <Card title="🧭 Student health" sub="Har student kis haal mein hai">
              <div className="flex flex-wrap items-center gap-6">
                <Donut parts={a.segCount.map((s) => ({ label: s.label, value: s.value, color: s.color }))} sub="students" />
                <ul className="grid flex-1 gap-2 text-sm">
                  {a.segCount.map((s) => <li key={s.key}><a href={qs({ tab: 'students', seg: s.key })} className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-slate-50 dark:hover:bg-white/5"><span className="size-2.5 rounded-full" style={{ background: s.color }} /><span className="flex-1">{s.icon} {s.label}</span><b>{s.value}</b></a></li>)}
                </ul>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-3">
                {([
                  ['Avg progress', a.rows.length ? `${Math.round(a.rows.reduce((x, r) => x + r.pct, 0) / a.rows.length)}%` : '—'],
                  ['Avg quiz score', a.quizAvg === null ? '—' : `${a.quizAvg}%`],
                  ['Avg time / student', a.rows.length ? fmtDuration(Math.round(a.rows.reduce((x, r) => x + r.totalSec, 0) / a.rows.length)) : '—'],
                  ['Course poora kiya', `${a.rows.filter((r) => r.daysDone >= totalDays).length} students`],
                  ['Streak chal rahi', `${a.rows.filter((r) => r.streak >= 2).length} students`],
                  ['Avg active din', a.rows.length ? `${Math.round((a.rows.reduce((x, r) => x + r.activeDays, 0) / a.rows.length) * 10) / 10} / ${range}` : '—'],
                ] as [string, string][]).map(([l, v]) => <div key={l} className="rounded-xl bg-slate-50 p-3 dark:bg-white/5"><small className="text-[11px] text-muted">{l}</small><b className="block">{v}</b></div>)}
              </div>
            </Card>
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-2">
            <Card title="🔻 Course funnel" sub="Register se poora course tak — har step par kitne bache"><Funnel steps={a.funnel} /></Card>
            <Card title="📆 Weekly retention" sub="Jis hafte access mila, uske baad har hafte kitne % wapas aaye">
              <Cohorts cohorts={a.cohorts} />
            </Card>
          </div>
        </>
      )}

      {tab === 'students' && <StudentsTab a={a} sp={sp} qs={qs} waNum={waNum} totalDays={totalDays} />}

      {tab === 'lessons' && (
        <>
          <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
            <Card title="📚 Har din: kitne shuru, kitne complete" sub="Halka = shuru kiya · Gehra = complete">
              <LessonBars rows={a.perLesson} />
              <h3 className="mb-3 mt-8 text-sm font-bold">⏱ Har din par average time (minutes)</h3>
              <BarChart data={a.perLesson.map((l) => ({ label: `D${l.d}`, value: Math.round(l.avgSec / 60) }))} color="#0ea5e9" fmt={(v) => `${v}m`} />
            </Card>
            <Card title="⚠️ Sabse mushkil din" sub="Kam completion wale din (3+ students)">
              <ul className="grid gap-2">
                {a.perLesson.filter((l) => l.started >= 3).sort((x, y) => x.rate - y.rate).slice(0, 6).map((l) => (
                  <li key={l.d} className="rounded-xl bg-slate-50 p-3 text-sm dark:bg-white/5"><div className="flex justify-between"><b>Day {l.d}</b><span className="text-red-600">{l.rate}%</span></div><small className="block truncate text-muted">{l.title}</small></li>
                ))}
                {!a.perLesson.some((l) => l.started >= 3) && <li className="py-6 text-center text-sm text-muted">Kam se kam 3 students ka data aane par dikhega</li>}
              </ul>
            </Card>
          </div>
          <section className="a-card mt-6 overflow-x-auto p-6">
            <h2 className="font-bold">📋 Din-wise poori report</h2>
            <table className="a-table mt-3 min-w-[980px]">
              <thead><tr><th>Day</th><th>Shuru</th><th>Complete</th><th>Completion</th><th>Aage nahi badhe</th><th>Avg time</th><th>Median time</th><th>Quiz avg</th><th>Views</th><th>Class Mode</th></tr></thead>
              <tbody>{a.perLesson.map((l) => (
                <tr key={l.d}>
                  <td className="max-w-[260px]"><a href={`/day/${l.d}`} target="_blank" className="font-semibold">D{String(l.d).padStart(2, '0')}</a><small className="block truncate text-xs text-muted">{l.title}</small></td>
                  <td>{l.started}</td><td>{l.done}</td>
                  <td><div className="flex w-28 items-center gap-2"><Bar value={l.rate} color={l.rate >= 70 ? '#10b981' : l.rate >= 40 ? '#f59e0b' : '#ef4444'} /><span className="text-xs">{l.started ? `${l.rate}%` : '—'}</span></div></td>
                  <td>{l.dropOff === null || !a.perLesson[l.d - 2]?.started ? '—' : <span className={l.dropOff >= 30 ? 'font-semibold text-red-600' : ''}>{l.dropOff}%</span>}</td>
                  <td>{l.avgSec ? fmtDuration(l.avgSec) : '—'}</td><td>{l.medianSec ? fmtDuration(l.medianSec) : '—'}</td>
                  <td>{l.quiz === null ? '—' : `${l.quiz}%`}</td><td>{l.views}</td><td>{l.classViews}</td>
                </tr>
              ))}</tbody>
            </table>
          </section>
        </>
      )}

      {tab === 'engagement' && (
        <>
          <Card className="mt-6" title="🕐 Kab padhte hain? (IST)" sub="Hafte ke din × ghante — gehra rang = zyada views"><HeatGrid grid={a.heat} /></Card>
          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <Card title="👀 Sabse zyada dekhe gaye pages"><HBars items={a.topPages.map((p) => ({ label: `${p.path} · ${p.users} students`, value: p.views }))} /></Card>
            <Card title="⬇️ Top downloads"><HBars items={a.downloads} color="#10b981" /></Card>
            <Card title="📱 Device aur browser" sub="Naye views se (ab track ho raha hai)">
              {a.devices.length ? (
                <div className="flex items-center gap-5"><Donut size={120} parts={a.devices.map((d, i) => ({ ...d, color: ['#7c3aed', '#10b981', '#f59e0b'][i] || '#94a3b8' }))} sub="views" />
                  <ul className="grid gap-1.5 text-sm">{a.devices.map((d, i) => <li key={d.label} className="flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: ['#7c3aed', '#10b981', '#f59e0b'][i] || '#94a3b8' }} />{d.label} <b>{d.value}</b></li>)}</ul></div>
              ) : <p className="py-6 text-center text-sm text-muted">Students ke naye visits se data aayega</p>}
              {!!a.browsers.length && <div className="mt-5"><HBars items={a.browsers.slice(0, 5)} color="#0ea5e9" /></div>}
            </Card>
          </div>
        </>
      )}
    </>
  );
}

function Cohorts({ cohorts }: { cohorts: { label: string; size: number; cells: (number | null)[] }[] }) {
  const rows = cohorts.filter((c) => c.size);
  if (!rows.length) return <p className="py-8 text-center text-sm text-muted">Students ke access milne ke baad yahan hafte-dar-hafte retention dikhega</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[480px] text-[11px]">
        <thead><tr className="text-muted"><th className="px-1 py-1 text-left font-semibold">Hafta</th><th className="px-1 text-left font-semibold">Students</th>{Array.from({ length: 8 }, (_, i) => <th key={i} className="px-1 font-semibold">W{i}</th>)}</tr></thead>
        <tbody>{rows.map((c) => (
          <tr key={c.label}><td className="px-1 py-1 font-semibold">{c.label}</td><td className="px-1">{c.size}</td>
            {Array.from({ length: 8 }, (_, i) => { const v = c.cells[i]; return <td key={i} className="p-0.5">{v === undefined ? null : <div className="rounded-md py-1.5 text-center font-semibold" style={{ background: `rgb(16 185 129 / ${0.08 + ((v || 0) / 100) * 0.85})`, color: (v || 0) > 55 ? '#fff' : undefined }}>{v}%</div>}</td>; })}
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function LessonBars({ rows }: { rows: { d: number; started: number; done: number; title: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.started));
  return (
    <div>
      <div className="flex h-48 items-end gap-1">
        {rows.map((r) => (
          <div key={r.d} className="relative flex h-full flex-1 items-end" title={`Day ${r.d}: ${r.started} shuru, ${r.done} complete — ${r.title}`}>
            <div className="w-full rounded-t-md bg-brand-200 dark:bg-brand-500/30" style={{ height: `${(r.started / max) * 100}%` }} />
            <div className="absolute bottom-0 w-full rounded-t-md bg-brand-600" style={{ height: `${(r.done / max) * 100}%` }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-1 text-[9px] text-muted">{rows.map((r) => <span key={r.d} className="flex-1 text-center">{r.d % 5 === 0 || r.d === 1 ? r.d : ''}</span>)}</div>
    </div>
  );
}

function StudentsTab({ a, sp, qs, waNum, totalDays }: { a: Awaited<ReturnType<typeof courseAnalytics>>; sp: { seg?: string; sort?: string; q?: string }; qs: (o: Record<string, string | undefined>) => string; waNum: (p: string | null) => string; totalDays: number }) {
  const seg = (Object.keys(SEGMENTS) as string[]).includes(sp.seg || '') ? (sp.seg as Segment) : undefined;
  const sortKey = SORTS[sp.sort || ''] ? sp.sort! : seg === 'risk' || seg === 'churn' ? 'idle' : 'progress';
  const q = (sp.q || '').trim().toLowerCase();
  const rows = a.rows.filter((r) => (!seg || r.segment === seg) && (!q || [r.name, r.email, r.phone, r.city].some((v) => v?.toLowerCase().includes(q)))).sort(SORTS[sortKey][1]);
  const maxSec = Math.max(1, ...a.rows.map((r) => r.rangeSec));
  return (
    <>
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-5">
        {a.segCount.map((s) => (
          <a key={s.key} href={qs({ seg: seg === s.key ? undefined : s.key, sort: sp.sort })} className={`a-card p-4 transition hover:-translate-y-0.5 ${seg === s.key ? 'ring-2 ring-brand-500' : ''}`}>
            <div className="flex items-center justify-between"><span className="text-lg">{s.icon}</span><b className="text-2xl">{s.value}</b></div>
            <b className="mt-1 block text-sm" style={{ color: s.color }}>{s.label}</b><small className="block text-[11px] leading-snug text-muted">{s.hint}</small>
          </a>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <form className="flex gap-2">
          {['course', 'range', 'tab', 'seg', 'sort'].map((k) => { const v = new URLSearchParams(qs({ seg, sort: sp.sort })).get(k); return v ? <input key={k} type="hidden" name={k} value={v} /> : null; })}
          <input name="q" defaultValue={sp.q} placeholder="Naam, email, phone, city…" className="a-input !w-60 !py-1.5" />
        </form>
        <span className="ml-auto text-xs text-muted">Sort:</span>
        {Object.entries(SORTS).map(([k, [t]]) => <a key={k} href={qs({ seg, sort: k, q: sp.q })} className={`a-btn a-btn-sm ${sortKey === k ? 'a-btn-primary' : 'a-btn-ghost'}`}>{t}</a>)}
      </div>
      <section className="a-card mt-4 overflow-x-auto">
        <table className="a-table min-w-[1100px]">
          <thead><tr><th>Student</th><th>Health</th><th>Progress</th><th>Aakhri din</th><th>Time (period)</th><th>Active din</th><th>Streak</th><th>Quiz</th><th>XP</th><th>Last active</th><th /></tr></thead>
          <tbody>
            {rows.map((r) => { const s = SEGMENTS[r.segment]; return (
              <tr key={r.id}>
                <td><a href={`/admin/students/${r.id}`} className="flex items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-xl text-xs font-bold text-white" style={{ background: s.color }}>{r.name.slice(0, 2).toUpperCase()}</span><span className="min-w-0"><b className="block max-w-[180px] truncate">{r.name}</b><small className="block max-w-[180px] truncate text-xs text-muted">{r.city || r.email}</small></span></a></td>
                <td><span className="a-chip" style={{ background: `${s.color}22`, color: s.color }}>{s.icon} {s.label}</span></td>
                <td><div className="flex w-32 items-center gap-2"><Bar value={r.pct} color="#10b981" /><span className="text-xs font-semibold">{r.daysDone}/{totalDays}</span></div></td>
                <td>{r.furthest ? `Day ${r.furthest}` : '—'}</td>
                <td><div className="w-24"><span className="text-xs">{fmtDuration(r.rangeSec)}</span><Bar value={r.rangeSec} max={maxSec} /></div></td>
                <td>{r.activeDays}</td>
                <td>{r.streak ? `🔥 ${r.streak}` : '—'}</td>
                <td>{r.quizAvg === null ? '—' : `${r.quizAvg}%`}</td>
                <td>{r.xp}</td>
                <td className="text-xs">{timeAgo(r.lastActive)}</td>
                <td>{waNum(r.phone) && <a target="_blank" rel="noopener" className="a-btn a-btn-ghost a-btn-sm" title="WhatsApp reminder" href={`https://wa.me/${waNum(r.phone)}?text=${encodeURIComponent(r.segment === 'new' ? `Namaste ${r.name}! Aapka n8n course account ready hai — aaj Day 1 shuru karein? 🚀` : `Namaste ${r.name}! Aapne Day ${r.furthest || 1} tak padha hai — aaj agla din complete karein? 💪`)}`}>💬</a>}</td>
              </tr>
            ); })}
            {!rows.length && <tr><td colSpan={11} className="py-10 text-center text-muted">Is filter mein koi student nahi</td></tr>}
          </tbody>
        </table>
      </section>
    </>
  );
}
