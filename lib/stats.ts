import 'server-only';
import { db } from './db';

const DAY = 864e5;
const dateKey = (d: Date) => d.toISOString().slice(0, 10);

export async function studentCourseStats(userId: string, courseId: string, totalDays: number) {
  const [lessons, progress, daily] = await Promise.all([
    db.lessonProgress.findMany({ where: { userId, courseId } }),
    db.progress.findUnique({ where: { userId_courseId: { userId, courseId } }, select: { xp: true, updatedAt: true } }),
    db.dailyActivity.findMany({ where: { userId, date: { gte: new Date(Date.now() - 120 * DAY) } }, orderBy: { date: 'asc' } }),
  ]);
  const dayLessons = lessons.filter((l) => /^\/day\/\d+$/.test(l.lesson));
  const completed = new Set(dayLessons.filter((l) => l.completedAt).map((l) => +l.lesson.split('/')[2]));
  const visited = new Set(lessons.filter((l) => /^\/day\/\d+/.test(l.lesson)).map((l) => +l.lesson.split('/')[2]));
  const quiz = dayLessons.filter((l) => l.quizScore !== null).map((l) => l.quizScore!);
  const last = [...lessons].sort((a, b) => b.lastSeenAt.getTime() - a.lastSeenAt.getTime())[0] || null;
  let nextDay = 1;
  for (let d = 1; d <= totalDays; d++) if (!completed.has(d)) { nextDay = d; break; } else nextDay = Math.min(d + 1, totalDays);

  const week = daily.filter((d) => d.date.getTime() >= Date.now() - 7 * DAY).reduce((a, b) => a + b.seconds, 0);
  const totalSeconds = lessons.reduce((a, b) => a + b.seconds, 0);
  // streak: lagataar din (aaj ya kal tak)
  const days = new Set(daily.filter((d) => d.seconds > 0 || d.pageViews > 0).map((d) => dateKey(d.date)));
  let streak = 0;
  const ist = new Date(Date.now() + 5.5 * 3600e3);
  let cur = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate()));
  if (!days.has(dateKey(cur))) cur = new Date(cur.getTime() - DAY);
  while (days.has(dateKey(cur))) { streak++; cur = new Date(cur.getTime() - DAY); }

  const xp = progress?.xp || 0;
  const rank = xp > 0 ? (await db.progress.count({ where: { courseId, xp: { gt: xp } } })) + 1 : null;

  return {
    completed, visited, completedCount: completed.size, pct: Math.round((completed.size / totalDays) * 100),
    quizAvg: quiz.length ? Math.round((quiz.reduce((a, b) => a + b, 0) / (quiz.length * 5)) * 100) : null,
    weekSeconds: week, totalSeconds, streak, xp, rank, nextDay, last,
    heat: daily.map((d) => ({ date: dateKey(d.date), seconds: d.seconds })),
  };
}

export const fmtDuration = (s: number) => {
  if (s < 60) return `${s}s`;
  const t = Math.round(s / 60); const h = Math.floor(t / 60); const m = t % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
};

export const timeAgo = (d: Date | null | undefined) => {
  if (!d) return '—';
  const s = Math.round((Date.now() - d.getTime()) / 1000);
  if (s < 60) return 'abhi';
  if (s < 3600) return `${Math.round(s / 60)} min pehle`;
  if (s < 86400) return `${Math.round(s / 3600)} ghante pehle`;
  if (s < 30 * 86400) return `${Math.round(s / 86400)} din pehle`;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};
