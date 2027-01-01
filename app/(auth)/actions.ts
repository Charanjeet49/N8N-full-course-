'use server';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { db } from '@/lib/db';
import { clearAttempts, clientInfo, createSession, destroySession, hashPassword, rateLimited, recordAttempt, verifyPassword } from '@/lib/auth';
import { logEvent, notifyWebhook, safeNext } from '@/lib/events';

export type FormState = { error?: string; ok?: string } | undefined;

const DUMMY_HASH = '$2b$12$fEY.UF3ke568NgKi0AqyGuUWcGgMjrkQojwn.nSL8hIOaVkGxXfuK';

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get('email') || '').trim().toLowerCase().slice(0, 190);
  const password = String(fd.get('password') || '');
  const next = safeNext(fd.get('next'));
  const { ip } = await clientInfo();
  if (await rateLimited('login:' + email, 8, 15) || await rateLimited('ip:' + ip, 40, 15)) {
    return { error: 'Bahut zyada galat koshish. 15 minute baad try karo.' };
  }
  const user = await db.user.findUnique({ where: { email } });
  const ok = await verifyPassword(password, user?.passwordHash || DUMMY_HASH);
  if (!user || !ok) {
    await recordAttempt('login:' + email); await recordAttempt('ip:' + ip);
    return { error: 'Email ya password galat hai.' };
  }
  if (user.status === 'BLOCKED') return { error: 'Aapka account block hai. Support se baat karein.' };
  await clearAttempts('login:' + email);
  await createSession(user.id);
  await db.user.update({ where: { id: user.id }, data: { lastSeenAt: new Date() } });
  await logEvent('login', { userId: user.id, meta: { ip } });
  redirect(user.role === 'ADMIN' && next === '/dashboard' ? '/admin' : next);
}

const RegisterSchema = z.object({
  name: z.string().trim().min(2, 'Naam kam se kam 2 letter ka ho').max(120),
  email: z.string().trim().toLowerCase().email('Sahi email daalo').max(190),
  phone: z.string().trim().transform((v) => v.replace(/[^\d+ ]/g, '')).refine((v) => v.replace(/\D/g, '').length >= 10, 'Sahi phone number daalo (10 digit)'),
  city: z.string().trim().max(80).optional(),
  password: z.string().min(8, 'Password kam se kam 8 characters ka ho').max(100),
});

export async function registerAction(_: FormState, fd: FormData): Promise<FormState> {
  if (fd.get('company')) redirect('/dashboard'); // honeypot (bots)
  const { ip } = await clientInfo();
  if (await rateLimited('reg:' + ip, 6, 60)) return { error: 'Bahut zyada registrations. Thodi der baad try karo.' };
  const parsed = RegisterSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message || 'Details check karo' };
  const d = parsed.data;
  if (await db.user.findUnique({ where: { email: d.email } })) return { error: 'Is email se account pehle se hai. Login karo.' };
  await recordAttempt('reg:' + ip);
  const user = await db.user.create({
    data: { name: d.name, email: d.email, phone: d.phone, city: d.city || null, passwordHash: await hashPassword(d.password) },
  });
  await createSession(user.id);
  await logEvent('register', { userId: user.id });
  notifyWebhook('register', { name: d.name, email: d.email, phone: d.phone });
  redirect('/dashboard?welcome=1');
}

export async function logoutAction() {
  await destroySession();
  redirect('/');
}
