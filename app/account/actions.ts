'use server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { db } from '@/lib/db';
import { hashPassword, requireUser, verifyPassword } from '@/lib/auth';
import { logEvent } from '@/lib/events';

export type AState = { error?: string; ok?: string } | undefined;

const Profile = z.object({ name: z.string().trim().min(2).max(120), phone: z.string().trim().max(30).optional(), city: z.string().trim().max(80).optional() });

export async function updateProfile(_: AState, fd: FormData): Promise<AState> {
  const u = await requireUser('/account');
  const p = Profile.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: 'Naam kam se kam 2 letter ka ho' };
  await db.user.update({ where: { id: u.id }, data: { name: p.data.name, phone: p.data.phone || null, city: p.data.city || null } });
  revalidatePath('/account');
  return { ok: 'Profile save ho gaya ✓' };
}

export async function changePassword(_: AState, fd: FormData): Promise<AState> {
  const u = await requireUser('/account');
  const cur = String(fd.get('current') || ''); const nw = String(fd.get('password') || '');
  if (nw.length < 8) return { error: 'Naya password kam se kam 8 characters ka ho' };
  const row = await db.user.findUnique({ where: { id: u.id } });
  if (!row || !(await verifyPassword(cur, row.passwordHash))) return { error: 'Purana password galat hai' };
  await db.$transaction([
    db.user.update({ where: { id: u.id }, data: { passwordHash: await hashPassword(nw) } }),
    db.session.deleteMany({ where: { userId: u.id, NOT: { id: u.sessionId } } }),
  ]);
  await logEvent('password_change', { userId: u.id });
  return { ok: 'Password badal gaya ✓ (baaki devices se logout ho gaye)' };
}

export async function logoutOthers() {
  const u = await requireUser('/account');
  await db.session.deleteMany({ where: { userId: u.id, NOT: { id: u.sessionId } } });
  revalidatePath('/account');
}
