import type { Metadata } from 'next';
import { db } from '@/lib/db';
import type { Prisma } from '@/lib/generated/prisma/client';
import { fmtDuration, timeAgo } from '@/lib/stats';
import { approveUser, removeAccess } from '../actions';
import { StatusPill } from '../ui';

export const metadata: Metadata = { title: 'Students' };
const PER = 30;

export default async function Students({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string; course?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q || '').trim().slice(0, 100);
  const status = ['PENDING', 'ACTIVE', 'BLOCKED'].includes(sp.status || '') ? (sp.status as 'PENDING' | 'ACTIVE' | 'BLOCKED') : undefined;
  const page = Math.max(1, Number(sp.page) || 1);
  const where: Prisma.UserWhereInput = {
    ...(status ? { status } : {}),
    ...(sp.course ? { enrollments: { some: { courseId: sp.course, status: 'ACTIVE' } } } : {}),
  };
  // Search JS mein (Hostinger MySQL par Prisma ka LIKE collation error deta hai)
  if (q) {
    const needle = q.toLowerCase();
    const all = await db.user.findMany({ where, select: { id: true, name: true, email: true, phone: true, city: true } });
    where.id = { in: all.filter((u) => [u.name, u.email, u.phone, u.city].some((v) => v && v.toLowerCase().includes(needle))).map((u) => u.id) };
  }
  const since7 = new Date(Date.now() - 7 * 864e5);
  const [rows, total, counts, courses] = await Promise.all([
    db.user.findMany({
      where, orderBy: [{ status: 'asc' }, { createdAt: 'desc' }], skip: (page - 1) * PER, take: PER,
      include: { enrollments: { where: { status: 'ACTIVE' }, include: { course: { select: { title: true, slug: true } } } }, daily: { where: { date: { gte: since7 } }, select: { seconds: true } }, lessons: { where: { completedAt: { not: null } }, select: { id: true } } },
    }),
    db.user.count({ where }),
    db.user.groupBy({ by: ['status'], _count: true }),
    db.course.findMany({ select: { id: true, title: true } }),
  ]);
  const cnt = (s?: string) => (s ? counts.find((c) => c.status === s)?._count || 0 : counts.reduce((a, b) => a + b._count, 0));
  const qs = (o: Record<string, string | undefined>) => '?' + new URLSearchParams(Object.entries({ q, status, course: sp.course, ...o }).filter(([, v]) => v) as [string, string][]).toString();
  const pages = Math.ceil(total / PER);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="a-kicker">Students</p><h1 className="mt-1 text-3xl font-extrabold tracking-tight">👥 Saare students</h1></div>
        <a href="/admin/students/new" className="a-btn a-btn-primary">➕ Student add karo</a>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-2">
        {[[undefined, 'Sab'], ['PENDING', '⏳ Pending'], ['ACTIVE', '● Active'], ['BLOCKED', '⛔ Blocked']].map(([s, t]) => (
          <a key={t} href={qs({ status: s, page: undefined })} className={`a-btn a-btn-sm ${status === s ? 'a-btn-primary' : 'a-btn-ghost'}`}>{t} <span className="opacity-70">{cnt(s)}</span></a>
        ))}
        <form className="ml-auto flex gap-2">
          {status && <input type="hidden" name="status" value={status} />}
          <select name="course" defaultValue={sp.course || ''} className="a-input !w-auto !py-1.5"><option value="">Saare courses</option>{courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select>
          <input name="q" defaultValue={q} placeholder="Naam, email, phone, city…" className="a-input !w-64 !py-1.5" />
          <button className="a-btn a-btn-ghost a-btn-sm">Search</button>
        </form>
      </div>
      <div className="a-card mt-5 overflow-x-auto">
        <table className="a-table min-w-[860px]">
          <thead><tr><th>Student</th><th>Status</th><th>Course access</th><th>Days done</th><th>Time (7d)</th><th>Last seen</th><th>Joined</th><th /></tr></thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id}>
                <td><a href={`/admin/students/${u.id}`} className="flex items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-leaf-500 text-xs font-bold text-white">{u.name.slice(0, 2).toUpperCase()}</span><span className="min-w-0"><b className="block truncate">{u.name}</b><small className="block truncate text-xs text-muted">{u.email}{u.phone ? ` · ${u.phone}` : ''}</small></span></a></td>
                <td><StatusPill status={u.status} role={u.role} /></td>
                <td className="text-xs">{u.role === 'ADMIN' ? <span className="text-muted">Sab</span> : u.status === 'ACTIVE' && u.enrollments.length ? <span className="a-chip bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">🔓 {u.enrollments.map((e) => e.course.title).join(', ')}</span> : <span className="a-chip bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-slate-400">🔒 Access nahi</span>}</td>
                <td>{u.lessons.length}</td>
                <td>{fmtDuration(u.daily.reduce((a, b) => a + b.seconds, 0))}</td>
                <td className="text-xs text-muted">{timeAgo(u.lastSeenAt)}</td>
                <td className="text-xs text-muted">{u.createdAt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</td>
                <td className="text-right"><div className="flex justify-end gap-1.5">
                  {u.role === 'ADMIN' ? null : u.status === 'ACTIVE' && u.enrollments.length
                    ? <form action={removeAccess}><input type="hidden" name="id" value={u.id} /><button className="a-btn a-btn-sm border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-400/20 dark:bg-red-500/10 dark:text-red-300" title="Saare course ka access turant band">✕ Access hatao</button></form>
                    : <form action={approveUser}><input type="hidden" name="id" value={u.id} /><button className="a-btn a-btn-leaf a-btn-sm" title="Approve + n8n course ka access">✓ Access do</button></form>}
                  <a href={`/admin/students/${u.id}`} className="a-btn a-btn-ghost a-btn-sm">Manage</a></div></td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={8} className="py-10 text-center text-muted">Koi student nahi mila</td></tr>}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm"><span className="text-muted">{total} students · page {page}/{pages}</span>
          <div className="flex gap-2">{page > 1 && <a className="a-btn a-btn-ghost a-btn-sm" href={qs({ page: String(page - 1) })}>← Prev</a>}{page < pages && <a className="a-btn a-btn-ghost a-btn-sm" href={qs({ page: String(page + 1) })}>Next →</a>}</div></div>
      )}
    </>
  );
}
