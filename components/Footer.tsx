import { SITE } from '@/lib/site';

export function Footer() {
  const col = (title: string, links: [string, string][]) => (
    <div>
      <h4 className="mb-3 text-xs font-bold uppercase tracking-widest text-muted dark:text-slate-400">{title}</h4>
      <ul className="grid gap-2 text-sm">{links.map(([h, t]) => <li key={h}><a href={h} className="text-slate-600 hover:text-brand-700 dark:text-slate-300 dark:hover:text-white">{t}</a></li>)}</ul>
    </div>
  );
  return (
    <footer className="app-footer border-t border-slate-200 bg-slate-50/60 dark:border-white/10 dark:bg-white/[.02]">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-5">
        <div className="md:col-span-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={SITE.logo} alt={SITE.brand} className="h-9 w-auto dark:brightness-0 dark:invert" />
          <p className="mt-4 max-w-sm text-sm text-muted dark:text-slate-400">Live, project-based AI automation courses in Hinglish. Theory kam, live building zyada.</p>
          <div className="mt-4 flex flex-wrap gap-2 text-sm">
            <a className="a-btn a-btn-ghost a-btn-sm" href={`tel:${SITE.phone.replace(/\s/g, '')}`}>📞 {SITE.phone}</a>
            <a className="a-btn a-btn-ghost a-btn-sm" href={`https://wa.me/${SITE.whatsapp}`} target="_blank" rel="noopener">💬 WhatsApp</a>
          </div>
        </div>
        {col('Learn', [['/courses', 'All courses'], ['/day/1', 'Day-wise lessons'], ['/day/1/class', '🎬 Class Mode'], ['/projects', 'Projects'], ['/templates', 'Templates']])}
        {col('Resources', [['/nodes', 'Nodes library'], ['/docs', 'Docs hub'], ['/setup', 'Day 0 setup'], ['/cheatsheets', 'Cheat sheets'], ['/library', 'Library'], ['/business', 'Business Track']])}
        {col('Account', [['/dashboard', 'Dashboard'], ['/login', 'Login'], ['/register', 'Register'], ['/leaderboard', 'Leaderboard'], ['/#faq', 'FAQ']])}
      </div>
      <p className="border-t border-slate-200 py-6 text-center text-xs text-muted dark:border-white/10">© {new Date().getFullYear()} {SITE.brand}. n8n is a trademark of n8n GmbH; this course is independent and not affiliated with n8n GmbH.</p>
    </footer>
  );
}
