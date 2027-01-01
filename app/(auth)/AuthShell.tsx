import { SITE } from '@/lib/site';
import { ThemeToggle } from '@/components/ThemeToggle';

export function AuthShell({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-brand-950 p-12 text-white lg:flex lg:flex-col">
        <div className="pointer-events-none absolute -left-32 -top-32 size-[480px] rounded-full bg-brand-600/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 right-0 size-[420px] rounded-full bg-leaf-500/25 blur-3xl" />
        <a href="/" className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={SITE.logo} alt={SITE.brand} className="h-10 w-auto brightness-0 invert" />
        </a>
        <div className="relative mt-auto max-w-md">
          <p className="a-kicker !text-leaf-400">AI Automation Academy</p>
          <h2 className="mt-3 text-4xl font-extrabold leading-tight">Seekho, banao, <span className="a-grad animate-shine">bech kar dikhao.</span></h2>
          <ul className="mt-8 grid gap-3 text-sm text-white/80">
            {['25 din ka live n8n course + Class Mode', '15 real client projects + 50 ready templates', 'Progress, XP aur certificate — sab ek dashboard mein', 'Hinglish mein, zero se AI agents tak'].map((t) => (
              <li key={t} className="flex items-center gap-3"><span className="grid size-6 place-items-center rounded-full bg-leaf-500/20 text-leaf-400">✓</span>{t}</li>
            ))}
          </ul>
        </div>
        <div className="relative mt-10 grid grid-cols-3 gap-3">
          {[['25', 'Live days'], ['15', 'Projects'], ['50+', 'Templates']].map(([n, l]) => (
            <div key={l} className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur"><b className="block text-2xl">{n}</b><small className="text-white/60">{l}</small></div>
          ))}
        </div>
      </aside>
      <main className="relative flex items-center justify-center p-6 sm:p-10">
        <div className="absolute right-5 top-5 flex items-center gap-2"><a href="/" className="text-sm text-muted hover:text-ink">← Home</a><ThemeToggle /></div>
        <div className="w-full max-w-md animate-fade-up">
          <a href="/" className="mb-8 inline-block lg:hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={SITE.logo} alt={SITE.brand} className="h-9 w-auto dark:brightness-0 dark:invert" />
          </a>
          <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
          <p className="mt-2 text-sm text-muted dark:text-slate-400">{sub}</p>
          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  );
}
