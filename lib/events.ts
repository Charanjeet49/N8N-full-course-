import 'server-only';
import { db } from './db';

export async function logEvent(type: string, data: { userId?: string | null; courseId?: string | null; path?: string | null; meta?: Record<string, unknown> } = {}) {
  await db.activityEvent.create({
    data: { type, userId: data.userId ?? null, courseId: data.courseId ?? null, path: data.path?.slice(0, 255) ?? null, meta: (data.meta as object) ?? undefined },
  }).catch(() => {});
}

export async function audit(actorId: string, action: string, targetId?: string | null, meta?: Record<string, unknown>) {
  await db.auditLog.create({ data: { actorId, action, targetId: targetId ?? null, meta: (meta as object) ?? undefined } }).catch(() => {});
}

/** Optional: apna n8n webhook (N8N_WEBHOOK_URL) — naya registration/lead wahan POST hota hai */
export function notifyWebhook(event: string, payload: Record<string, unknown>) {
  const url = process.env.N8N_WEBHOOK_URL;
  if (!url) return;
  fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event, ...payload, at: new Date().toISOString() }) }).catch(() => {});
}

export const safeNext = (n: unknown, fallback = '/dashboard') => {
  const s = typeof n === 'string' ? n : '';
  return s.startsWith('/') && !s.startsWith('//') && !s.startsWith('/\\') ? s : fallback;
};
