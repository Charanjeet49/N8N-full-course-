'use client';
import { useEffect, useState } from 'react';

export function ThemeToggle({ className = '' }: { className?: string }) {
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.classList.contains('dark')), []);
  const toggle = () => {
    const on = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', on);
    try { localStorage.setItem('n8n_theme', on ? 'dark' : 'light'); } catch {}
    setDark(on);
  };
  return (
    <button type="button" onClick={toggle} aria-label="Dark / light mode" title="Dark / light mode"
      className={`grid size-9 place-items-center rounded-xl border border-slate-200 bg-white text-base transition hover:bg-brand-50 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10 ${className}`}>
      {dark ? '☀️' : '🌙'}
    </button>
  );
}
