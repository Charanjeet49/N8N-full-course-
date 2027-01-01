import type { Metadata } from 'next';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { getUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { courseMeta } from '@/lib/content';
import { canView, courseAccess } from '@/lib/courses';

export const metadata: Metadata = { title: 'Courses' };

const BADGE: Record<string, [string, string]> = {
  admin: ['Admin', 'bg-brand-100 text-brand-700'], enrolled: ['✓ Enrolled', 'bg-emerald-100 text-emerald-700'],
  pending: ['⏳ Pending', 'bg-amber-100 text-amber-700'], expired: ['Expired', 'bg-red-100 text-red-700'],
};

export default async function Courses() {
  const user = await getUser();
  const courses = await db.course.findMany({ where: { published: true }, orderBy: { sortOrder: 'asc' } });
  const rows = await Promise.all(courses.map(async (c) => ({ c, meta: courseMeta(c.slug), access: await courseAccess(user, c.id) })));
  return (
    <>
      <Header active="/courses" />
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <p className="a-kicker">Courses</p>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight">Seekhne ke liye sab kuch, ek jagah</h1>
        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {rows.map(({ c, meta, access }) => (
            <a key={c.id} href={`/courses/${c.slug}`} className="a-card group overflow-hidden transition hover:-translate-y-1 hover:shadow-glow">
              <div className="relative h-36 bg-gradient-to-br from-brand-700 to-brand-950 p-6 text-white">
                <div className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-leaf-500/30 blur-2xl" />
                <span className="text-4xl">⚡</span>
                {BADGE[access] && <span className={`a-chip absolute right-4 top-4 ${BADGE[access][1]}`}>{BADGE[access][0]}</span>}
              </div>
              <div className="p-6">
                <h2 className="text-lg font-bold group-hover:text-brand-700 dark:group-hover:text-brand-300">{c.title}</h2>
                <p className="mt-2 text-sm text-muted dark:text-slate-400">{c.tagline}</p>
                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-sm dark:border-white/10">
                  <span className="text-muted">{meta ? `${meta.totalDays} din · ${meta.projects.length} projects` : ''}</span>
                  <b className="text-brand-700 dark:text-brand-300">{canView(access) ? 'Kholo →' : c.price || 'Details →'}</b>
                </div>
              </div>
            </a>
          ))}
        </div>
      </main>
      <Footer />
    </>
  );
}
