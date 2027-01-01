'use server';
import { redirect } from 'next/navigation';
import { timingSafeEqual } from 'node:crypto';
import { db } from '@/lib/db';
import { createSession, hashPassword } from '@/lib/auth';
import { N8N_COURSE } from '@/lib/defaults';

export type IState = { error?: string } | undefined;

export async function installAction(_: IState, fd: FormData): Promise<IState> {
  const key = process.env.INSTALL_KEY || '';
  if (key.length < 8) return { error: 'Server par INSTALL_KEY set nahi hai.' };
  if (await db.user.count({ where: { role: 'ADMIN' } })) return { error: 'Install pehle hi ho chuka hai.' };
  const given = Buffer.from(String(fd.get('key') || ''));
  if (given.length !== key.length || !timingSafeEqual(given, Buffer.from(key))) return { error: 'Install key galat hai.' };
  const name = String(fd.get('name') || '').trim(); const email = String(fd.get('email') || '').trim().toLowerCase(); const password = String(fd.get('password') || '');
  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Naam aur sahi email daalo.' };
  if (password.length < 10) return { error: 'Admin password kam se kam 10 characters ka rakho.' };
  await db.course.upsert({ where: { slug: N8N_COURSE.slug }, create: N8N_COURSE, update: {} });
  const user = await db.user.upsert({
    where: { email },
    create: { name, email, passwordHash: await hashPassword(password), role: 'ADMIN', status: 'ACTIVE', approvedAt: new Date() },
    update: { role: 'ADMIN', status: 'ACTIVE', passwordHash: await hashPassword(password) },
  });
  await createSession(user.id);
  redirect('/admin?installed=1');
}
