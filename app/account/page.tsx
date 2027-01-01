import type { Metadata } from 'next';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { timeAgo } from '@/lib/stats';
import { ProfileForm, PasswordForm } from './forms';
import { logoutOthers } from './actions';

export const metadata: Metadata = { title: 'Account' };

const device = (ua: string | null) => {
  if (!ua) return 'Unknown device';
  const os = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'Device';
  const br = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  return `${br} · ${os}`;
};

export default async function Account() {
  const u = await requireUser('/account');
  const [row, sessions, enrollments] = await Promise.all([
    db.user.findUnique({ where: { id: u.id } }),
    db.session.findMany({ where: { userId: u.id, expiresAt: { gt: new Date() } }, orderBy: { lastUsedAt: 'desc' } }),
    db.enrollment.findMany({ where: { userId: u.id }, include: { course: true } }),
  ]);
  if (!row) return null;
  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-extrabold tracking-tight">⚙️ Account</h1>
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <section className="a-card p-6"><h2 className="mb-5 font-bold">Profile</h2><ProfileForm name={row.name} email={row.email} phone={row.phone || ''} city={row.city || ''} /></section>
          <section className="a-card p-6"><h2 className="mb-5 font-bold">Password</h2><PasswordForm /></section>
          <section className="a-card p-6">
            <h2 className="mb-4 font-bold">Course access</h2>
            <p className="mb-3 text-sm">Account status: <b>{row.status === 'ACTIVE' ? '✅ Active' : row.status === 'PENDING' ? '⏳ Approval pending' : '⛔ Blocked'}</b></p>
            {enrollments.length ? enrollments.map((e) => (
              <div key={e.id} className="flex items-center justify-between border-t border-slate-100 py-3 text-sm dark:border-white/10">
                <span>{e.course.title}</span>
                <span className="text-muted">{e.status === 'REVOKED' ? 'Removed' : e.expiresAt ? `Till ${e.expiresAt.toLocaleDateString('en-IN')}` : 'Lifetime'}</span>
              </div>
            )) : <p className="text-sm text-muted">Abhi koi course access nahi mila. Approve hote hi yahan dikhega.</p>}
          </section>
          <section className="a-card p-6">
            <div className="mb-4 flex items-center justify-between"><h2 className="font-bold">Logged-in devices</h2>
              {sessions.length > 1 && <form action={logoutOthers}><button className="a-btn a-btn-ghost a-btn-sm">Baaki sab se logout</button></form>}</div>
            {sessions.map((s) => (
              <div key={s.id} className="flex items-center justify-between border-t border-slate-100 py-3 text-sm dark:border-white/10">
                <span>{device(s.userAgent)} {s.id === u.sessionId && <span className="a-chip ml-1 bg-emerald-100 text-emerald-700">Yeh device</span>}</span>
                <span className="text-muted">{timeAgo(s.lastUsedAt)}</span>
              </div>
            ))}
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
