import 'server-only';
import { cache } from 'react';
import { db } from './db';
import type { SessionUser } from './auth';

export type Access = 'admin' | 'enrolled' | 'expired' | 'pending' | 'blocked' | 'none' | 'guest';

export const DEFAULT_COURSE = process.env.DEFAULT_COURSE || 'n8n';

export const getCourse = cache(async (slug: string) => db.course.findUnique({ where: { slug } }));

export const defaultCourseSlug = cache(async () => {
  const c = await db.course.findFirst({ where: { isDefault: true }, select: { slug: true } }).catch(() => null);
  return c?.slug || DEFAULT_COURSE;
});

const toRe = (p: string) => new RegExp('^' + p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
export function matches(patterns: unknown, value: string) {
  if (!Array.isArray(patterns)) return false;
  return patterns.some((p) => typeof p === 'string' && toRe(p).test(value));
}

export const courseAccess = cache(async (user: SessionUser | null, courseId: string): Promise<Access> => {
  if (!user) return 'guest';
  if (user.role === 'ADMIN') return 'admin';
  if (user.status === 'BLOCKED') return 'blocked';
  const e = await db.enrollment.findUnique({ where: { userId_courseId: { userId: user.id, courseId } } });
  if (e && e.status === 'ACTIVE') {
    if (e.expiresAt && e.expiresAt < new Date()) return 'expired';
    return user.status === 'ACTIVE' ? 'enrolled' : 'pending';
  }
  return user.status === 'PENDING' ? 'pending' : 'none';
});

export const canView = (a: Access) => a === 'admin' || a === 'enrolled';

/** Default course root par, baaki /c/<slug> par */
export async function coursePath(slug: string, route = '/') {
  const def = await defaultCourseSlug();
  if (slug === def) return route;
  return `/c/${slug}${route === '/' ? '' : route}`;
}
