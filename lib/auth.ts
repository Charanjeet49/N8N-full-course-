import 'server-only';
import { cache } from 'react';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { db } from './db';

export const SESSION_COOKIE = 'adify_session';
const SESSION_DAYS = 30;

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');
const secret = () => {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error('SESSION_SECRET (kam se kam 32 characters) set karo');
  return s;
};

export const hashPassword = (pw: string) => bcrypt.hash(pw, 12);
export const verifyPassword = (pw: string, hash: string) => bcrypt.compare(pw, hash);

export async function clientInfo() {
  const h = await headers();
  const ip = (h.get('x-forwarded-for') || '').split(',')[0].trim() || h.get('x-real-ip') || '';
  return { ip: ip.slice(0, 64), userAgent: (h.get('user-agent') || '').slice(0, 255) };
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString('base64url');
  const { ip, userAgent } = await clientInfo();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 864e5);
  await db.session.create({ data: { tokenHash: sha256(token), userId, expiresAt, ip, userAgent } });
  // Account sharing rokne ke liye: student ek waqt mein sirf MAX_DEVICES (default 2) devices par login reh sakta hai
  const u = await db.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (u?.role !== 'ADMIN') {
    const max = Math.max(1, Number(process.env.MAX_DEVICES) || 2);
    const old = await db.session.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, skip: max, select: { id: true } });
    if (old.length) await db.session.deleteMany({ where: { id: { in: old.map((o) => o.id) } } });
  }
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: sha256(token) } });
  jar.delete(SESSION_COOKIE);
}

export type SessionUser = {
  id: string; name: string; email: string; role: 'STUDENT' | 'ADMIN'; status: 'PENDING' | 'ACTIVE' | 'BLOCKED';
  sessionId: string;
};

/** Current logged-in user (ek request mein ek hi DB call). Blocked user = logged out. */
export const getUser = cache(async (): Promise<SessionUser | null> => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const s = await db.session.findUnique({ where: { tokenHash: sha256(token) }, include: { user: true } });
  if (!s || s.expiresAt < new Date() || s.user.status === 'BLOCKED') return null;
  // har 5 minute mein ek baar "last seen" update
  if (Date.now() - s.lastUsedAt.getTime() > 5 * 60e3) {
    const now = new Date();
    await db.$transaction([
      db.session.update({ where: { id: s.id }, data: { lastUsedAt: now } }),
      db.user.update({ where: { id: s.userId }, data: { lastSeenAt: now } }),
    ]).catch(() => {});
  }
  const u = s.user;
  return { id: u.id, name: u.name, email: u.email, role: u.role, status: u.status, sessionId: s.id };
});

export async function requireUser(next = '/dashboard') {
  const u = await getUser();
  if (!u) redirect(`/login?next=${encodeURIComponent(next)}`);
  return u;
}

export async function requireAdmin() {
  const u = await getUser();
  if (!u) redirect('/login?next=/admin');
  if (u.role !== 'ADMIN') redirect('/dashboard');
  return u;
}

/** API (fetch) calls ke liye CSRF token = HMAC(session) — page mein inject hota hai, header mein wapas aata hai */
export const csrfFor = (sessionId: string) => createHmac('sha256', secret()).update('csrf:' + sessionId).digest('base64url');
export function checkCsrf(sessionId: string, token: string | null) {
  if (!token) return false;
  const a = Buffer.from(csrfFor(sessionId));
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Login / register brute-force se bachav: window mein max attempts */
export async function rateLimited(key: string, max: number, minutes: number) {
  const since = new Date(Date.now() - minutes * 60e3);
  const n = await db.loginAttempt.count({ where: { key, createdAt: { gte: since } } });
  return n >= max;
}
export async function recordAttempt(key: string) {
  await db.loginAttempt.create({ data: { key } });
  // purane records saaf
  if (Math.random() < 0.02) await db.loginAttempt.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 864e5) } } });
}
export async function clearAttempts(key: string) {
  await db.loginAttempt.deleteMany({ where: { key } });
}
