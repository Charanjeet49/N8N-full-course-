import { db } from '@/lib/db';
import { apiUser } from '@/lib/apiauth';
import { getCourse } from '@/lib/courses';
import { json } from '@/lib/http';
import { logEvent } from '@/lib/events';

const KEY = /^n8n_[a-z0-9_]{1,40}$/i;

async function course(req: Request) {
  const slug = new URL(req.url).searchParams.get('course') || '';
  return /^[a-z0-9-]{1,60}$/.test(slug) ? getCourse(slug) : null;
}

export async function GET(req: Request) {
  const user = await apiUser(req, false);
  if (!user) return json({ ok: false }, 401);
  const c = await course(req);
  if (!c) return json({ ok: false }, 404);
  const p = await db.progress.findUnique({ where: { userId_courseId: { userId: user.id, courseId: c.id } } });
  return json({ ok: true, data: p?.data ?? null });
}

export async function POST(req: Request) {
  const user = await apiUser(req);
  if (!user) return json({ ok: false }, 401);
  const c = await course(req);
  if (!c) return json({ ok: false }, 404);
  const raw = await req.text();
  if (raw.length > 300_000) return json({ ok: false, error: 'too large' }, 413);
  let body: { data?: Record<string, unknown> };
  try { body = JSON.parse(raw); } catch { return json({ ok: false }, 400); }
  const data: Record<string, string> = {};
  for (const [k, v] of Object.entries(body.data || {})) if (KEY.test(k) && typeof v === 'string' && k !== 'n8n_theme') data[k] = v.slice(0, 100_000);

  const parse = <T,>(k: string, d: T): T => { try { return data[k] ? JSON.parse(data[k]) as T : d; } catch { return d; } };
  const xpMap = parse<Record<string, number>>('n8n_xp', {});
  const xp = Math.min(100_000, Object.values(xpMap).reduce((a, b) => a + (Number(b) || 0), 0));
  const done = parse<number[]>('n8n_done', []).filter((d) => Number.isInteger(d) && d > 0 && d < 200);

  await db.progress.upsert({
    where: { userId_courseId: { userId: user.id, courseId: c.id } },
    create: { userId: user.id, courseId: c.id, data, xp },
    update: { data, xp },
  });

  // Lessons complete + quiz score → analytics tables
  const existing = (await db.lessonProgress.findMany({ where: { userId: user.id, courseId: c.id } })).filter((e) => e.lesson.startsWith('/day/'));
  const byLesson = new Map(existing.map((e) => [e.lesson, e]));
  const quiz = new Map<number, number>();
  for (const k of Object.keys(xpMap)) { const m = /^quiz:(\d+):/.exec(k); if (m) quiz.set(+m[1], (quiz.get(+m[1]) || 0) + 1); }
  const days = new Set([...done, ...quiz.keys()]);
  for (const d of days) {
    const lesson = `/day/${d}`;
    const cur = byLesson.get(lesson);
    const completed = done.includes(d);
    const qs = quiz.get(d) ?? null;
    if (cur && (!completed || cur.completedAt) && cur.quizScore === qs) continue;
    await db.lessonProgress.upsert({
      where: { userId_courseId_lesson: { userId: user.id, courseId: c.id, lesson } },
      create: { userId: user.id, courseId: c.id, lesson, completedAt: completed ? new Date() : null, quizScore: qs },
      update: { ...(completed && !cur?.completedAt ? { completedAt: new Date() } : {}), quizScore: qs },
    });
    if (completed && !cur?.completedAt) await logEvent('lesson_complete', { userId: user.id, courseId: c.id, path: lesson });
  }
  return json({ ok: true, xp });
}
