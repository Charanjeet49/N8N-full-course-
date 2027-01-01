import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { getUser } from '@/lib/auth';
import { courseMeta } from '@/lib/content';
import { canView, courseAccess, coursePath, getCourse, matches } from '@/lib/courses';
import { studentCourseStats } from '@/lib/stats';

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const c = await getCourse((await params).slug);
  return { title: c?.title || 'Course' };
}

export default async function CoursePage({ params }: P) {
  const { slug } = await params;
  const c = await getCourse(slug);
  const meta = courseMeta(slug);
  if (!c || !c.published || !meta) notFound();
  const user = await getUser();
  const access = await courseAccess(user, c.id);
  const open = canView(access);
  const st = user ? await studentCourseStats(user.id, c.id, meta.totalDays) : null;
  const base = await coursePath(slug);
  const link = (r: string) => (base === '/' ? r : base + r);

  return (
    <>
      <Header active="/courses" />
      <main>
        <section className="relative overflow-hidden bg-brand-950 text-white">
          <div className="pointer-events-none absolute -left-20 top-0 size-96 rounded-full bg-brand-600/40 blur-3xl" />
          <div className="pointer-events-none absolute bottom-0 right-0 size-80 rounded-full bg-leaf-500/20 blur-3xl" />
          <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <p className="a-kicker !text-leaf-400">Course</p>
              <h1 className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">{c.title}</h1>
              <p className="mt-4 max-w-xl text-white/75">{c.description || c.tagline}</p>
              <div className="mt-6 flex flex-wrap gap-2 text-sm">
                {[`📅 ${meta.totalDays} din`, `⏱ ${meta.hoursPerClass}h / class`, `🚀 ${meta.projects.length} projects`, `🎬 Class Mode`, `📄 Cheat sheets`].map((t) => <span key={t} className="a-chip border border-white/15 bg-white/10 py-1 text-white">{t}</span>)}
              </div>
              <div className="mt-8 flex flex-wrap gap-3">
                {open ? <a href={link(`/day/${st?.nextDay || 1}`)} className="a-btn a-btn-leaf h-12 px-7">▶ {st?.completedCount ? `Continue · Day ${st.nextDay}` : 'Day 1 se shuru karo'}</a>
                  : user ? <a href="/dashboard" className="a-btn a-btn-leaf h-12 px-7">⏳ Access pending — Dashboard</a>
                  : <><a href="/register" className="a-btn a-btn-leaf h-12 px-7">Free account banao</a><a href={link('/day/1')} className="a-btn h-12 border border-white/20 bg-white/5 px-7 text-white hover:bg-white/10">▶ Day 1 free dekho</a></>}
              </div>
            </div>
            {st && open && (
              <div className="self-end rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur">
                <small className="text-white/60">Aapka progress</small>
                <b className="mt-1 block text-4xl font-extrabold">{st.pct}%</b>
                <div className="mt-3 h-2.5 rounded-full bg-white/15"><div className="h-2.5 rounded-full bg-leaf-400" style={{ width: `${Math.max(st.pct, 2)}%` }} /></div>
                <p className="mt-3 text-sm text-white/70">{st.completedCount} / {meta.totalDays} din · {st.xp} XP</p>
              </div>
            )}
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
          <h2 className="text-2xl font-extrabold tracking-tight">Syllabus</h2>
          <div className="mt-8 grid gap-6">
            {meta.modules.map((m) => (
              <div key={m.id} className="a-card overflow-hidden">
                <div className="flex items-center gap-4 border-b border-slate-100 p-5 dark:border-white/10">
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl text-2xl" style={{ background: m.color + '22' }}>{m.icon}</span>
                  <div className="min-w-0"><small className="font-mono text-xs text-muted">Module {m.no}</small><h3 className="font-bold">{m.title}</h3></div>
                </div>
                <ul className="divide-y divide-slate-100 dark:divide-white/5">
                  {meta.days.filter((d) => m.days.includes(d.day)).map((d) => {
                    const free = matches(c.freePaths, `/day/${d.day}`);
                    const done = st?.completed.has(d.day);
                    return (
                      <li key={d.day} className="flex items-center pr-5 transition hover:bg-slate-50 dark:hover:bg-white/[.03]">
                        <a href={link(`/day/${d.day}`)} className="flex min-w-0 flex-1 items-center gap-4 px-5 py-4">
                          <span className={`grid size-9 shrink-0 place-items-center rounded-xl text-sm font-bold ${done ? 'bg-leaf-500 text-white' : 'bg-slate-100 text-muted dark:bg-white/10'}`}>{done ? '✓' : d.day}</span>
                          <span className="min-w-0 flex-1"><b className="block truncate text-sm">{d.title}</b><small className="block truncate text-xs text-muted dark:text-slate-400">{d.build ? `⚡ ${d.build}` : d.hook}</small></span>
                          {free && !open && <span className="a-chip bg-emerald-100 text-emerald-700">Free</span>}
                          {!free && !open && <span className="text-sm">🔒</span>}
                        </a>
                        {open && <a href={link(`/day/${d.day}/class`)} className="a-chip hidden bg-brand-50 text-brand-700 sm:inline-flex dark:bg-white/10 dark:text-brand-300">🎬 Class</a>}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
