import type { Metadata } from 'next';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Heatmap } from '@/components/Heatmap';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { courseMeta } from '@/lib/content';
import { canView, courseAccess, defaultCourseSlug, matches, coursePath } from '@/lib/courses';
import { fmtDuration, studentCourseStats, timeAgo } from '@/lib/stats';
import { SITE } from '@/lib/site';

export const metadata: Metadata = { title: 'Dashboard' };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const user = await requireUser('/dashboard');
  const { welcome } = await searchParams;
  const def = await defaultCourseSlug();
  const enrollments = await db.enrollment.findMany({ where: { userId: user.id, status: 'ACTIVE' }, include: { course: true }, orderBy: { createdAt: 'asc' } });
  const mainCourse = enrollments[0]?.course || (await db.course.findUnique({ where: { slug: def } }));
  if (!mainCourse) return null;
  const meta = courseMeta(mainCourse.slug);
  const access = await courseAccess(user, mainCourse.id);
  const unlocked = canView(access);
  const total = meta?.totalDays || 25;
  const st = await studentCourseStats(user.id, mainCourse.id, total);
  const base = await coursePath(mainCourse.slug);
  const link = (r: string) => (base === '/' ? r : base + r);
  const next = meta?.days.find((d) => d.day === st.nextDay);
  const first = user.name.split(' ')[0];
  const wa = `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(`Hi, maine ${SITE.brand} par account banaya hai (${user.email}). Please approve kar dijiye.`)}`;

  return (
    <>
      <Header />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        {/* Banner */}
        {user.status === 'PENDING' && user.role !== 'ADMIN' && (
          <div className="mb-6 flex flex-wrap items-center gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-400/20 dark:bg-amber-400/10">
            <span className="text-3xl">⏳</span>
            <div className="min-w-0 flex-1">
              <b className="block">{welcome ? 'Account ban gaya! ' : ''}Approval pending hai</b>
              <p className="text-sm text-amber-800/80 dark:text-amber-200/80">Admin jaldi approve karenge. Tab tak Day 1–2, Class Mode (Day 1–2), projects list aur nodes library free mein dekho.</p>
            </div>
            <a href={wa} target="_blank" rel="noopener" className="a-btn a-btn-leaf">💬 WhatsApp par batao</a>
          </div>
        )}

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-muted dark:text-slate-400">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' })}</p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight">Namaste, {first} 👋</h1>
          </div>
          <div className="flex gap-2">
            {st.streak > 0 && <span className="a-chip bg-amber-100 py-1.5 text-sm text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">🔥 {st.streak} din streak</span>}
            <span className="a-chip bg-brand-50 py-1.5 text-sm text-brand-700 dark:bg-white/10 dark:text-brand-300">⚡ {st.xp.toLocaleString('en-IN')} XP</span>
          </div>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          {/* Continue card */}
          <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 via-brand-800 to-brand-950 p-7 text-white shadow-glow">
            <div className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full bg-leaf-500/25 blur-3xl" />
            <p className="text-sm text-white/70">{mainCourse.title}</p>
            <h2 className="mt-1 text-sm font-semibold uppercase tracking-widest text-leaf-400">{st.completedCount ? 'Continue karo' : 'Shuru karo'} · Day {st.nextDay}</h2>
            <h3 className="mt-2 max-w-lg text-2xl font-extrabold leading-tight sm:text-3xl">{next?.title}</h3>
            {next?.build && <p className="mt-2 text-sm text-white/75">⚡ Aaj ka build: {next.build}</p>}
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={link(`/day/${st.nextDay}`)} className="a-btn bg-white text-brand-800 hover:bg-brand-50">▶ Lesson kholo</a>
              <a href={link(`/day/${st.nextDay}/class`)} className="a-btn border border-white/25 bg-white/10 text-white hover:bg-white/20">🎬 Class Mode</a>
            </div>
            <div className="mt-8">
              <div className="flex justify-between text-xs text-white/70"><span>{st.completedCount} / {total} din complete</span><span>{st.pct}%</span></div>
              <div className="mt-2 h-2.5 rounded-full bg-white/15"><div className="h-2.5 rounded-full bg-gradient-to-r from-leaf-400 to-emerald-300 transition-all" style={{ width: `${Math.max(st.pct, 2)}%` }} /></div>
            </div>
          </section>

          {/* Stats */}
          <section className="grid grid-cols-2 gap-4">
            {[
              ['⏱', fmtDuration(st.weekSeconds), 'Is hafte padhai'],
              ['📚', fmtDuration(st.totalSeconds), 'Total time'],
              ['🎯', st.quizAvg === null ? '—' : `${st.quizAvg}%`, 'Quiz average'],
              ['🏆', st.rank ? `#${st.rank}` : '—', 'Course rank'],
            ].map(([i, n, l]) => (
              <div key={l} className="a-card p-5">
                <span className="text-xl">{i}</span>
                <b className="mt-3 block text-2xl font-extrabold tracking-tight">{n}</b>
                <small className="text-muted dark:text-slate-400">{l}</small>
              </div>
            ))}
          </section>
        </div>

        {/* Day map */}
        <section className="a-card mt-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold">🗺️ Course map</h2>
            <div className="flex flex-wrap gap-3 text-xs text-muted">
              <span className="flex items-center gap-1.5"><i className="size-3 rounded bg-leaf-500" />Complete</span>
              <span className="flex items-center gap-1.5"><i className="size-3 rounded bg-brand-300" />Shuru kiya</span>
              <span className="flex items-center gap-1.5"><i className="size-3 rounded border border-slate-300 dark:border-white/20" />Baaki</span>
              {!unlocked && <span className="flex items-center gap-1.5">🔒 Locked</span>}
            </div>
          </div>
          <div className="mt-5 grid grid-cols-5 gap-2 sm:grid-cols-10 lg:grid-cols-[repeat(25,minmax(0,1fr))]">
            {Array.from({ length: total }, (_, i) => i + 1).map((d) => {
              const done = st.completed.has(d); const seen = st.visited.has(d);
              const locked = !unlocked && !matches(mainCourse.freePaths, `/day/${d}`);
              const title = meta?.days.find((x) => x.day === d)?.title || '';
              return (
                <a key={d} href={link(`/day/${d}`)} title={`Day ${d}: ${title}`}
                  className={`relative grid aspect-square place-items-center rounded-xl text-sm font-bold transition hover:-translate-y-0.5 ${done ? 'bg-leaf-500 text-white shadow-[0_6px_16px_-6px_rgb(16_185_129/.7)]' : seen ? 'bg-brand-200 text-brand-900 dark:bg-brand-800 dark:text-white' : 'border border-slate-200 text-muted hover:border-brand-300 dark:border-white/10'} ${d === st.nextDay ? 'ring-2 ring-brand-500 ring-offset-2 dark:ring-offset-[#0c0a1d]' : ''}`}>
                  {locked ? '🔒' : d}
                </a>
              );
            })}
          </div>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <section className="a-card p-6">
            <div className="flex items-center justify-between"><h2 className="text-lg font-bold">📈 Activity</h2><small className="text-muted">Pichhle 4 mahine</small></div>
            <div className="mt-5"><Heatmap data={st.heat} /></div>
            <p className="mt-4 text-sm text-muted dark:text-slate-400">Aakhri baar: <b className="text-ink dark:text-white">{st.last ? `${st.last.lesson} · ${timeAgo(st.last.lastSeenAt)}` : 'abhi tak kuch nahi — Day 1 se shuru karo!'}</b></p>
          </section>
          <section className="a-card p-6">
            <h2 className="text-lg font-bold">⚡ Quick links</h2>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {[
                [link('/projects'), '🚀', 'Projects'], [link('/templates'), '🧩', 'Templates'], [link('/nodes'), '🔌', 'Nodes'], [link('/setup'), '🧰', 'Day 0 setup'],
                [link('/arena'), '🏟️', 'Revision arena'], [link('/leaderboard'), '🏆', 'Leaderboard'], [link('/business'), '💼', 'Business track'], [link('/library'), '📚', 'Library'],
              ].map(([h, i, t]) => (
                <a key={h} href={h} className="flex items-center gap-2 rounded-xl border border-slate-100 p-3 text-sm font-semibold transition hover:border-brand-200 hover:bg-brand-50 dark:border-white/10 dark:hover:bg-white/5"><span>{i}</span>{t}</a>
              ))}
            </div>
          </section>
        </div>

        {enrollments.length > 1 && (
          <section className="mt-6">
            <h2 className="text-lg font-bold">🎓 Mere courses</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {enrollments.map((e) => <a key={e.id} href={`/courses/${e.course.slug}`} className="a-card p-5 hover:shadow-glow"><b>{e.course.title}</b><p className="mt-1 text-xs text-muted">{e.expiresAt ? `Access till ${e.expiresAt.toLocaleDateString('en-IN')}` : 'Lifetime access'}</p></a>)}
            </div>
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}
