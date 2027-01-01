import { db } from '@/lib/db';
import { clientInfo, rateLimited, recordAttempt } from '@/lib/auth';
import { json, sameOrigin } from '@/lib/http';

const clean = (v: unknown, n: number) => String(v ?? '').replace(/[<>"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const int = (v: unknown, max: number) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
const pub = (e: { name: string; batch: string; xp: number; days: number; badges: number; level: string | null }) => ({ name: e.name, batch: e.batch, xp: e.xp, days: e.days, badges: e.badges, level: e.level });

export async function GET(req: Request) {
  const u = new URL(req.url);
  const batch = clean(u.searchParams.get('batch'), 30);
  const id = String(u.searchParams.get('id') || '');
  const where = { hidden: false, ...(batch ? { batch } : {}) };
  const order = [{ xp: 'desc' as const }, { days: 'desc' as const }, { updatedAt: 'asc' as const }];
  const [top, total, batchesRaw, mine] = await Promise.all([
    db.leaderboardEntry.findMany({ where, orderBy: order, take: 50 }),
    db.leaderboardEntry.count({ where }),
    db.leaderboardEntry.findMany({ where: { hidden: false, NOT: { batch: '' } }, distinct: ['batch'], select: { batch: true }, take: 50 }),
    /^[a-f0-9]{16,32}$/.test(id) ? db.leaderboardEntry.findUnique({ where: { device: id } }) : null,
  ]);
  let me = null;
  if (mine && !mine.hidden && (!batch || mine.batch === batch)) {
    const ahead = await db.leaderboardEntry.count({ where: { ...where, OR: [{ xp: { gt: mine.xp } }, { xp: mine.xp, days: { gt: mine.days } }] } });
    me = { rank: ahead + 1, ...pub(mine) };
  }
  return json({ ok: true, total, top: top.map(pub), me, batches: batchesRaw.map((b) => b.batch).sort() });
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ ok: false }, 403);
  const { ip } = await clientInfo();
  if (await rateLimited('lb:' + ip, 30, 10)) return json({ ok: false, error: 'Bahut zyada requests, thodi der baad try karo.' }, 429);
  await recordAttempt('lb:' + ip);
  const b = await req.json().catch(() => ({}));
  const device = String(b.id || '');
  if (!/^[a-f0-9]{16,32}$/.test(device)) return json({ ok: false, error: 'Invalid id' }, 400);
  if (b.leave) { await db.leaderboardEntry.deleteMany({ where: { device } }); return json({ ok: true }); }
  const name = clean(b.name, 30);
  if (name.length < 2) return json({ ok: false, error: 'Naam kam se kam 2 letter ka ho' }, 400);
  const days = int(b.days, 25);
  const data = { name, batch: clean(b.batch, 30), xp: int(b.xp, Math.min(15000, 2500 + days * 400)), days, badges: int(b.badges, 60), level: clean(b.level, 4) };
  await db.leaderboardEntry.upsert({ where: { device }, create: { device, ...data }, update: data });
  return json({ ok: true });
}
