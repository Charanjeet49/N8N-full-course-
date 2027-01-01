'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { db } from '@/lib/db';
import { hashPassword, requireAdmin } from '@/lib/auth';
import { audit } from '@/lib/events';
import { defaultCourseSlug } from '@/lib/courses';

const s = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();
const done = (id?: string) => { revalidatePath('/admin', 'layout'); if (id) revalidatePath(`/admin/students/${id}`); };

async function grant(userId: string, courseId: string, expiresAt: Date | null, by: string) {
  await db.enrollment.upsert({
    where: { userId_courseId: { userId, courseId } },
    create: { userId, courseId, expiresAt, grantedBy: by },
    update: { status: 'ACTIVE', expiresAt, grantedBy: by },
  });
}

/** Approve = account ACTIVE + default course ka access (agar pehle se koi course nahi) */
export async function approveUser(fd: FormData) {
  const admin = await requireAdmin();
  const id = s(fd, 'id');
  const user = await db.user.update({ where: { id }, data: { status: 'ACTIVE', approvedAt: new Date() }, include: { enrollments: true } });
  if (!user.enrollments.some((e) => e.status === 'ACTIVE')) {
    const c = await db.course.findUnique({ where: { slug: s(fd, 'course') || (await defaultCourseSlug()) } });
    if (c) await grant(id, c.id, null, admin.name);
  }
  await audit(admin.id, 'approve', id);
  done(id);
}

/** Manual access hatana: saare courses ka access turant band (login rehta hai, course nahi khulega) */
export async function removeAccess(fd: FormData) {
  const admin = await requireAdmin();
  const id = s(fd, 'id');
  if (id === admin.id) return;
  const r = await db.enrollment.updateMany({ where: { userId: id, status: 'ACTIVE' }, data: { status: 'REVOKED' } });
  await audit(admin.id, 'remove-access', id, { courses: r.count });
  done(id);
}

export async function setStatus(fd: FormData) {
  const admin = await requireAdmin();
  const id = s(fd, 'id'); const status = s(fd, 'status');
  if (!['ACTIVE', 'PENDING', 'BLOCKED'].includes(status) || id === admin.id) return;
  await db.user.update({ where: { id }, data: { status: status as 'ACTIVE' | 'PENDING' | 'BLOCKED', ...(status === 'ACTIVE' ? { approvedAt: new Date() } : {}) } });
  if (status === 'BLOCKED') await db.session.deleteMany({ where: { userId: id } });
  await audit(admin.id, 'status:' + status.toLowerCase(), id);
  done(id);
}

export async function grantCourse(fd: FormData) {
  const admin = await requireAdmin();
  const id = s(fd, 'id'); const courseId = s(fd, 'courseId'); const exp = s(fd, 'expiresAt');
  const expiresAt = exp ? new Date(exp + 'T23:59:59+05:30') : null;
  await grant(id, courseId, expiresAt, admin.name);
  await audit(admin.id, 'grant', id, { courseId, expiresAt });
  done(id);
}

export async function revokeCourse(fd: FormData) {
  const admin = await requireAdmin();
  const id = s(fd, 'id'); const courseId = s(fd, 'courseId');
  await db.enrollment.update({ where: { userId_courseId: { userId: id, courseId } }, data: { status: 'REVOKED' } });
  await audit(admin.id, 'revoke', id, { courseId });
  done(id);
}

export async function saveNote(fd: FormData) {
  const admin = await requireAdmin();
  const id = s(fd, 'id');
  await db.user.update({ where: { id }, data: { note: s(fd, 'note').slice(0, 5000) || null } });
  await audit(admin.id, 'note', id);
  done(id);
}

export async function setRole(fd: FormData) {
  const admin = await requireAdmin();
  const id = s(fd, 'id'); const role = s(fd, 'role') === 'ADMIN' ? 'ADMIN' : 'STUDENT';
  if (id === admin.id) return;
  await db.user.update({ where: { id }, data: { role, ...(role === 'ADMIN' ? { status: 'ACTIVE' } : {}) } });
  await audit(admin.id, 'role:' + role.toLowerCase(), id);
  done(id);
}

export async function logoutEverywhere(fd: FormData) {
  const admin = await requireAdmin();
  const id = s(fd, 'id');
  await db.session.deleteMany({ where: { userId: id } });
  await audit(admin.id, 'force_logout', id);
  done(id);
}

const tempPassword = () => randomBytes(6).toString('base64url').replace(/[-_]/g, 'x') + '9';

export async function resetPassword(fd: FormData) {
  const admin = await requireAdmin();
  const id = s(fd, 'id');
  const pw = tempPassword();
  await db.$transaction([
    db.user.update({ where: { id }, data: { passwordHash: await hashPassword(pw) } }),
    db.session.deleteMany({ where: { userId: id } }),
  ]);
  await audit(admin.id, 'reset_password', id);
  redirect(`/admin/students/${id}?pw=${encodeURIComponent(pw)}`);
}

export async function deleteUser(fd: FormData) {
  const admin = await requireAdmin();
  const id = s(fd, 'id');
  if (id === admin.id || s(fd, 'confirm') !== 'DELETE') return;
  const u = await db.user.delete({ where: { id } });
  await audit(admin.id, 'delete_user', null, { email: u.email });
  redirect('/admin/students');
}

const NewStudent = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email().max(190),
  phone: z.string().trim().max(30).optional(),
  city: z.string().trim().max(80).optional(),
  password: z.string().max(100).optional(),
  courseId: z.string().optional(),
  expiresAt: z.string().optional(),
});

export type NState = { error?: string } | undefined;
export async function createStudent(_: NState, fd: FormData): Promise<NState> {
  const admin = await requireAdmin();
  const p = NewStudent.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: 'Naam aur sahi email zaroori hain.' };
  const d = p.data;
  if (await db.user.findUnique({ where: { email: d.email } })) return { error: 'Is email se student pehle se hai.' };
  const pw = d.password && d.password.length >= 8 ? d.password : tempPassword();
  const user = await db.user.create({ data: { name: d.name, email: d.email, phone: d.phone || null, city: d.city || null, passwordHash: await hashPassword(pw), status: 'ACTIVE', approvedAt: new Date() } });
  if (d.courseId) await grant(user.id, d.courseId, d.expiresAt ? new Date(d.expiresAt + 'T23:59:59+05:30') : null, admin.name);
  await audit(admin.id, 'create_student', user.id);
  redirect(`/admin/students/${user.id}?pw=${encodeURIComponent(pw)}&new=1`);
}

const CourseSchema = z.object({
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9-]{1,58}$/, 'Slug: sirf a-z, 0-9, -'),
  title: z.string().trim().min(2).max(160),
  tagline: z.string().trim().max(255).optional(),
  description: z.string().trim().max(5000).optional(),
  price: z.string().trim().max(40).optional(),
  sortOrder: z.coerce.number().int().min(0).max(999).optional(),
});
const lines = (v: string) => v.split(/\r?\n|,/).map((x) => x.trim()).filter(Boolean).slice(0, 200);

export type CState = { error?: string; ok?: string } | undefined;
export async function saveCourse(_: CState, fd: FormData): Promise<CState> {
  const admin = await requireAdmin();
  const p = CourseSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0]?.message || 'Details check karo' };
  const d = p.data; const id = s(fd, 'id');
  const data = {
    title: d.title, tagline: d.tagline || null, description: d.description || null, price: d.price || null, sortOrder: d.sortOrder ?? 0,
    published: fd.get('published') === 'on',
    freePaths: lines(s(fd, 'freePaths')), freeFiles: lines(s(fd, 'freeFiles')),
  };
  if (id) await db.course.update({ where: { id }, data });
  else {
    if (await db.course.findUnique({ where: { slug: d.slug } })) return { error: 'Yeh slug pehle se hai' };
    await db.course.create({ data: { slug: d.slug, ...data } });
  }
  if (fd.get('isDefault') === 'on') {
    await db.$transaction([db.course.updateMany({ data: { isDefault: false } }), db.course.update({ where: { slug: d.slug }, data: { isDefault: true } })]);
  }
  await audit(admin.id, id ? 'course_update' : 'course_create', null, { slug: d.slug });
  revalidatePath('/admin/courses');
  if (!id) redirect('/admin/courses');
  return { ok: 'Saved ✓' };
}

export async function toggleLead(fd: FormData) {
  await requireAdmin();
  const id = s(fd, 'id');
  const l = await db.lead.findUnique({ where: { id } });
  if (l) await db.lead.update({ where: { id }, data: { handled: !l.handled } });
  revalidatePath('/admin/leads');
}

export async function leaderboardAction(fd: FormData) {
  const admin = await requireAdmin();
  const id = s(fd, 'id'); const op = s(fd, 'op');
  if (op === 'delete') await db.leaderboardEntry.delete({ where: { id } });
  else await db.leaderboardEntry.update({ where: { id }, data: { hidden: op === 'hide' } });
  await audit(admin.id, 'leaderboard_' + op, null, { id });
  revalidatePath('/admin/leaderboard');
}
