import 'server-only';
import { db } from './db';

/**
 * Admin analytics ka saara hisaab ek jagah.
 * Note: Hostinger MySQL par Prisma ke string filters (startsWith/contains) error dete hain,
 * isliye path filtering yahan JS mein hoti hai.
 */

export const DAY = 864e5;
const IST = 5.5 * 3600e3;
export const istKey = (d: Date) => new Date(d.getTime() + IST).toISOString().slice(0, 10);
const dateKey = (d: Date) => d.toISOString().slice(0, 10); // @db.Date columns (already IST date)
const dayNum = (lesson: string) => { const m = /^\/day\/(\d+)(\/class)?$/.exec(lesson); return m ? { d: +m[1], cls: !!m[2] } : null; };

export type Segment = 'fire' | 'track' | 'risk' | 'churn' | 'new';
export const SEGMENTS: Record<Segment, { label: string; hint: string; color: string; icon: string }> = {
  fire: { label: 'On fire', hint: '3 din ke andar active, 5+ din complete', color: '#10b981', icon: '🔥' },
  track: { label: 'On track', hint: 'Pichhle 7 din mein active', color: '#8b5cf6', icon: '✅' },
  risk: { label: 'At risk', hint: '7-14 din se nahi aaye', color: '#f59e0b', icon: '⚠️' },
  churn: { label: 'Inactive', hint: '14+ din se gayab', color: '#ef4444', icon: '💤' },
  new: { label: 'Not started', hint: 'Access hai, par padhna shuru nahi kiya', color: '#94a3b8', icon: '🆕' },
};

export type StudentRow = {
  id: string; name: string; email: string; phone: string | null; city: string | null; status: string;
  joined: Date; lastActive: Date | null; daysDone: number; pct: number; furthest: number; totalSec: number; rangeSec: number;
  activeDays: number; streak: number; quizAvg: number | null; xp: number; segment: Segment; daysIdle: number | null; views: number;
};

export type LessonStat = {
  d: number; title: string; started: number; done: number; rate: number; avgSec: number; medianSec: number;
  quiz: number | null; views: number; classViews: number; dropOff: number | null;
};

function median(a: number[]) { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2); }
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
export const delta = (cur: number, prev: number) => (prev ? Math.round(((cur - prev) / prev) * 100) : cur ? 100 : 0);

export async function courseAnalytics(opts: { courseId: string; totalDays: number; titles: string[]; range: number }) {
  const { courseId, totalDays, titles, range } = opts;
  const now = Date.now();
  const since = new Date(now - range * DAY);
  const prevSince = new Date(now - 2 * range * DAY);
  const histSince = new Date(now - Math.max(2 * range, 7 * 9) * DAY);

  const [enrollments, lessonsAll, daily, events, downloads, progress, signups, leads, registered, approved] = await Promise.all([
    db.enrollment.findMany({ where: { courseId, status: 'ACTIVE' }, select: { createdAt: true, user: { select: { id: true, name: true, email: true, phone: true, city: true, status: true, role: true, createdAt: true, lastSeenAt: true } } } }),
    db.lessonProgress.findMany({ where: { courseId }, select: { userId: true, lesson: true, seconds: true, views: true, completedAt: true, quizScore: true, lastSeenAt: true } }),
    db.dailyActivity.findMany({ where: { date: { gte: histSince } }, select: { userId: true, date: true, seconds: true, pageViews: true } }),
    db.activityEvent.findMany({ where: { type: 'view', createdAt: { gte: since } }, select: { userId: true, path: true, createdAt: true, meta: true, courseId: true }, orderBy: { createdAt: 'desc' }, take: 60000 }),
    db.activityEvent.groupBy({ by: ['path'], where: { type: 'download', courseId, createdAt: { gte: since } }, _count: true, orderBy: { _count: { path: 'desc' } }, take: 10 }),
    db.progress.findMany({ where: { courseId }, select: { userId: true, xp: true } }),
    db.user.findMany({ where: { role: 'STUDENT', createdAt: { gte: prevSince } }, select: { createdAt: true, status: true } }),
    db.lead.findMany({ where: { createdAt: { gte: prevSince } }, select: { createdAt: true } }),
    db.user.count({ where: { role: 'STUDENT' } }),
    db.user.count({ where: { role: 'STUDENT', status: 'ACTIVE' } }),
  ]);

  const students = enrollments.filter((e) => e.user.role === 'STUDENT');
  const ids = new Set(students.map((s) => s.user.id));
  const lessons = lessonsAll.filter((l) => dayNum(l.lesson));
  const xpBy = new Map(progress.map((p) => [p.userId, p.xp]));

  // ---------- Per-student ----------
  const lessonsBy = new Map<string, typeof lessons>();
  for (const l of lessons) { const a = lessonsBy.get(l.userId) || []; a.push(l); lessonsBy.set(l.userId, a); }
  const dailyBy = new Map<string, typeof daily>();
  for (const d of daily) { const a = dailyBy.get(d.userId) || []; a.push(d); dailyBy.set(d.userId, a); }
  const viewsBy = new Map<string, number>();
  for (const e of events) if (e.userId && e.courseId === courseId) viewsBy.set(e.userId, (viewsBy.get(e.userId) || 0) + 1);

  const todayKey = istKey(new Date());
  const rows: StudentRow[] = students.map(({ user: u }) => {
    const ls = lessonsBy.get(u.id) || [];
    const ds = dailyBy.get(u.id) || [];
    const done = new Set(ls.filter((l) => l.completedAt && !dayNum(l.lesson)!.cls).map((l) => dayNum(l.lesson)!.d));
    const furthest = ls.reduce((m, l) => Math.max(m, dayNum(l.lesson)!.d), 0);
    const quiz = ls.filter((l) => l.quizScore !== null && !dayNum(l.lesson)!.cls).map((l) => l.quizScore!);
    const lastLesson = ls.reduce<Date | null>((m, l) => (!m || l.lastSeenAt > m ? l.lastSeenAt : m), null);
    const lastActive = [u.lastSeenAt, lastLesson].filter(Boolean).sort((a, b) => b!.getTime() - a!.getTime())[0] || null;
    const daysIdle = lastActive ? Math.floor((now - lastActive.getTime()) / DAY) : null;
    const inRange = ds.filter((d) => d.date >= new Date(dateKey(since)));
    const keys = new Set(ds.filter((d) => d.seconds > 0 || d.pageViews > 0).map((d) => dateKey(d.date)));
    let streak = 0; let cur = new Date(todayKey + 'T00:00:00Z');
    if (!keys.has(dateKey(cur))) cur = new Date(cur.getTime() - DAY);
    while (keys.has(dateKey(cur))) { streak++; cur = new Date(cur.getTime() - DAY); }
    const started = ls.length > 0;
    const segment: Segment = !started ? 'new' : daysIdle === null || daysIdle > 14 ? 'churn' : daysIdle > 7 ? 'risk' : daysIdle <= 3 && done.size >= 5 ? 'fire' : 'track';
    return {
      id: u.id, name: u.name, email: u.email, phone: u.phone, city: u.city, status: u.status, joined: u.createdAt, lastActive,
      daysDone: done.size, pct: pct(done.size, totalDays), furthest, totalSec: ls.reduce((a, b) => a + b.seconds, 0),
      rangeSec: inRange.reduce((a, b) => a + b.seconds, 0), activeDays: inRange.filter((d) => d.seconds > 0 || d.pageViews > 0).length,
      streak, quizAvg: quiz.length ? pct(quiz.reduce((a, b) => a + b, 0), quiz.length * 5) : null, xp: xpBy.get(u.id) || 0,
      segment, daysIdle, views: viewsBy.get(u.id) || 0,
    };
  });
  const segCount = (Object.keys(SEGMENTS) as Segment[]).map((k) => ({ key: k, ...SEGMENTS[k], value: rows.filter((r) => r.segment === k).length }));

  // ---------- Time series ----------
  const keysFor = (n: number, offset = 0) => Array.from({ length: n }, (_, i) => istKey(new Date(now - (offset + n - 1 - i) * DAY)));
  const cur = keysFor(range); const prev = keysFor(range, range);
  const courseDaily = daily.filter((d) => ids.has(d.userId));
  const byDate = new Map<string, { users: Set<string>; sec: number; views: number }>();
  for (const d of courseDaily) { const k = dateKey(d.date); const v = byDate.get(k) || { users: new Set(), sec: 0, views: 0 }; v.users.add(d.userId); v.sec += d.seconds; v.views += d.pageViews; byDate.set(k, v); }
  const series = (keys: string[], f: (v: { users: Set<string>; sec: number; views: number }) => number) => keys.map((k) => { const v = byDate.get(k); return { label: k.slice(5), value: v ? f(v) : 0 }; });
  const completionsBy = new Map<string, number>();
  for (const l of lessons) if (l.completedAt && !dayNum(l.lesson)!.cls) { const k = istKey(l.completedAt); completionsBy.set(k, (completionsBy.get(k) || 0) + 1); }
  const signupBy = new Map<string, number>(); for (const s of signups) { const k = istKey(s.createdAt); signupBy.set(k, (signupBy.get(k) || 0) + 1); }
  const leadBy = new Map<string, number>(); for (const s of leads) { const k = istKey(s.createdAt); leadBy.set(k, (leadBy.get(k) || 0) + 1); }
  const sumKeys = (m: Map<string, number>, keys: string[]) => keys.reduce((a, k) => a + (m.get(k) || 0), 0);
  const uniq = (keys: string[]) => { const s = new Set<string>(); keys.forEach((k) => byDate.get(k)?.users.forEach((u) => s.add(u))); return s.size; };
  const secs = (keys: string[]) => keys.reduce((a, k) => a + (byDate.get(k)?.sec || 0), 0);
  const viewsSum = (keys: string[]) => keys.reduce((a, k) => a + (byDate.get(k)?.views || 0), 0);

  const kpi = {
    active: { cur: uniq(cur), prev: uniq(prev) },
    seconds: { cur: secs(cur), prev: secs(prev) },
    completions: { cur: sumKeys(completionsBy, cur), prev: sumKeys(completionsBy, prev) },
    signups: { cur: sumKeys(signupBy, cur), prev: sumKeys(signupBy, prev) },
    leads: { cur: sumKeys(leadBy, cur), prev: sumKeys(leadBy, prev) },
    views: { cur: viewsSum(cur), prev: viewsSum(prev) },
    today: byDate.get(todayKey)?.users.size || 0,
    liveNow: students.filter((s) => s.user.lastSeenAt && now - s.user.lastSeenAt.getTime() < 10 * 60e3).length,
  };
  const quizAll = rows.filter((r) => r.quizAvg !== null).map((r) => r.quizAvg!);
  const charts = {
    active: series(cur, (v) => v.users.size), activePrev: series(prev, (v) => v.users.size),
    minutes: series(cur, (v) => Math.round(v.sec / 60)),
    completions: cur.map((k) => ({ label: k.slice(5), value: completionsBy.get(k) || 0 })),
    signups: cur.map((k) => ({ label: k.slice(5), value: signupBy.get(k) || 0 })),
  };

  // ---------- Engagement: weekday x hour, devices, pages ----------
  const heat: number[][] = Array.from({ length: 7 }, () => Array(24).fill(0));
  const devices = new Map<string, number>(); const browsers = new Map<string, number>();
  const pages = new Map<string, { views: number; users: Set<string> }>();
  for (const e of events) {
    const t = new Date(e.createdAt.getTime() + IST);
    heat[(t.getUTCDay() + 6) % 7][t.getUTCHours()]++;
    const m = (e.meta || {}) as { device?: string; browser?: string };
    if (m.device) devices.set(m.device, (devices.get(m.device) || 0) + 1);
    if (m.browser) browsers.set(m.browser, (browsers.get(m.browser) || 0) + 1);
    if (e.courseId === courseId && e.path) { const p = pages.get(e.path) || { views: 0, users: new Set() }; p.views++; if (e.userId) p.users.add(e.userId); pages.set(e.path, p); }
  }
  const topPages = [...pages.entries()].map(([path, v]) => ({ path, views: v.views, users: v.users.size })).sort((a, b) => b.views - a.views).slice(0, 12);
  const toList = (m: Map<string, number>) => [...m.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);

  // ---------- Lessons ----------
  const perLesson: LessonStat[] = Array.from({ length: totalDays }, (_, i) => {
    const d = i + 1;
    const main = lessons.filter((l) => l.lesson === `/day/${d}` && ids.has(l.userId));
    const cls = lessons.filter((l) => l.lesson === `/day/${d}/class` && ids.has(l.userId));
    const users = new Set([...main, ...cls].map((l) => l.userId));
    const times = [...users].map((u) => [...main, ...cls].filter((l) => l.userId === u).reduce((a, b) => a + b.seconds, 0)).filter((s) => s > 0);
    const quiz = main.filter((l) => l.quizScore !== null);
    const done = main.filter((l) => l.completedAt).length;
    return {
      d, title: titles[i] || '', started: users.size, done, rate: pct(done, users.size),
      avgSec: times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0, medianSec: median(times),
      quiz: quiz.length ? pct(quiz.reduce((a, b) => a + (b.quizScore || 0), 0), quiz.length * 5) : null,
      views: main.reduce((a, b) => a + b.views, 0), classViews: cls.reduce((a, b) => a + b.views, 0), dropOff: null,
    };
  });
  for (let i = 1; i < perLesson.length; i++) { const p = perLesson[i - 1]; if (p.started) perLesson[i].dropOff = 100 - pct(perLesson[i].started, p.started); }

  // ---------- Funnel ----------
  const startedAny = rows.filter((r) => r.segment !== 'new').length;
  const atLeast = (n: number) => rows.filter((r) => r.daysDone >= n).length;
  const funnel = [
    { label: 'Registered', value: registered }, { label: 'Approved', value: approved }, { label: 'Course access', value: students.length },
    { label: 'Padhna shuru kiya', value: startedAny }, { label: '25% course', value: atLeast(Math.ceil(totalDays * 0.25)) },
    { label: '50% course', value: atLeast(Math.ceil(totalDays * 0.5)) }, { label: '75% course', value: atLeast(Math.ceil(totalDays * 0.75)) },
    { label: `Poora course (${totalDays})`, value: atLeast(totalDays) },
  ];

  // ---------- Weekly cohorts (enrollment week → active in week N) ----------
  const weekStart = (t: number) => { const d = new Date(t + IST); const wd = (d.getUTCDay() + 6) % 7; return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - wd * DAY; };
  const thisWeek = weekStart(now);
  const activeWeeks = new Map<string, Set<number>>();
  for (const d of courseDaily) if (d.seconds > 0 || d.pageViews > 0) { const s = activeWeeks.get(d.userId) || new Set(); s.add(weekStart(d.date.getTime() - IST)); activeWeeks.set(d.userId, s); }
  const cohorts = Array.from({ length: 8 }, (_, i) => {
    const ws = thisWeek - (7 - i) * 7 * DAY;
    const members = students.filter((s) => weekStart(s.createdAt.getTime()) === ws).map((s) => s.user.id);
    const weeks = Math.floor((thisWeek - ws) / (7 * DAY)) + 1;
    return {
      label: new Date(ws).toISOString().slice(5, 10), size: members.length,
      cells: Array.from({ length: weeks }, (_, w) => (members.length ? pct(members.filter((m) => activeWeeks.get(m)?.has(ws + w * 7 * DAY)).length, members.length) : null)),
    };
  });

  // ---------- Insights (plain-language) ----------
  const insights: { tone: 'good' | 'warn' | 'bad' | 'info'; text: string; href?: string }[] = [];
  const dA = delta(kpi.active.cur, kpi.active.prev);
  if (kpi.active.prev || kpi.active.cur) insights.push({ tone: dA >= 0 ? 'good' : 'bad', text: `Active students pichhle ${range} din ke muqable ${dA >= 0 ? `${dA}% badhe` : `${-dA}% ghate`} (${kpi.active.prev} → ${kpi.active.cur}).` });
  const risk = segCount.find((s) => s.key === 'risk')!.value + segCount.find((s) => s.key === 'churn')!.value;
  if (risk) insights.push({ tone: 'warn', text: `${risk} students 7+ din se nahi aaye. Inhe WhatsApp par reminder bhejo.`, href: '?tab=students&seg=risk' });
  const notStarted = segCount.find((s) => s.key === 'new')!.value;
  if (notStarted) insights.push({ tone: 'info', text: `${notStarted} students ko access mila par unhone abhi tak padhna shuru nahi kiya.`, href: '?tab=students&seg=new' });
  const worst = perLesson.filter((l) => l.started >= 3).sort((a, b) => a.rate - b.rate)[0];
  if (worst && worst.rate < 60) insights.push({ tone: 'warn', text: `Day ${worst.d} par sirf ${worst.rate}% students complete kar paaye — yeh sabse mushkil din lag raha hai.`, href: '?tab=lessons' });
  const drop = perLesson.filter((l) => l.dropOff !== null && perLesson[l.d - 2]?.started >= 3).sort((a, b) => (b.dropOff || 0) - (a.dropOff || 0))[0];
  if (drop && (drop.dropOff || 0) >= 30) insights.push({ tone: 'bad', text: `Day ${drop.d - 1} ke baad ${drop.dropOff}% students aage nahi badhe.`, href: '?tab=lessons' });
  let peak = { h: -1, w: -1, v: 0 }; heat.forEach((r, w) => r.forEach((v, h) => { if (v > peak.v) peak = { h, w, v }; }));
  if (peak.v) insights.push({ tone: 'info', text: `Students sabse zyada ${['Somvar', 'Mangalvar', 'Budhvar', 'Guruvar', 'Shukravar', 'Shanivar', 'Ravivar'][peak.w]} ko ${peak.h}:00–${peak.h + 1}:00 baje padhte hain. Announcements isi waqt bhejo.` });

  return {
    rows, segCount, kpi, charts, heat, topPages, devices: toList(devices), browsers: toList(browsers),
    downloads: downloads.map((d) => ({ label: d.path || '—', value: d._count })), perLesson, funnel, cohorts, insights,
    quizAvg: quizAll.length ? Math.round(quizAll.reduce((a, b) => a + b, 0) / quizAll.length) : null,
    enrolled: students.length,
  };
}

/** User-agent se device + browser (tracking ke liye, bina library) */
export function parseUA(ua: string) {
  const device = /iPad|Tablet/i.test(ua) ? 'Tablet' : /Mobi|Android|iPhone/i.test(ua) ? 'Mobile' : 'Desktop';
  const browser = /Edg\//.test(ua) ? 'Edge' : /OPR\/|Opera/.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Other';
  return { device, browser };
}
