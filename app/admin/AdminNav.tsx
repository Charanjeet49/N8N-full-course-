'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function AdminNav({ pending, leads }: { pending: number; leads: number }) {
  const path = usePathname();
  const items: [string, string, string, number?][] = [
    ['/admin', '📊', 'Overview'],
    ['/admin/students?status=PENDING', '⏳', 'Approvals', pending],
    ['/admin/students', '👥', 'Students'],
    ['/admin/students/new', '➕', 'Add student'],
    ['/admin/analytics', '📈', 'Analytics'],
    ['/admin/activity', '🕒', 'Activity log'],
    ['/admin/courses', '🎓', 'Courses'],
    ['/admin/leads', '📥', 'Leads', leads],
    ['/admin/leaderboard', '🏆', 'Leaderboard'],
  ];
  return (
    <nav className="mt-6 grid gap-0.5">
      {items.map(([h, i, t, n]) => {
        const base = h.split('?')[0];
        const on = base === '/admin' ? path === '/admin' : path === base && !h.includes('?');
        return (
          <Link key={h} href={h} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${on ? 'bg-brand-50 text-brand-800 dark:bg-white/10 dark:text-white' : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-white/5'}`}>
            <span>{i}</span><span className="flex-1">{t}</span>
            {!!n && <span className="a-chip bg-amber-100 text-amber-700">{n}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
