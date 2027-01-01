import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { courseMeta } from '@/lib/content';
import { courseAnalytics, delta, SEGMENTS } from '@/lib/analytics';
import { AreaChart, Donut, Kpi } from '@/components/charts';
import { fmtDuration, timeAgo } from '@/lib/stats';
import { approveUser } from './actions';
import { EVENT_LABEL } from './ui';

export const metadata: Metadata = { title: 'Admin' };

const wa = (p: string | null) => (p || '').replace(/\D/g, '').replace(/^(\d{10})$/, '91$1');

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ installed?: string }> }) {
  const { installed } = await searchParams;
  const [course, admin] = await Promise.all([
    db.course.findFirst({ where: { isDefault: true } }).then((c) => c || db.course.findFirst({ orderBy: { sortOrder: 'asc' } })),
    db.user.findFirst({ where: { role: 'ADMIN' }, orderBy: { createdAt: 'asc' }, select: { name: true } }),
  ]);
  const [students, pendingList, pendingCount, events, leads, courseCount] = await Promise.all([
    db.user.count({ where: { role: 'STUDENT' } }),
    db.user.findMany({ where: { status: 'PENDING' }, orderBy: { createdAt: 'desc' }, take: 6 }),
    db.user.count({ where: { status: 'PENDING' } }),
    db.activityEvent.findMany({ orderBy: { createdAt: 'desc' }, take: 8, include: { user: { select: { name: true, id: true } } } }),
    db.lead.findMany({ where: { handled: false }, orderBy: { createdAt: 'desc' }, take: 4 }),
    db.course.count(),
  ]);
  const meta = course ? courseMeta(course.slug) : null;
  const totalDays = meta?.totalDays || 25;
  const a = course ? await courseAnalytics({ courseId: course.id, totalDays, titles: (meta?.days || []).map((d) => d.title), range: 7 }) : null;
  const hour = new Date(Date.now() + 5.5 * 3600e3).getUTCHours();
  const hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const atRisk = a ? a.rows.filter((r) => r.segment === 'risk' || r.segment === 'churn').sort((x, y) => (x.daysIdle ?? 999) - (y.daysIdle ?? 999)).slice(0, 5) : [];
  const champs = a ? [...a.rows].sort((x, y) => y.rangeSec - x.rangeSec).filter((r) => r.rangeSec > 0).slice(0, 5) : [];

  return (
    <>
      {installed && <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">🎉 Install complete! Aap admin ho. Ab students register karenge to yahan &quot;Approvals&quot; mein dikhenge.</div>}

      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-900 via-brand-700 to-fuchsia-600 p-6 text-white shadow-glow sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 size-72 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-24 right-40 size-64 rounded-full bg-leaf-400/20 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-sm font-semibold text-white/70">{hello}, {admin?.name?.split(' ')[0] || 'Admin'} 👋</p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">Aaj ka haal</h1>
            <p className="mt-2 max-w-xl text-sm text-white/80">
              {a ? <>Aaj <b>{a.kpi.today}</b> students ne padhai ki, is hafte <b>{a.kpi.active.cur}</b> active rahe aur <b>{fmtDuration(a.kpi.seconds.cur)}</b> padhai hui.</> : 'Pehla course banate hi yahan data dikhega.'}
              {pendingCount > 0 && <> <b>{pendingCount}</b> students approval ka wait kar rahe hain.</>}
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            {[[students, 'Students'], [a?.kpi.liveNow ?? 0, 'Online'], [courseCount, 'Courses']].map(([v, l]) => <div key={String(l)} className="rounded-2xl bg-white/10 px-5 py-3 backdrop-blur"><b className="block text-2xl font-extrabold">{v}</b><small className="text-[11px] text-white/70">{l}</small></div>)}
          </div>
        </div>
      </section>

      {a && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi icon="🔥" label="Active (7 din)" value={a.kpi.active.cur} sub={`${a.kpi.today} aaj`} delta={delta(a.kpi.active.cur, a.kpi.active.prev)} spark={a.charts.active.map((x) => x.value)} color="#10b981" />
          <Kpi icon="⏱" label="Padhai (7 din)" value={fmtDuration(a.kpi.seconds.cur)} sub={a.kpi.active.cur ? `~${fmtDuration(Math.round(a.kpi.seconds.cur / a.kpi.active.cur))} / student` : '—'} delta={delta(a.kpi.seconds.cur, a.kpi.seconds.prev)} spark={a.charts.minutes.map((x) => x.value)} color="#7c3aed" />
          <Kpi icon="✅" label="Din complete (7 din)" value={a.kpi.completions.cur} sub={`Quiz avg ${a.quizAvg === null ? '—' : `${a.quizAvg}%`}`} delta={delta(a.kpi.completions.cur, a.kpi.completions.prev)} spark={a.charts.completions.map((x) => x.value)} color="#0ea5e9" />
          <Kpi icon="🆕" label="Registrations (7 din)" value={a.kpi.signups.cur} sub={`${a.kpi.leads.cur} naye leads`} delta={delta(a.kpi.signups.cur, a.kpi.signups.prev)} spark={a.charts.signups.map((x) => x.value)} color="#f59e0b" />
        </div>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.35fr_1fr]">
        <section className="a-card p-6">
          <div className="flex items-center justify-between"><h2 className="font-bold">⏳ Approval ka intezaar <span className="a-chip ml-1 bg-amber-100 text-amber-700">{pendingCount}</span></h2><a href="/admin/students?status=PENDING" className="text-sm font-semibold text-brand-700 dark:text-brand-300">Sab dekho →</a></div>
          {pendingList.length ? (
            <ul className="mt-4 divide-y divide-slate-100 dark:divide-white/5">
              {pendingList.map((u) => (
                <li key={u.id} className="flex flex-wrap items-center gap-3 py-3">
                  <span className="grid size-10 place-items-center rounded-xl bg-amber-100 text-xs font-bold text-amber-700">{u.name.slice(0, 2).toUpperCase()}</span>
                  <a href={`/admin/students/${u.id}`} className="min-w-0 flex-1"><b className="block truncate text-sm">{u.name}</b><small className="block truncate text-xs text-muted">{u.phone || u.email}{u.city ? ` · ${u.city}` : ''} · {timeAgo(u.createdAt)}</small></a>
                  {wa(u.phone) && <a href={`https://wa.me/${wa(u.phone)}`} target="_blank" rel="noopener" className="a-btn a-btn-ghost a-btn-sm">💬</a>}
                  <form action={approveUser}><input type="hidden" name="id" value={u.id} /><button className="a-btn a-btn-leaf a-btn-sm">✓ Approve</button></form>
                </li>
              ))}
            </ul>
          ) : <div className="mt-4 grid place-items-center rounded-2xl bg-slate-50 p-8 text-center text-sm text-muted dark:bg-white/5"><span className="text-3xl">🎉</span>Koi pending nahi — sab clear!</div>}
        </section>

        <section className="a-card p-6">
          <div className="flex items-center justify-between"><h2 className="font-bold">⚡ Live activity</h2><a href="/admin/activity" className="text-sm font-semibold text-brand-700 dark:text-brand-300">Sab →</a></div>
          <ol className="relative mt-4 grid gap-3 border-l border-slate-200 pl-4 dark:border-white/10">
            {events.map((e) => (
              <li key={e.id} className="relative text-sm">
                <span className="absolute -left-[22px] top-1 grid size-3 place-items-center rounded-full bg-white ring-2 ring-brand-400 dark:bg-[#0c0a1d]" />
                <span className="mr-1">{EVENT_LABEL[e.type]?.[0] || '•'}</span>
                <a href={e.user ? `/admin/students/${e.user.id}` : '#'} className="font-semibold">{e.user?.name || 'Guest'}</a> <span className="text-muted">{EVENT_LABEL[e.type]?.[1] || e.type}</span> {e.path && <code className="rounded bg-slate-100 px-1 text-[11px] dark:bg-white/10">{e.path}</code>}
                <small className="block text-[11px] text-muted">{timeAgo(e.createdAt)}</small>
              </li>
            ))}
            {!events.length && <li className="text-sm text-muted">Abhi koi activity nahi.</li>}
          </ol>
        </section>
      </div>

      {a && (
        <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
          <section className="a-card p-6">
            <div className="mb-4 flex items-center justify-between"><div><h2 className="font-bold">📈 Is hafte vs pichhla hafta</h2><p className="text-xs text-muted">Roz active students · dotted = pichhla hafta</p></div><a href="/admin/analytics" className="a-btn a-btn-ghost a-btn-sm">Poori analytics →</a></div>
            <AreaChart id="home" data={a.charts.active} compare={a.charts.activePrev} color="#7c3aed" />
          </section>
          <section className="a-card p-6">
            <h2 className="font-bold">🧭 Student health</h2>
            <div className="mt-4 flex items-center gap-5">
              <Donut size={130} parts={a.segCount.map((s) => ({ label: s.label, value: s.value, color: s.color }))} sub="enrolled" />
              <ul className="grid flex-1 gap-1.5 text-sm">{a.segCount.map((s) => <li key={s.key}><a href={`/admin/analytics?tab=students&seg=${s.key}`} className="flex items-center gap-2 hover:underline"><span className="size-2.5 rounded-full" style={{ background: s.color }} /><span className="flex-1">{s.label}</span><b>{s.value}</b></a></li>)}</ul>
            </div>
          </section>
        </div>
      )}

      {a && (
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <section className="a-card p-6">
            <h2 className="font-bold">⚠️ Follow-up karo</h2><p className="text-xs text-muted">7+ din se nahi aaye</p>
            <ul className="mt-3 grid gap-2">{atRisk.map((r) => (
              <li key={r.id} className="flex items-center gap-2 text-sm"><a href={`/admin/students/${r.id}`} className="min-w-0 flex-1 truncate font-semibold">{r.name}</a><small className="text-xs text-muted">{r.daysIdle ?? '—'}d · Day {r.furthest}</small>{wa(r.phone) && <a className="a-btn a-btn-ghost a-btn-sm" target="_blank" rel="noopener" href={`https://wa.me/${wa(r.phone)}?text=${encodeURIComponent(`Namaste ${r.name}! Kaafi din ho gaye — Day ${r.furthest || 1} se aage badhein? 💪`)}`}>💬</a>}</li>
            ))}{!atRisk.length && <li className="py-4 text-center text-sm text-muted">Sab students active hain 👏</li>}</ul>
          </section>
          <section className="a-card p-6">
            <h2 className="font-bold">🏆 Is hafte ke stars</h2><p className="text-xs text-muted">Sabse zyada padhai</p>
            <ol className="mt-3 grid gap-2">{champs.map((r, i) => (
              <li key={r.id} className="flex items-center gap-2 text-sm"><span className="w-5 text-center">{['🥇', '🥈', '🥉'][i] || i + 1}</span><a href={`/admin/students/${r.id}`} className="min-w-0 flex-1 truncate font-semibold">{r.name}</a><small className="text-xs text-muted">{fmtDuration(r.rangeSec)} · {r.daysDone} din</small></li>
            ))}{!champs.length && <li className="py-4 text-center text-sm text-muted">Is hafte abhi data nahi</li>}</ol>
          </section>
          <section className="a-card p-6">
            <div className="flex items-center justify-between"><h2 className="font-bold">📥 Naye leads</h2><a href="/admin/leads" className="text-sm font-semibold text-brand-700 dark:text-brand-300">Sab →</a></div>
            <ul className="mt-3 grid gap-2">{leads.map((l) => (
              <li key={l.id} className="flex items-center gap-2 text-sm"><span className="min-w-0 flex-1"><b className="block truncate">{l.name}</b><small className="text-xs text-muted">{l.phone} · {timeAgo(l.createdAt)}</small></span>{wa(l.phone) && <a className="a-btn a-btn-leaf a-btn-sm" target="_blank" rel="noopener" href={`https://wa.me/${wa(l.phone)}`}>💬</a>}</li>
            ))}{!leads.length && <li className="py-4 text-center text-sm text-muted">Koi naya lead nahi</li>}</ul>
          </section>
        </div>
      )}

      {a && a.segCount.find((s) => s.key === 'new')!.value > 0 && (
        <a href="/admin/analytics?tab=students&seg=new" className="mt-6 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm hover:border-brand-300 dark:border-white/10 dark:bg-white/[.04]">
          <span className="text-2xl">{SEGMENTS.new.icon}</span><span className="flex-1"><b>{a.segCount.find((s) => s.key === 'new')!.value} students</b> ne access milne ke baad abhi tak padhna shuru nahi kiya. Unhe ek WhatsApp bhejo.</span><span className="text-brand-600">→</span>
        </a>
      )}
    </>
  );
}
