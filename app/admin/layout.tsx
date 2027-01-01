import { Suspense } from 'react';
import { requireAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { SITE } from '@/lib/site';
import { ThemeToggle } from '@/components/ThemeToggle';
import { AdminNav } from './AdminNav';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const [pending, newLeads, online] = await Promise.all([
    db.user.count({ where: { status: 'PENDING' } }),
    db.lead.count({ where: { handled: false } }),
    db.user.count({ where: { role: 'STUDENT', lastSeenAt: { gte: new Date(Date.now() - 10 * 60e3) } } }),
  ]);
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' });
  return (
    <div className="min-h-dvh bg-[#f6f5fb] dark:bg-[#08061a]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-slate-200/70 bg-white/95 p-4 backdrop-blur lg:flex dark:border-white/10 dark:bg-[#0c0a1d]/95">
        <a href="/admin" className="flex items-center gap-2 px-2 py-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={SITE.logo} alt="" className="h-8 w-auto dark:brightness-0 dark:invert" />
          <span className="a-chip bg-gradient-to-r from-brand-700 to-leaf-600 text-white">Admin</span>
        </a>
        <Suspense><AdminNav pending={pending} leads={newLeads} /></Suspense>
        <div className="mt-auto grid gap-3">
          <div className="rounded-2xl bg-gradient-to-br from-brand-800 to-brand-600 p-4 text-white">
            <p className="text-xs opacity-80">Abhi online</p>
            <p className="mt-1 flex items-center gap-2 text-2xl font-extrabold"><span className="relative flex size-2.5"><span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-300 opacity-75" /><span className="relative inline-flex size-2.5 rounded-full bg-emerald-400" /></span>{online} <small className="text-xs font-semibold opacity-80">students</small></p>
            <a href="/admin/activity" className="mt-2 inline-block text-xs font-semibold underline-offset-2 hover:underline">Live activity dekho →</a>
          </div>
          <div className="flex items-center gap-3 border-t border-slate-100 px-2 pt-3 dark:border-white/10">
            <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-brand-600 to-leaf-500 text-xs font-bold text-white">{admin.name.slice(0, 2).toUpperCase()}</span>
            <div className="min-w-0 flex-1"><b className="block truncate text-sm">{admin.name}</b><small className="block truncate text-xs text-muted">{admin.email}</small></div>
          </div>
          <div className="flex gap-2"><a href="/" className="a-btn a-btn-ghost a-btn-sm flex-1">🌐 Site</a><form action="/logout" method="post" className="flex-1"><button className="a-btn a-btn-ghost a-btn-sm w-full">↩ Logout</button></form></div>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl dark:border-white/10 dark:bg-[#0c0a1d]/80">
          <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-8">
            <a href="/admin" className="font-extrabold lg:hidden">🛡️</a>
            <form action="/admin/students" className="relative max-w-md flex-1">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></svg>
              <input name="q" placeholder="Student dhundo — naam, email, phone…" className="a-input !rounded-full !py-2 !pl-9" />
            </form>
            <span className="ml-auto hidden text-xs text-muted md:block">{today}</span>
            {pending > 0 && <a href="/admin/students?status=PENDING" className="a-btn a-btn-sm bg-amber-400 text-amber-950 hover:bg-amber-300">⏳ {pending} approve karo</a>}
            <a href="/admin/students/new" className="a-btn a-btn-primary a-btn-sm hidden sm:inline-flex">➕ Student</a>
            <ThemeToggle />
          </div>
          <nav className="flex gap-1 overflow-x-auto px-4 pb-2 text-sm lg:hidden">
            {[['/admin', 'Overview'], ['/admin/analytics', 'Analytics'], ['/admin/students', 'Students'], ['/admin/activity', 'Activity'], ['/admin/courses', 'Courses'], ['/admin/leads', 'Leads'], ['/admin/leaderboard', 'Leaderboard']].map(([h, t]) => <a key={h} href={h} className="shrink-0 rounded-lg px-2.5 py-1.5 font-semibold hover:bg-slate-100 dark:hover:bg-white/10">{t}</a>)}
          </nav>
        </header>
        <main className="mx-auto max-w-7xl p-4 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
