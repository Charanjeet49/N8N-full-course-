'use client';
import { useEffect, useRef, useState } from 'react';

export function UserMenu({ name, email, admin }: { name: string; email: string; admin: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    addEventListener('click', h); return () => removeEventListener('click', h);
  }, []);
  const initials = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 rounded-xl p-1 pr-2 transition hover:bg-slate-100 dark:hover:bg-white/10" aria-haspopup="menu" aria-expanded={open}>
        <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-brand-600 to-leaf-500 text-xs font-bold text-white">{initials}</span>
        <span className="hidden text-sm font-semibold lg:block">{name.split(' ')[0]}</span>
        <span className="text-xs text-muted">▾</span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl animate-fade-up dark:border-white/10 dark:bg-[#15122b]">
          <div className="px-3 py-2"><b className="block text-sm">{name}</b><small className="block truncate text-xs text-muted">{email}</small></div>
          <div className="my-1 h-px bg-slate-100 dark:bg-white/10" />
          <a href="/dashboard" className="block rounded-xl px-3 py-2 text-sm hover:bg-slate-50 dark:hover:bg-white/5">📊 Dashboard</a>
          <a href="/courses" className="block rounded-xl px-3 py-2 text-sm hover:bg-slate-50 dark:hover:bg-white/5">🎓 Mere courses</a>
          <a href="/account" className="block rounded-xl px-3 py-2 text-sm hover:bg-slate-50 dark:hover:bg-white/5">⚙️ Account</a>
          {admin && <a href="/admin" className="block rounded-xl px-3 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-white/5">🛡️ Admin panel</a>}
          <div className="my-1 h-px bg-slate-100 dark:bg-white/10" />
          <form action="/logout" method="post"><button className="w-full rounded-xl px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10">↩ Logout</button></form>
        </div>
      )}
    </div>
  );
}
