import { getUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { courseMeta } from '@/lib/content';
import { courseAnalytics, SEGMENTS } from '@/lib/analytics';

const cell = (v: unknown) => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // CSV/Excel formula injection se bachav
  return `"${s.replace(/"/g, '""')}"`;
};

export async function GET(req: Request) {
  const u = await getUser();
  if (!u || u.role !== 'ADMIN') return new Response('Forbidden', { status: 403 });
  const sp = new URL(req.url).searchParams;
  const courses = await db.course.findMany();
  const course = courses.find((c) => c.slug === sp.get('course')) || courses.find((c) => c.isDefault) || courses[0];
  if (!course) return new Response('No course', { status: 404 });
  const meta = courseMeta(course.slug);
  const totalDays = meta?.totalDays || 25;
  const range = [7, 14, 30, 90, 365].includes(Number(sp.get('range'))) ? Number(sp.get('range')) : 30;
  const a = await courseAnalytics({ courseId: course.id, totalDays, titles: (meta?.days || []).map((d) => d.title), range });
  const head = ['Name', 'Email', 'Phone', 'City', 'Health', 'Days done', 'Progress %', 'Furthest day', `Time last ${range}d (min)`, 'Total time (min)', `Active days (${range}d)`, 'Streak', 'Quiz avg %', 'XP', 'Last active', 'Joined'];
  const rows = a.rows.map((r) => [r.name, r.email, r.phone, r.city, SEGMENTS[r.segment].label, r.daysDone, r.pct, r.furthest, Math.round(r.rangeSec / 60), Math.round(r.totalSec / 60), r.activeDays, r.streak, r.quizAvg ?? '', r.xp, r.lastActive?.toISOString() ?? '', r.joined.toISOString()]);
  return new Response('\ufeff' + [head, ...rows].map((r) => r.map(cell).join(',')).join('\n'), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="students-${course.slug}-${new Date().toISOString().slice(0, 10)}.csv"` } });
}
