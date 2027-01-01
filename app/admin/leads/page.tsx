import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { timeAgo } from '@/lib/stats';
import { toggleLead } from '../actions';

export const metadata: Metadata = { title: 'Leads' };

export default async function Leads({ searchParams }: { searchParams: Promise<{ all?: string }> }) {
  const all = !!(await searchParams).all;
  const leads = await db.lead.findMany({ where: all ? {} : { handled: false }, orderBy: { createdAt: 'desc' }, take: 300 });
  const emails = new Set((await db.user.findMany({ where: { email: { in: leads.map((l) => l.email || '').filter(Boolean) } }, select: { email: true } })).map((u) => u.email));
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="a-kicker">Leads</p><h1 className="mt-1 text-3xl font-extrabold tracking-tight">📥 Enroll form leads</h1></div>
        <div className="flex gap-2"><a href={all ? '/admin/leads' : '/admin/leads?all=1'} className="a-btn a-btn-ghost">{all ? 'Sirf naye' : 'Sab dikhao'}</a><a href="/admin/leads/export" className="a-btn a-btn-primary">⬇ CSV</a></div>
      </div>
      <div className="a-card mt-6 overflow-x-auto">
        <table className="a-table min-w-[800px]">
          <thead><tr><th>Naam</th><th>Contact</th><th>Plan</th><th>Message</th><th>Kab</th><th /></tr></thead>
          <tbody>{leads.map((l) => {
            const wa = (l.phone || '').replace(/\D/g, '').replace(/^(\d{10})$/, '91$1');
            return (
              <tr key={l.id} className={l.handled ? 'opacity-50' : ''}>
                <td><b>{l.name}</b>{l.email && emails.has(l.email) && <span className="a-chip ml-2 bg-sky-100 text-sky-700">Registered</span>}</td>
                <td className="text-xs">{l.phone}<br /><span className="text-muted">{l.email}</span></td>
                <td className="text-xs">{l.plan}</td>
                <td className="max-w-xs whitespace-pre-line text-xs text-muted">{l.message}</td>
                <td className="text-xs text-muted">{timeAgo(l.createdAt)}</td>
                <td className="whitespace-nowrap text-right">{wa && <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener" className="a-btn a-btn-ghost a-btn-sm mr-1">💬</a>}<form action={toggleLead} className="inline"><input type="hidden" name="id" value={l.id} /><button className="a-btn a-btn-ghost a-btn-sm">{l.handled ? '↺' : '✓ Done'}</button></form></td>
              </tr>
            );
          })}{!leads.length && <tr><td colSpan={6} className="py-10 text-center text-muted">Koi naya lead nahi</td></tr>}</tbody>
        </table>
      </div>
    </>
  );
}
