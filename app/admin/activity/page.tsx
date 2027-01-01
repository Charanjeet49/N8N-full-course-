import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { timeAgo } from '@/lib/stats';
import { EVENT_LABEL } from '../ui';
import { AutoRefresh } from '@/components/AutoRefresh';

export const metadata: Metadata = { title: 'Live activity' };
const TYPES = ['', 'register', 'login', 'lesson_complete', 'download', 'view', 'password_change'];

export default async function Activity({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const type = TYPES.includes((await searchParams).type || '') ? (await searchParams).type : '';
  const [online, events, audits] = await Promise.all([
    db.user.findMany({ where: { role: 'STUDENT', lastSeenAt: { gte: new Date(Date.now() - 10 * 60e3) } }, orderBy: { lastSeenAt: 'desc' }, take: 40, select: { id: true, name: true, lastSeenAt: true, activity: { where: { type: 'view' }, orderBy: { createdAt: 'desc' }, take: 1, select: { path: true } } } }),
    db.activityEvent.findMany({ where: type ? { type } : {}, orderBy: { createdAt: 'desc' }, take: 150, include: { user: { select: { name: true, id: true } } } }),
    db.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 30, include: { actor: { select: { name: true } }, target: { select: { name: true, id: true } } } }),
  ]);
  return (
    <>
      <AutoRefresh seconds={30} />
      <p className="a-kicker">Activity</p><h1 className="mt-1 text-3xl font-extrabold tracking-tight">⚡ Live activity</h1>
      <p className="mt-1 text-xs text-muted">Yeh page har 30 second mein apne aap update hota hai.</p>
      <section className="a-card mt-6 p-6">
        <h2 className="flex items-center gap-2 font-bold"><span className="relative flex size-2.5"><span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" /></span>Abhi online ({online.length})</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {online.map((u) => <a key={u.id} href={`/admin/students/${u.id}`} className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-3 text-sm hover:border-brand-300 dark:border-white/10 dark:bg-white/5"><span className="grid size-7 place-items-center rounded-full bg-gradient-to-br from-brand-600 to-leaf-500 text-[10px] font-bold text-white">{u.name.slice(0, 2).toUpperCase()}</span><b>{u.name}</b><small className="text-xs text-muted">{u.activity[0]?.path || ''} · {timeAgo(u.lastSeenAt)}</small></a>)}
          {!online.length && <p className="text-sm text-muted">Pichhle 10 minute mein koi student online nahi tha.</p>}
        </div>
      </section>
      <div className="mt-6 flex flex-wrap gap-2">{TYPES.map((t) => <a key={t} href={t ? `?type=${t}` : '?'} className={`a-btn a-btn-sm ${type === t ? 'a-btn-primary' : 'a-btn-ghost'}`}>{t ? `${EVENT_LABEL[t]?.[0] || ''} ${t}` : 'Sab'}</a>)}</div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="a-card overflow-x-auto"><table className="a-table"><thead><tr><th>Student</th><th>Event</th><th>Page</th><th>Kab</th></tr></thead>
          <tbody>{events.map((e) => <tr key={e.id}><td>{e.user ? <a href={`/admin/students/${e.user.id}`} className="font-semibold">{e.user.name}</a> : '—'}</td><td>{EVENT_LABEL[e.type]?.[0]} {e.type}</td><td className="font-mono text-xs">{e.path}</td><td className="text-xs text-muted">{timeAgo(e.createdAt)}</td></tr>)}</tbody></table></div>
        <div className="a-card p-6"><h2 className="font-bold">🛡️ Admin actions</h2>
          <ul className="mt-3 grid gap-2 text-xs">{audits.map((a) => <li key={a.id} className="flex justify-between gap-2"><span><b>{a.actor?.name}</b> · {a.action} {a.target && <a href={`/admin/students/${a.target.id}`} className="underline">{a.target.name}</a>}</span><span className="text-muted">{timeAgo(a.createdAt)}</span></li>)}</ul></div>
      </div>
    </>
  );
}
