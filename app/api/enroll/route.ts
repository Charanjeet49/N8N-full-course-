import { z } from 'zod';
import { db } from '@/lib/db';
import { clientInfo, rateLimited, recordAttempt } from '@/lib/auth';
import { json, sameOrigin } from '@/lib/http';
import { notifyWebhook } from '@/lib/events';

const Lead = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().transform((v) => v.replace(/[^\d+ ]/g, '').slice(0, 20)).refine((v) => v.replace(/\D/g, '').length >= 10),
  email: z.string().trim().toLowerCase().email().max(120),
  plan: z.string().trim().max(40).optional(),
  profile: z.string().trim().max(60).optional(),
  batch: z.string().trim().max(80).optional(),
  goal: z.string().trim().max(1000).optional(),
});

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ ok: false }, 403);
  const b = await req.json().catch(() => ({}));
  if (b?.company) return json({ ok: true }); // honeypot
  const { ip } = await clientInfo();
  if (await rateLimited('lead:' + ip, 5, 10)) return json({ ok: false, error: 'Too many requests, thodi der baad try karein.' }, 429);
  const p = Lead.safeParse(b);
  if (!p.success) return json({ ok: false, error: 'Naam, sahi phone (10 digit) aur email bharo' }, 400);
  await recordAttempt('lead:' + ip);
  const d = p.data;
  const message = [d.profile && `Profile: ${d.profile}`, d.batch && `Batch: ${d.batch}`, d.goal && `Goal: ${d.goal}`].filter(Boolean).join('\n') || null;
  await db.lead.create({ data: { name: d.name, phone: d.phone, email: d.email, plan: d.plan || null, message, source: 'enroll-form' } });
  notifyWebhook('lead', { ...d });
  return json({ ok: true });
}
