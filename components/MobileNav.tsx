'use client';
import { useState } from 'react';

export function MobileNav({ links, authed }: { links: [string, string][]; authed: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="grid size-9 place-items-center rounded-xl border border-slate-200 md:hidden dark:border-white/10" aria-label="Menu">☰</button>
      {open && (
        <div className="fixed inset-0 z-[250] bg-slate-950/50 backdrop-blur-sm md:hidden" onClick={() => setOpen(false)}>
          <nav className="absolute right-0 top-0 flex h-full w-72 flex-col gap-1 bg-white p-4 shadow-2xl dark:bg-[#15122b]" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setOpen(false)} className="mb-2 self-end text-xl" aria-label="Close">✕</button>
            <button type="button" onClick={() => { setOpen(false); dispatchEvent(new Event('open-search')); }} className="rounded-xl bg-slate-100 px-3 py-2.5 text-left text-sm dark:bg-white/10">🔍 Search</button>
            {links.map(([h, t]) => <a key={h} href={h} className="rounded-xl px-3 py-2.5 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-white/5">{t}</a>)}
            <div className="mt-auto grid gap-2">
              {authed ? <a href="/dashboard" className="a-btn a-btn-primary">📊 Dashboard</a> : <><a href="/login" className="a-btn a-btn-ghost">Login</a><a href="/register" className="a-btn a-btn-primary">Join now</a></>}
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
