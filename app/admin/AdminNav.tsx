'use client';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';

const I: Record<string, string> = {
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
  check: 'M9 12l2 2 4-4M12 3a9 9 0 100 18 9 9 0 000-18z',
  users: 'M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM22 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75',
  plus: 'M12 5v14M5 12h14',
  chart: 'M3 3v18h18M7 15l4-4 3 3 5-6',
  clock: 'M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18z',
  book: 'M4 19.5A2.5 2.5 0 016.5 17H20V3H6.5A2.5 2.5 0 004 5.5v14zM20 17v4H6.5',
  inbox: 'M22 12h-6l-2 3h-4l-2-3H2M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z',
  trophy: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0V4zM17 5h3v2a3 3 0 01-3 3M7 5H4v2a3 3 0 003 3',
};
export const Icon = ({ n, className = 'size-[18px]' }: { n: string; className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}><path d={I[n]} /></svg>
);

export function AdminNav({ pending, leads }: { pending: number; leads: number }) {
  const path = usePathname();
  const sp = useSearchParams();
  const groups: [string, [string, string, string, number?][]][] = [
    ['Dashboard', [['/admin', 'home', 'Overview'], ['/admin/analytics', 'chart', 'Analytics'], ['/admin/activity', 'clock', 'Live activity']]],
    ['Students', [['/admin/students?status=PENDING', 'check', 'Approvals', pending], ['/admin/students', 'users', 'All students'], ['/admin/students/new', 'plus', 'Add student']]],
    ['Business', [['/admin/courses', 'book', 'Courses'], ['/admin/leads', 'inbox', 'Leads', leads], ['/admin/leaderboard', 'trophy', 'Leaderboard']]],
  ];
  return (
    <nav className="mt-6 grid gap-5">
      {groups.map(([g, items]) => (
        <div key={g}>
          <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-[.16em] text-slate-400 dark:text-slate-500">{g}</p>
          <div className="grid gap-0.5">
            {items.map(([h, icon, t, n]) => {
              const [base, q] = h.split('?');
              const on = base === '/admin' ? path === '/admin' : q ? path === base && sp.toString() === q : path === base && !(base === '/admin/students' && sp.get('status') === 'PENDING');
              return (
                <Link key={h} href={h} className={`group flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition ${on ? 'bg-gradient-to-r from-brand-700 to-brand-600 text-white shadow-glow' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white'}`}>
                  <Icon n={icon} className={`size-[18px] ${on ? '' : 'text-slate-400 group-hover:text-brand-600 dark:text-slate-500'}`} />
                  <span className="flex-1">{t}</span>
                  {!!n && <span className={`min-w-5 rounded-full px-1.5 text-center text-[11px] font-bold ${on ? 'bg-white/25 text-white' : 'bg-amber-400 text-amber-950'}`}>{n}</span>}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}
