'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

type Hit = { t: string; s: string; u: string; k: string; i: string; q: string };

export function CommandPalette({ indexUrl = '/search.json' }: { indexUrl?: string }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState<Hit[] | null>(null);
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  const show = useCallback(async () => {
    setOpen(true); setQ(''); setSel(0);
    setTimeout(() => input.current?.focus(), 10);
    if (!idx) { try { setIdx(await (await fetch(indexUrl)).json()); } catch { setIdx([]); } }
  }, [idx, indexUrl]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); open ? setOpen(false) : show(); }
      else if (e.key === '/' && !(e.target as HTMLElement).matches('input, textarea, select') && !open) { e.preventDefault(); show(); }
      else if (e.key === 'Escape') setOpen(false);
    };
    const onOpen = () => show();
    addEventListener('keydown', onKey);
    addEventListener('open-search', onOpen);
    return () => { removeEventListener('keydown', onKey); removeEventListener('open-search', onOpen); };
  }, [open, show]);

  const hits = useMemo(() => {
    const list = idx || [];
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return list.filter((x) => x.k === 'Page' || x.k === 'Lesson').slice(0, 12);
    return list.map((x) => {
      let sc = 0;
      for (const w of words) { if (!x.q.includes(w)) return null; const t = x.t.toLowerCase(); sc += t.includes(w) ? 3 : 1; if (t.startsWith(w)) sc += 2; }
      return [sc, x] as const;
    }).filter((v): v is readonly [number, Hit] => !!v).sort((a, b) => b[0] - a[0]).slice(0, 30).map((a) => a[1]);
  }, [idx, q]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[300] flex items-start justify-center bg-slate-950/50 p-4 pt-[12vh] backdrop-blur-sm" onClick={(e) => e.target === e.currentTarget && setOpen(false)} role="dialog" aria-label="Search">
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-white/10 bg-white shadow-2xl animate-fade-up dark:bg-[#15122b]">
        <div className="flex items-center gap-3 border-b border-slate-100 px-4 dark:border-white/10">
          <span>🔍</span>
          <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setSel(0); }} placeholder="Din, node, project, error… (jaise: webhook, day 9)"
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(hits.length - 1, s + 1)); }
              else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
              else if (e.key === 'Enter' && hits[sel]) location.href = hits[sel].u;
            }}
            className="h-14 flex-1 bg-transparent text-[15px] outline-none" aria-label="Search" />
          <kbd className="rounded-md border border-slate-200 px-1.5 text-[10px] text-muted dark:border-white/10">Esc</kbd>
        </div>
        <div className="max-h-[55vh] overflow-y-auto p-2">
          {idx === null && <p className="p-6 text-center text-sm text-muted">Loading…</p>}
          {idx && !hits.length && <p className="p-6 text-center text-sm text-muted">Kuch nahi mila 🤔 — &quot;webhook&quot;, &quot;day 5&quot;, &quot;AI agent&quot; try karo</p>}
          {hits.map((h, i) => (
            <a key={h.u + i} href={h.u} onMouseEnter={() => setSel(i)}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${i === sel ? 'bg-brand-50 dark:bg-white/10' : ''}`}>
              <span className="text-lg">{h.i}</span>
              <span className="min-w-0 flex-1"><b className="block truncate text-sm">{h.t}</b><small className="block truncate text-xs text-muted dark:text-slate-400">{h.s}</small></span>
              <em className="a-chip bg-slate-100 not-italic text-slate-600 dark:bg-white/10 dark:text-slate-300">{h.k}</em>
            </a>
          ))}
        </div>
        <div className="border-t border-slate-100 px-4 py-2 text-[11px] text-muted dark:border-white/10">↑ ↓ chuno · Enter kholo · Ctrl+K ya / se kabhi bhi kholo</div>
      </div>
    </div>
  );
}

export function SearchButton() {
  return (
    <button type="button" onClick={() => dispatchEvent(new Event('open-search'))}
      className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-muted transition hover:border-brand-300 md:flex dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
      🔍 <span>Search</span><kbd className="rounded border border-slate-200 bg-white px-1 font-mono text-[10px] dark:border-white/10 dark:bg-white/10">Ctrl K</kbd>
    </button>
  );
}
