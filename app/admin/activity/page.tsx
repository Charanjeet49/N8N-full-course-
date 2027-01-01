import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { timeAgo } from '@/lib/stats';
import { EVENT_LABEL } from '../ui';

export const metadata: Metadata = { title: 'Activity' };
const TYPES = ['', 'register', 'login', 'lesson_complete', 'download', 'view', 'password_change'];

export default async function Activity({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const type = TYPES.includes((await searchParams).type || '') ? (await searchParams).type : '';
  const [events, audits] = await Promise.all([
    db.activityEvent.findMany({ where: type ? { type } : {}, orderBy: { createdAt: 'desc' }, take: 150, include: { user: { select: { name: true, id: true } } } }),
    db.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 30, include: { actor: { select: { name: true } }, target: { select: { name: true, id: true } } } }),
  ]);
  return (
    <>
      <p className="a-kicker">Activity</p><h1 className="mt-1 text-3xl font-extrabold tracking-tight">🕒 Activity log</h1>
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
