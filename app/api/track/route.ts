import { z } from 'zod';
import { db } from '@/lib/db';
import { apiUser, istToday } from '@/lib/apiauth';
import { getCourse, defaultCourseSlug, courseAccess, canView, matches } from '@/lib/courses';
import { json } from '@/lib/http';
import { parseUA } from '@/lib/analytics';

const Body = z.object({
  course: z.string().regex(/^[a-z0-9-]{1,60}$/),
  path: z.string().max(255).regex(/^\/[A-Za-z0-9/_.-]*$/),
  type: z.enum(['view', 'beat']),
  sec: z.number().int().min(0).max(600),
});

export async function POST(req: Request) {
  const user = await apiUser(req);
  if (!user) return json({ ok: false }, 401);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ ok: false }, 400);
  const { course, type } = parsed.data;
  const c = await getCourse(course);
  if (!c) return json({ ok: false }, 404);
  const base = course === (await defaultCourseSlug()) ? '' : `/c/${course}`;
  const lesson = (parsed.data.path.startsWith(base) ? parsed.data.path.slice(base.length) : parsed.data.path) || '/';
  // Access hat gaya ho to tracking bhi band
  if (!matches(c.freePaths, lesson.replace(/\/class$/, '')) && !canView(await courseAccess(user, c.id))) return json({ ok: false, error: 'locked' }, 403);
  const sec = Math.min(parsed.data.sec, 60);
  const isView = type === 'view' ? 1 : 0;
  const date = istToday();
  const now = new Date();

  await db.$transaction([
    db.dailyActivity.upsert({
      where: { userId_date: { userId: user.id, date } },
      create: { userId: user.id, date, seconds: sec, pageViews: isView },
      update: { seconds: { increment: sec }, pageViews: { increment: isView } },
    }),
    db.lessonProgress.upsert({
      where: { userId_courseId_lesson: { userId: user.id, courseId: c.id, lesson } },
      create: { userId: user.id, courseId: c.id, lesson, views: isView, seconds: sec },
      update: { views: { increment: isView }, seconds: { increment: sec }, lastSeenAt: now },
    }),
    ...(isView ? [db.activityEvent.create({ data: { type: 'view', userId: user.id, courseId: c.id, path: lesson, meta: parseUA(req.headers.get('user-agent') || '') } })] : []),
  ]);
  return json({ ok: true });
}
