import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { BarChart, Spark } from '@/components/charts';
import { fmtDuration, timeAgo } from '@/lib/stats';
import { approveUser } from './actions';
import { EVENT_LABEL } from './ui';

export const metadata: Metadata = { title: 'Admin' };

const DAY = 864e5;
const istDay = (d: Date) => new Date(d.getTime() + 5.5 * 3600e3).toISOString().slice(0, 10);

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ installed?: string }> }) {
  const { installed } = await searchParams;
  const since30 = new Date(Date.now() - 30 * DAY);
  const since7 = new Date(Date.now() - 7 * DAY);
  const [students, pending, active, blocked, pendingList, signups, daily, completions7, leads7, events, topLessons, activeToday] = await Promise.all([
    db.user.count({ where: { role: 'STUDENT' } }),
    db.user.count({ where: { status: 'PENDING' } }),
    db.user.count({ where: { status: 'ACTIVE', role: 'STUDENT' } }),
    db.user.count({ where: { status: 'BLOCKED' } }),
    db.user.findMany({ where: { status: 'PENDING' }, orderBy: { createdAt: 'desc' }, take: 8 }),
    db.user.findMany({ where: { createdAt: { gte: since30 } }, select: { createdAt: true } }),
    db.dailyActivity.findMany({ where: { date: { gte: since30 } }, select: { date: true, seconds: true, userId: true } }),
    db.lessonProgress.count({ where: { completedAt: { gte: since7 } } }),
    db.lead.count({ where: { createdAt: { gte: since7 } } }),
    db.activityEvent.findMany({ where: { type: { not: 'view' } }, orderBy: { createdAt: 'desc' }, take: 12, include: { user: { select: { name: true, id: true } } } }),
    db.lessonProgress.groupBy({ by: ['lesson'], where: { lastSeenAt: { gte: since7 } }, _count: { userId: true }, _sum: { seconds: true }, orderBy: { _count: { userId: 'desc' } }, take: 6 }),
    db.dailyActivity.count({ where: { date: new Date(istDay(new Date()) + 'T00:00:00Z') } }),
  ]);

  const days = Array.from({ length: 30 }, (_, i) => istDay(new Date(Date.now() - (29 - i) * DAY)));
  const signupSeries = days.map((d) => ({ label: d.slice(5), value: signups.filter((u) => istDay(u.createdAt) === d).length }));
  const activeSeries = days.map((d) => ({ label: d.slice(5), value: new Set(daily.filter((x) => x.date.toISOString().slice(0, 10) === d).map((x) => x.userId)).size }));
  const minutesSeries = days.map((d) => Math.round(daily.filter((x) => x.date.toISOString().slice(0, 10) === d).reduce((a, b) => a + b.seconds, 0) / 60));
  const wau = new Set(daily.filter((x) => x.date >= since7).map((x) => x.userId)).size;
  const week = daily.filter((x) => x.date >= since7).reduce((a, b) => a + b.seconds, 0);

  const kpis: [string, string | number, string, number[]?][] = [
    ['👥 Students', students, `${active} active · ${blocked} blocked`],
    ['⏳ Pending approval', pending, pending ? 'Approve karna baaki' : 'Sab clear ✓'],
    ['🔥 Active (7 din)', wau, `${activeToday} aaj`, activeSeries.map((x) => x.value)],
    ['⏱ Padhai (7 din)', fmtDuration(week), wau ? `~${fmtDuration(Math.round(week / wau))} / student` : '—', minutesSeries],
    ['✅ Lessons complete (7 din)', completions7, 'Days marked done'],
    ['📥 Naye leads (7 din)', leads7, 'Enroll form se'],
  ];

  return (
    <>
      {installed && <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">🎉 Install complete! Aap admin ho. Ab students register karenge to yahan &quot;Pending&quot; mein dikhenge.</div>}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="a-kicker">Overview</p><h1 className="mt-1 text-3xl font-extrabold tracking-tight">Aaj ka haal 📊</h1></div>
        <div className="flex gap-2"><a href="/admin/students/new" className="a-btn a-btn-primary">➕ Student add karo</a><a href="/admin/analytics" className="a-btn a-btn-ghost">📈 Analytics</a></div>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {kpis.map(([l, v, sub, spark]) => (
          <div key={l} className="a-card p-5">
            <small className="text-xs font-semibold text-muted">{l}</small>
            <div className="mt-2 flex items-end justify-between gap-4"><b className="text-3xl font-extrabold tracking-tight">{v}</b>{spark && <div className="w-28"><Spark values={spark} /></div>}</div>
            <small className="mt-1 block text-xs text-muted">{sub}</small>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <section className="a-card p-6">
          <div className="flex items-center justify-between"><h2 className="font-bold">⏳ Approval ka intezaar</h2><a href="/admin/students?status=PENDING" className="text-sm font-semibold text-brand-700 dark:text-brand-300">Sab dekho →</a></div>
          {pendingList.length ? (
            <ul className="mt-4 divide-y divide-slate-100 dark:divide-white/5">
              {pendingList.map((u) => (
                <li key={u.id} className="flex flex-wrap items-center gap-3 py-3">
                  <span className="grid size-9 place-items-center rounded-xl bg-amber-100 text-xs font-bold text-amber-700">{u.name.slice(0, 2).toUpperCase()}</span>
                  <a href={`/admin/students/${u.id}`} className="min-w-0 flex-1"><b className="block truncate text-sm">{u.name}</b><small className="block truncate text-xs text-muted">{u.email} · {u.phone} · {timeAgo(u.createdAt)}</small></a>
                  {u.phone && <a href={`https://wa.me/${u.phone.replace(/\D/g, '').replace(/^(\d{10})$/, '91$1')}`} target="_blank" rel="noopener" className="a-btn a-btn-ghost a-btn-sm">💬</a>}
                  <form action={approveUser}><input type="hidden" name="id" value={u.id} /><button className="a-btn a-btn-leaf a-btn-sm">✓ Approve</button></form>
                </li>
              ))}
            </ul>
          ) : <p className="mt-6 rounded-xl bg-slate-50 p-6 text-center text-sm text-muted dark:bg-white/5">Koi pending nahi 🎉</p>}
        </section>
        <section className="a-card p-6">
          <h2 className="font-bold">🕒 Latest activity</h2>
          <ul className="mt-4 grid gap-3">
            {events.map((e) => (
              <li key={e.id} className="flex items-start gap-3 text-sm">
                <span>{EVENT_LABEL[e.type]?.[0] || '•'}</span>
                <span className="min-w-0 flex-1"><a href={e.user ? `/admin/students/${e.user.id}` : '#'} className="font-semibold">{e.user?.name || 'Guest'}</a> <span className="text-muted">{EVENT_LABEL[e.type]?.[1] || e.type} {e.path}</span></span>
                <small className="shrink-0 text-xs text-muted">{timeAgo(e.createdAt)}</small>
              </li>
            ))}
            {!events.length && <li className="text-sm text-muted">Abhi koi activity nahi.</li>}
          </ul>
        </section>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="a-card p-6"><h2 className="font-bold">📝 Naye registrations (30 din)</h2><div className="mt-4"><BarChart data={signupSeries} /></div></section>
        <section className="a-card p-6"><h2 className="font-bold">🔥 Roz active students (30 din)</h2><div className="mt-4"><BarChart data={activeSeries} color="#10b981" /></div></section>
      </div>

      <section className="a-card mt-6 p-6">
        <h2 className="font-bold">📚 Is hafte sabse zyada dekhe gaye</h2>
        <table className="a-table mt-3"><thead><tr><th>Page</th><th>Students</th><th>Total time</th></tr></thead>
          <tbody>{topLessons.map((l) => <tr key={l.lesson}><td className="font-mono text-xs">{l.lesson}</td><td>{l._count.userId}</td><td>{fmtDuration(l._sum.seconds || 0)}</td></tr>)}
            {!topLessons.length && <tr><td colSpan={3} className="text-center text-muted">Data aate hi yahan dikhega</td></tr>}</tbody></table>
      </section>
    </>
  );
}

