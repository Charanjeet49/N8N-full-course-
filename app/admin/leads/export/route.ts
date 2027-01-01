import { getUser } from '@/lib/auth';
import { db } from '@/lib/db';

const cell = (v: unknown) => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // CSV/Excel formula injection se bachav
  return `"${s.replace(/"/g, '""')}"`;
};

export async function GET() {
  const u = await getUser();
  if (!u || u.role !== 'ADMIN') return new Response('Forbidden', { status: 403 });
  const leads = await db.lead.findMany({ orderBy: { createdAt: 'desc' } });
  const rows = [['Date', 'Name', 'Phone', 'Email', 'Plan', 'Message', 'Source', 'Handled'], ...leads.map((l) => [l.createdAt.toISOString(), l.name, l.phone, l.email, l.plan, l.message, l.source, l.handled ? 'yes' : 'no'])];
  return new Response('\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\n'), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="leads-${new Date().toISOString().slice(0, 10)}.csv"` } });
}
