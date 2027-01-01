import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { contentCourses } from '@/lib/content';

export const metadata: Metadata = { title: 'Courses' };

export default async function AdminCourses() {
  const courses = await db.course.findMany({ orderBy: { sortOrder: 'asc' }, include: { _count: { select: { enrollments: { where: { status: 'ACTIVE' } } } } } });
  const content = new Set(contentCourses());
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="a-kicker">Courses</p><h1 className="mt-1 text-3xl font-extrabold tracking-tight">🎓 Courses</h1></div>
        <a href="/admin/courses/new" className="a-btn a-btn-primary">➕ Naya course</a>
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {courses.map((c) => (
          <a key={c.id} href={`/admin/courses/${c.id}`} className="a-card p-6 transition hover:shadow-glow">
            <div className="flex flex-wrap gap-2">
              {c.isDefault && <span className="a-chip bg-brand-100 text-brand-700">Default</span>}
              <span className={`a-chip ${c.published ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{c.published ? 'Published' : 'Hidden'}</span>
              <span className={`a-chip ${content.has(c.slug) ? 'bg-sky-100 text-sky-700' : 'bg-red-100 text-red-700'}`}>{content.has(c.slug) ? 'Content ready' : 'Content missing'}</span>
            </div>
            <h2 className="mt-3 text-lg font-bold">{c.title}</h2>
            <p className="mt-1 text-sm text-muted">/{c.slug} · {c._count.enrollments} students · {c.price || '—'}</p>
          </a>
        ))}
      </div>
      <div className="a-card mt-6 p-6 text-sm text-muted">
        <b className="text-ink dark:text-white">Naya course kaise jodein?</b> Course ka content <code>engine/</code> jaisa generator se <code>.content/&lt;slug&gt;/</code> mein banta hai aur files <code>storage/&lt;slug&gt;/</code> mein. Content ready hone ke baad yahan same slug se course banao — wo <code>/c/&lt;slug&gt;</code> par khulega aur har student ko alag se access de sakte ho.
      </div>
    </>
  );
}
