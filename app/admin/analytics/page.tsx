import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { courseMeta } from '@/lib/content';
import { BarChart, Funnel } from '@/components/charts';
import { fmtDuration } from '@/lib/stats';

export const metadata: Metadata = { title: 'Analytics' };
const DAY = 864e5;

export default async function Analytics({ searchParams }: { searchParams: Promise<{ course?: string; range?: string }> }) {
  const sp = await searchParams;
  const courses = await db.course.findMany({ orderBy: { sortOrder: 'asc' } });
  const course = courses.find((c) => c.slug === sp.course) || courses.find((c) => c.isDefault) || courses[0];
  if (!course) return <p>Koi course nahi.</p>;
  const meta = courseMeta(course.slug);
  const total = meta?.totalDays || 25;
  const range = [7, 30, 90].includes(Number(sp.range)) ? Number(sp.range) : 30;
  const since = new Date(Date.now() - range * DAY);

  const [enrolled, registered, approved, lessonAll, daily, downloads, topXp, hourly] = await Promise.all([
    db.enrollment.count({ where: { courseId: course.id, status: 'ACTIVE' } }),
    db.user.count({ where: { role: 'STUDENT' } }),
    db.user.count({ where: { role: 'STUDENT', status: 'ACTIVE' } }),
    db.lessonProgress.findMany({ where: { courseId: course.id }, select: { userId: true, lesson: true, seconds: true, completedAt: true, quizScore: true, views: true } }),
    db.dailyActivity.findMany({ where: { date: { gte: since } }, select: { date: true, seconds: true, userId: true } }),
    db.activityEvent.groupBy({ by: ['path'], where: { type: 'download', courseId: course.id, createdAt: { gte: since } }, _count: true, orderBy: { _count: { path: 'desc' } }, take: 8 }),
    db.progress.findMany({ where: { courseId: course.id }, orderBy: { xp: 'desc' }, take: 10, include: { user: { select: { name: true, id: true } } } }),
    db.activityEvent.findMany({ where: { type: 'view', createdAt: { gte: since } }, select: { createdAt: true }, orderBy: { createdAt: 'desc' }, take: 50000 }),
  ]);
  const lessonRows = lessonAll.filter((r) => r.lesson.startsWith('/day/'));

  const per = Array.from({ length: total }, (_, i) => {
    const d = i + 1;
    const rows = lessonRows.filter((r) => r.lesson === `/day/${d}` || r.lesson === `/day/${d}/class`);
    const users = new Set(rows.map((r) => r.userId));
    const lessonOnly = rows.filter((r) => r.lesson === `/day/${d}`);
    const done = lessonOnly.filter((r) => r.completedAt).length;
    const quiz = lessonOnly.filter((r) => r.quizScore !== null);
    const secs = rows.reduce((a, b) => a + b.seconds, 0);
    return { d, title: meta?.days[i]?.title || '', started: users.size, done, rate: users.size ? Math.round((done / users.size) * 100) : 0, avgTime: users.size ? Math.round(secs / users.size) : 0, quiz: quiz.length ? Math.round((quiz.reduce((a, b) => a + (b.quizScore || 0), 0) / (quiz.length * 5)) * 100) : null };
  });
  const startedAny = new Set(lessonRows.map((r) => r.userId)).size;
  const doneCount = (n: number) => { const m = new Map<string, number>(); lessonRows.filter((r) => r.completedAt && !r.lesson.endsWith('/class')).forEach((r) => m.set(r.userId, (m.get(r.userId) || 0) + 1)); return [...m.values()].filter((v) => v >= n).length; };
  const stuck = per.filter((p) => p.started >= 3).sort((a, b) => a.rate - b.rate).slice(0, 3);

  const days = Array.from({ length: range }, (_, i) => new Date(Date.now() + 5.5 * 3600e3 - (range - 1 - i) * DAY).toISOString().slice(0, 10));
  const dau = days.map((k) => ({ label: k.slice(5), value: new Set(daily.filter((x) => x.date.toISOString().slice(0, 10) === k).map((x) => x.userId)).size }));
  const mins = days.map((k) => ({ label: k.slice(5), value: Math.round(daily.filter((x) => x.date.toISOString().slice(0, 10) === k).reduce((a, b) => a + b.seconds, 0) / 60) }));
  const hours = Array.from({ length: 24 }, (_, h) => ({ label: `${h}:00`, value: hourly.filter((e) => new Date(e.createdAt.getTime() + 5.5 * 3600e3).getUTCHours() === h).length }));
  const maxStarted = Math.max(1, ...per.map((p) => p.started));

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="a-kicker">Analytics</p><h1 className="mt-1 text-3xl font-extrabold tracking-tight">📈 {course.title}</h1></div>
        <form className="flex gap-2">
          <select name="course" defaultValue={course.slug} className="a-input !w-auto !py-1.5">{courses.map((c) => <option key={c.id} value={c.slug}>{c.title}</option>)}</select>
          <select name="range" defaultValue={String(range)} className="a-input !w-auto !py-1.5"><option value="7">7 din</option><option value="30">30 din</option><option value="90">90 din</option></select>
          <button className="a-btn a-btn-ghost a-btn-sm">Apply</button>
        </form>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <section className="a-card p-6">
          <h2 className="font-bold">🔻 Student funnel</h2>
          <div className="mt-5"><Funnel steps={[
            { label: 'Registered', value: registered }, { label: 'Approved', value: approved }, { label: 'Course access', value: enrolled },
            { label: 'Padhna shuru kiya', value: startedAny }, { label: '5+ din complete', value: doneCount(5) }, { label: '15+ din complete', value: doneCount(15) }, { label: `Poora course (${total})`, value: doneCount(total) },
          ]} /></div>
        </section>
        <section className="a-card p-6">
          <h2 className="font-bold">🔥 Roz active students</h2>
          <div className="mt-4"><BarChart data={dau} color="#10b981" /></div>
          <h2 className="mt-6 font-bold">⏱ Roz padhai (minutes)</h2>
          <div className="mt-4"><BarChart data={mins} fmt={(v) => `${v} min`} /></div>
        </section>
      </div>

      {!!stuck.length && (
        <section className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-400/20 dark:bg-amber-400/10">
          <h2 className="font-bold">⚠️ Yahan students atak rahe hain</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">{stuck.map((p) => <a key={p.d} href={`/day/${p.d}`} className="rounded-xl bg-white/70 p-4 text-sm dark:bg-black/20"><b>Day {p.d}</b> · {p.rate}% complete<small className="mt-1 block truncate text-muted">{p.title}</small></a>)}</div>
          <p className="mt-3 text-xs text-muted">Tip: in din ko class mein dobara revise karao ya Class Mode mein extra example dikhao.</p>
        </section>
      )}

      <section className="a-card mt-6 overflow-x-auto p-6">
        <h2 className="font-bold">📚 Din-wise performance</h2>
        <table className="a-table mt-3 min-w-[760px]">
          <thead><tr><th>Day</th><th>Started</th><th>Completed</th><th>Completion</th><th>Avg time</th><th>Quiz avg</th></tr></thead>
          <tbody>{per.map((p) => (
            <tr key={p.d}>
              <td><a href={`/day/${p.d}`} className="font-semibold">D{String(p.d).padStart(2, '0')}</a> <small className="text-muted">{p.title.slice(0, 48)}</small></td>
              <td><div className="flex items-center gap-2"><div className="h-1.5 w-20 rounded-full bg-slate-100 dark:bg-white/5"><div className="h-1.5 rounded-full bg-brand-500" style={{ width: `${(p.started / maxStarted) * 100}%` }} /></div>{p.started}</div></td>
              <td>{p.done}</td>
              <td><span className={`a-chip ${p.rate >= 70 ? 'bg-emerald-100 text-emerald-700' : p.rate >= 40 ? 'bg-amber-100 text-amber-700' : p.started ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-500'}`}>{p.started ? `${p.rate}%` : '—'}</span></td>
              <td>{p.avgTime ? fmtDuration(p.avgTime) : '—'}</td>
              <td>{p.quiz === null ? '—' : `${p.quiz}%`}</td>
            </tr>
          ))}</tbody>
        </table>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="a-card p-6"><h2 className="font-bold">🕐 Kis waqt padhte hain (IST)</h2><div className="mt-4"><BarChart data={hours} color="#8b5cf6" /></div></section>
        <section className="a-card p-6">
          <h2 className="font-bold">🏆 Top students (XP)</h2>
          <ol className="mt-3 grid gap-2 text-sm">{topXp.map((p, i) => <li key={p.id} className="flex justify-between"><a href={`/admin/students/${p.user.id}`}>{i + 1}. {p.user.name}</a><b>{p.xp}</b></li>)}{!topXp.length && <li className="text-muted">—</li>}</ol>
        </section>
        <section className="a-card p-6">
          <h2 className="font-bold">⬇️ Top downloads</h2>
          <ul className="mt-3 grid gap-2 text-xs">{downloads.map((d) => <li key={d.path} className="flex justify-between gap-2"><span className="truncate font-mono">{d.path}</span><b>{d._count}</b></li>)}{!downloads.length && <li className="text-muted">—</li>}</ul>
        </section>
      </div>
    </>
  );
}
