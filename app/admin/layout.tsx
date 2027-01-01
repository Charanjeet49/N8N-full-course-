import { requireAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { SITE } from '@/lib/site';
import { ThemeToggle } from '@/components/ThemeToggle';
import { AdminNav } from './AdminNav';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const [pending, newLeads] = await Promise.all([
    db.user.count({ where: { status: 'PENDING' } }),
    db.lead.count({ where: { handled: false } }),
  ]);
  return (
    <div className="min-h-dvh bg-slate-50 dark:bg-[#09071a]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-slate-200 bg-white p-4 lg:flex dark:border-white/10 dark:bg-[#0c0a1d]">
        <a href="/admin" className="flex items-center gap-2 px-2 py-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={SITE.logo} alt="" className="h-8 w-auto dark:brightness-0 dark:invert" />
          <span className="a-chip bg-brand-100 text-brand-700 dark:bg-white/10 dark:text-brand-300">Admin</span>
        </a>
        <AdminNav pending={pending} leads={newLeads} />
        <div className="mt-auto grid gap-2 border-t border-slate-100 pt-4 dark:border-white/10">
          <div className="flex items-center gap-3 px-2">
            <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-brand-600 to-leaf-500 text-xs font-bold text-white">{admin.name.slice(0, 2).toUpperCase()}</span>
            <div className="min-w-0 flex-1"><b className="block truncate text-sm">{admin.name}</b><small className="block truncate text-xs text-muted">{admin.email}</small></div>
            <ThemeToggle />
          </div>
          <div className="flex gap-2"><a href="/" className="a-btn a-btn-ghost a-btn-sm flex-1">🌐 Site</a><form action="/logout" method="post" className="flex-1"><button className="a-btn a-btn-ghost a-btn-sm w-full">↩ Logout</button></form></div>
        </div>
      </aside>
      <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden dark:border-white/10 dark:bg-[#0c0a1d]/90">
        <a href="/admin" className="font-bold">🛡️ Admin</a>
        <div className="flex flex-1 gap-1 overflow-x-auto text-sm">
          {[['/admin/students', 'Students'], ['/admin/analytics', 'Analytics'], ['/admin/courses', 'Courses'], ['/admin/leads', 'Leads'], ['/admin/activity', 'Activity']].map(([h, t]) => <a key={h} href={h} className="shrink-0 rounded-lg px-2.5 py-1.5 hover:bg-slate-100 dark:hover:bg-white/10">{t}</a>)}
        </div>
        <ThemeToggle />
      </div>
      <main className="lg:pl-64"><div className="mx-auto max-w-7xl p-4 sm:p-8">{children}</div></main>
    </div>
  );
}
