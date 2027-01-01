import { getUser } from '@/lib/auth';
import { SITE } from '@/lib/site';
import { ThemeToggle } from './ThemeToggle';
import { CommandPalette, SearchButton } from './CommandPalette';
import { UserMenu } from './UserMenu';
import { MobileNav } from './MobileNav';

const LINKS: [string, string][] = [
  ['/courses', 'Courses'],
  ['/day/1', 'Lessons'],
  ['/projects', 'Projects'],
  ['/templates', 'Templates'],
  ['/nodes', 'Nodes'],
  ['/business', 'Business'],
];

export async function Header({ active }: { active?: string }) {
  const user = await getUser().catch(() => null);
  return (
    <>
      <header className="app-header sticky top-0 z-[120] h-16 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl dark:border-white/10 dark:bg-[#0c0a1d]/80">
        <div className="mx-auto flex h-full max-w-7xl items-center gap-4 px-4 sm:px-6">
          <a href="/" className="flex shrink-0 items-center gap-2" aria-label={SITE.brand}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={SITE.logo} alt={SITE.brand} className="h-8 w-auto dark:brightness-0 dark:invert" />
          </a>
          <nav className="hidden items-center gap-0.5 md:flex">
            {LINKS.map(([h, t]) => (
              <a key={h} href={h} className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${active === h ? 'bg-brand-50 text-brand-800 dark:bg-white/10 dark:text-white' : 'text-muted hover:bg-slate-100 hover:text-ink dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white'}`}>{t}</a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <SearchButton />
            <ThemeToggle />
            {user ? (
              <UserMenu name={user.name} email={user.email} admin={user.role === 'ADMIN'} />
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <a href="/login" className="a-btn a-btn-ghost a-btn-sm">Login</a>
                <a href="/register" className="a-btn a-btn-primary a-btn-sm">Join now</a>
              </div>
            )}
            <MobileNav links={LINKS} authed={!!user} />
          </div>
        </div>
      </header>
      <CommandPalette />
    </>
  );
}
