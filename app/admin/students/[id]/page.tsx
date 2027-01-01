import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { courseMeta } from '@/lib/content';
import { Heatmap } from '@/components/Heatmap';
import { fmtDuration, studentCourseStats, timeAgo } from '@/lib/stats';
import { approveUser, removeAccess, deleteUser, grantCourse, logoutEverywhere, resetPassword, revokeCourse, saveNote, setRole, setStatus } from '../../actions';
import { StatusPill, EVENT_LABEL } from '../../ui';

export const metadata: Metadata = { title: 'Student' };

const Hidden = ({ id }: { id: string }) => <input type="hidden" name="id" value={id} />;

export default async function StudentPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ pw?: string; new?: string }> }) {
  const admin = await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const u = await db.user.findUnique({
    where: { id },
    include: {
      enrollments: { include: { course: true }, orderBy: { createdAt: 'asc' } },
      sessions: { where: { expiresAt: { gt: new Date() } }, orderBy: { lastUsedAt: 'desc' } },
      activity: { orderBy: { createdAt: 'desc' }, take: 25 },
      auditAsTarget: { orderBy: { createdAt: 'desc' }, take: 10, include: { actor: { select: { name: true } } } },
    },
  });
  if (!u) notFound();
  const courses = await db.course.findMany({ orderBy: { sortOrder: 'asc' } });
  const active = u.enrollments.filter((e) => e.status === 'ACTIVE');
  const stats = await Promise.all(active.map(async (e) => {
    const meta = courseMeta(e.course.slug);
    const total = meta?.totalDays || 25;
    const lessons = await db.lessonProgress.findMany({ where: { userId: u.id, courseId: e.courseId }, orderBy: { lesson: 'asc' } });
    return { e, meta, total, st: await studentCourseStats(u.id, e.courseId, total), lessons };
  }));
  const self = u.id === admin.id;
  const waNum = (u.phone || '').replace(/\D/g, '').replace(/^(\d{10})$/, '91$1');

  return (
    <>
      <a href="/admin/students" className="text-sm text-muted hover:text-ink">← Students</a>
      {sp.pw && (
        <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-200">
          <b>{sp.new ? '✅ Student ban gaya!' : '🔑 Naya password ban gaya'}</b> — yeh details student ko bhej do (yeh dobara nahi dikhega):
          <div className="mt-3 rounded-xl bg-white p-3 font-mono text-xs text-ink dark:bg-black/30 dark:text-white">Login: /login<br />Email: {u.email}<br />Password: {sp.pw}</div>
          {waNum && <a className="a-btn a-btn-leaf a-btn-sm mt-3" target="_blank" rel="noopener" href={`https://wa.me/${waNum}?text=${encodeURIComponent(`Namaste ${u.name}! Aapka course account ready hai.\nLogin: ${process.env.SITE_URL || ''}/login\nEmail: ${u.email}\nPassword: ${sp.pw}\n(Login ke baad Account se password badal lena)`)}`}>💬 WhatsApp par bhejo</a>}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-4">
        <span className="grid size-16 place-items-center rounded-2xl bg-gradient-to-br from-brand-600 to-leaf-500 text-xl font-bold text-white">{u.name.slice(0, 2).toUpperCase()}</span>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-extrabold tracking-tight">{u.name} <StatusPill status={u.status} role={u.role} /></h1>
          <p className="text-sm text-muted">{u.email}{u.phone ? ` · ${u.phone}` : ''}{u.city ? ` · ${u.city}` : ''}</p>
          <p className="text-xs text-muted">Joined {u.createdAt.toLocaleDateString('en-IN')} · Last seen {timeAgo(u.lastSeenAt)}{u.approvedAt ? ` · Approved ${u.approvedAt.toLocaleDateString('en-IN')}` : ''}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {waNum && <a className="a-btn a-btn-ghost" target="_blank" rel="noopener" href={`https://wa.me/${waNum}`}>💬 WhatsApp</a>}
        </div>
      </div>

      {u.role !== 'ADMIN' && (() => {
        const on = u.status === 'ACTIVE' && active.length > 0;
        return (
          <section className={`mt-6 flex flex-wrap items-center gap-4 rounded-2xl border p-5 ${on ? 'border-emerald-200 bg-emerald-50 dark:border-emerald-400/20 dark:bg-emerald-500/10' : 'border-amber-200 bg-amber-50 dark:border-amber-400/20 dark:bg-amber-500/10'}`}>
            <span className="grid size-12 place-items-center rounded-2xl bg-white text-2xl shadow-soft dark:bg-black/20">{on ? '🔓' : '🔒'}</span>
            <div className="min-w-0 flex-1">
              <b className="block">{on ? `Course access ON — ${active.map((e) => e.course.title).join(', ')}` : u.status === 'PENDING' ? 'Approval ka wait — abhi course band hai' : u.status === 'BLOCKED' ? 'Account blocked — course band hai' : 'Course access OFF'}</b>
              <small className="text-xs text-muted">{on ? 'Access hataate hi saare lessons, Class Mode, PDFs aur workflows turant band ho jayenge (login rehta hai).' : 'Access dete hi student ko poora n8n course mil jayega.'}</small>
            </div>
            {on
              ? <form action={removeAccess}><Hidden id={u.id} /><button className="a-btn a-btn-danger">✕ Access hatao</button></form>
              : u.status !== 'BLOCKED' && <form action={approveUser}><Hidden id={u.id} /><button className="a-btn a-btn-leaf">✓ Access do</button></form>}
          </section>
        );
      })()}

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="grid content-start gap-6">
          {stats.map(({ e, meta, total, st, lessons }) => (
            <section key={e.id} className="a-card p-6">
              <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-bold">🎓 {e.course.title}</h2><span className="text-xs text-muted">{e.expiresAt ? `Access till ${e.expiresAt.toLocaleDateString('en-IN')}` : 'Lifetime access'} · by {e.grantedBy || '—'}</span></div>
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
                {[['Progress', `${st.pct}%`], ['Days done', `${st.completedCount}/${total}`], ['XP', st.xp], ['Quiz avg', st.quizAvg === null ? '—' : `${st.quizAvg}%`], ['Total time', fmtDuration(st.totalSeconds)]].map(([l, v]) => (
                  <div key={String(l)} className="rounded-xl bg-slate-50 p-3 dark:bg-white/5"><small className="text-[11px] text-muted">{l}</small><b className="block text-lg">{v}</b></div>
                ))}
              </div>
              <div className="mt-5 grid grid-cols-[repeat(13,minmax(0,1fr))] gap-1.5 sm:grid-cols-[repeat(25,minmax(0,1fr))]">
                {Array.from({ length: total }, (_, i) => i + 1).map((d) => (
                  <span key={d} title={meta?.days.find((x) => x.day === d)?.title} className={`grid aspect-square place-items-center rounded-lg text-[11px] font-bold ${st.completed.has(d) ? 'bg-leaf-500 text-white' : st.visited.has(d) ? 'bg-brand-200 text-brand-900 dark:bg-brand-800 dark:text-white' : 'bg-slate-100 text-muted dark:bg-white/5'}`}>{d}</span>
                ))}
              </div>
              <div className="mt-5"><small className="text-xs font-semibold text-muted">Activity</small><div className="mt-2"><Heatmap data={st.heat} /></div></div>
              <details className="mt-5">
                <summary className="cursor-pointer text-sm font-semibold text-brand-700 dark:text-brand-300">Page-wise detail ({lessons.length})</summary>
                <table className="a-table mt-3"><thead><tr><th>Page</th><th>Views</th><th>Time</th><th>Quiz</th><th>Complete</th><th>Last</th></tr></thead>
                  <tbody>{lessons.map((l) => <tr key={l.id}><td className="font-mono text-xs">{l.lesson}</td><td>{l.views}</td><td>{fmtDuration(l.seconds)}</td><td>{l.quizScore ?? '—'}</td><td>{l.completedAt ? '✅' : ''}</td><td className="text-xs text-muted">{timeAgo(l.lastSeenAt)}</td></tr>)}</tbody></table>
              </details>
            </section>
          ))}
          {!stats.length && <section className="a-card p-6 text-sm text-muted">Is student ke paas abhi koi active course nahi hai. Right side se access do.</section>}

          <section className="a-card p-6">
            <h2 className="font-bold">🕒 Activity log</h2>
            <ul className="mt-4 grid gap-2.5 text-sm">
              {u.activity.map((a) => <li key={a.id} className="flex gap-3"><span>{EVENT_LABEL[a.type]?.[0] || '•'}</span><span className="flex-1">{EVENT_LABEL[a.type]?.[1] || a.type} <span className="font-mono text-xs text-muted">{a.path}</span></span><small className="text-xs text-muted">{timeAgo(a.createdAt)}</small></li>)}
              {!u.activity.length && <li className="text-muted">Abhi koi activity nahi.</li>}
            </ul>
          </section>
        </div>

        <div className="grid content-start gap-6">
          <section className="a-card p-6">
            <h2 className="font-bold">🎟️ Course access</h2>
            <ul className="mt-3 grid gap-2">
              {u.enrollments.map((e) => (
                <li key={e.id} className="flex items-center gap-2 rounded-xl border border-slate-100 p-3 text-sm dark:border-white/10">
                  <span className="min-w-0 flex-1"><b className="block truncate">{e.course.title}</b><small className="text-xs text-muted">{e.status === 'REVOKED' ? '❌ Removed' : e.expiresAt ? (e.expiresAt < new Date() ? '⌛ Expired ' : 'Till ') + e.expiresAt.toLocaleDateString('en-IN') : '♾ Lifetime'}</small></span>
                  {e.status === 'ACTIVE' && <form action={revokeCourse}><Hidden id={u.id} /><input type="hidden" name="courseId" value={e.courseId} /><button className="a-btn a-btn-ghost a-btn-sm text-red-600">Hatao</button></form>}
                </li>
              ))}
            </ul>
            <form action={grantCourse} className="mt-4 grid gap-3 border-t border-slate-100 pt-4 dark:border-white/10">
              <Hidden id={u.id} />
              <div><label className="a-label">Course</label><select name="courseId" className="a-input">{courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select></div>
              <div><label className="a-label">Expiry (khaali = lifetime)</label><input type="date" name="expiresAt" className="a-input" /></div>
              <button className="a-btn a-btn-primary">✓ Access do / update karo</button>
            </form>
          </section>

          <section className="a-card p-6">
            <h2 className="font-bold">⚙️ Account actions</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {!self && u.status !== 'ACTIVE' && <form action={setStatus}><Hidden id={u.id} /><input type="hidden" name="status" value="ACTIVE" /><button className="a-btn a-btn-leaf a-btn-sm">● Active karo</button></form>}
              {!self && u.status !== 'PENDING' && <form action={setStatus}><Hidden id={u.id} /><input type="hidden" name="status" value="PENDING" /><button className="a-btn a-btn-ghost a-btn-sm">⏳ Pending</button></form>}
              {!self && u.status !== 'BLOCKED' && <form action={setStatus}><Hidden id={u.id} /><input type="hidden" name="status" value="BLOCKED" /><button className="a-btn a-btn-danger a-btn-sm">⛔ Block</button></form>}
              <form action={resetPassword}><Hidden id={u.id} /><button className="a-btn a-btn-ghost a-btn-sm">🔑 Password reset</button></form>
              <form action={logoutEverywhere}><Hidden id={u.id} /><button className="a-btn a-btn-ghost a-btn-sm">↩ Sab devices se logout ({u.sessions.length})</button></form>
              {!self && <form action={setRole}><Hidden id={u.id} /><input type="hidden" name="role" value={u.role === 'ADMIN' ? 'STUDENT' : 'ADMIN'} /><button className="a-btn a-btn-ghost a-btn-sm">{u.role === 'ADMIN' ? '⬇ Student banao' : '🛡️ Admin banao'}</button></form>}
            </div>
          </section>

          <section className="a-card p-6">
            <h2 className="font-bold">📝 Private note</h2>
            <form action={saveNote} className="mt-3 grid gap-3"><Hidden id={u.id} />
              <textarea name="note" rows={4} defaultValue={u.note || ''} className="a-input" placeholder="Fees, batch, call notes… (sirf admin ko dikhta hai)" />
              <button className="a-btn a-btn-ghost a-btn-sm justify-self-start">Save note</button>
            </form>
          </section>

          <section className="a-card p-6">
            <h2 className="font-bold">🧾 Admin history</h2>
            <ul className="mt-3 grid gap-2 text-xs">
              {u.auditAsTarget.map((a) => <li key={a.id} className="flex justify-between gap-2"><span><b>{a.actor?.name || '—'}</b> · {a.action}</span><span className="text-muted">{timeAgo(a.createdAt)}</span></li>)}
              {!u.auditAsTarget.length && <li className="text-muted">—</li>}
            </ul>
          </section>

          {!self && (
            <details className="a-card p-6">
              <summary className="cursor-pointer text-sm font-semibold text-red-600">🗑 Student delete karo</summary>
              <form action={deleteUser} className="mt-3 grid gap-2"><Hidden id={u.id} />
                <p className="text-xs text-muted">Saara progress aur data hamesha ke liye hat jaayega. Confirm ke liye DELETE likho.</p>
                <input name="confirm" className="a-input" placeholder="DELETE" />
                <button className="a-btn a-btn-danger a-btn-sm justify-self-start">Delete</button>
              </form>
            </details>
          )}
        </div>
      </div>
    </>
  );
}
