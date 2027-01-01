import type { Access } from '@/lib/courses';
import { SITE } from '@/lib/site';

export function Locked({ access, title, courseTitle, next }: { access: Access; title: string; courseTitle: string; next: string }) {
  const wa = `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(`Hi, mujhe "${courseTitle}" course ka access chahiye.`)}`;
  const state = {
    guest: { icon: '🔒', h: 'Yeh lesson members ke liye hai', p: 'Login karo ya free account banao. Day 1–2, projects list aur nodes library abhi bhi free hain.', cta: <><a href={`/register`} className="a-btn a-btn-primary h-11 px-6">Free account banao</a><a href={`/login?next=${encodeURIComponent(next)}`} className="a-btn a-btn-ghost h-11 px-6">Login</a></> },
    pending: { icon: '⏳', h: 'Aapka account approval mein hai', p: 'Admin jaldi hi aapko approve karenge. Fees / details ke liye WhatsApp par message kar do — approve hote hi yeh page khul jaayega.', cta: <><a href={wa} target="_blank" rel="noopener" className="a-btn a-btn-leaf h-11 px-6">💬 WhatsApp karo</a><a href="/dashboard" className="a-btn a-btn-ghost h-11 px-6">Dashboard</a></> },
    none: { icon: '🎓', h: 'Is course ka access nahi hai', p: 'Aapka account active hai, par yeh course abhi aapke plan mein nahi hai. Access ke liye humse baat karo.', cta: <><a href={wa} target="_blank" rel="noopener" className="a-btn a-btn-leaf h-11 px-6">💬 Access maango</a><a href="/courses" className="a-btn a-btn-ghost h-11 px-6">Mere courses</a></> },
    expired: { icon: '⌛', h: 'Aapka access expire ho gaya', p: 'Course access ki date nikal gayi hai. Renew karne ke liye humse baat karo.', cta: <><a href={wa} target="_blank" rel="noopener" className="a-btn a-btn-leaf h-11 px-6">💬 Renew karo</a><a href="/dashboard" className="a-btn a-btn-ghost h-11 px-6">Dashboard</a></> },
    blocked: { icon: '⛔', h: 'Account block hai', p: 'Support se baat karein.', cta: <a href={wa} className="a-btn a-btn-ghost h-11 px-6">Support</a> },
    admin: { icon: '', h: '', p: '', cta: null },
    enrolled: { icon: '', h: '', p: '', cta: null },
  }[access];
  return (
    <section className="relative overflow-hidden px-4 py-24">
      <div className="pointer-events-none absolute left-1/2 top-0 size-[600px] -translate-x-1/2 rounded-full bg-brand-500/15 blur-3xl" />
      <div className="relative mx-auto max-w-xl text-center animate-fade-up">
        <div className="mx-auto grid size-20 place-items-center rounded-3xl bg-gradient-to-br from-brand-600 to-leaf-500 text-4xl shadow-glow">{state.icon}</div>
        <p className="a-kicker mt-8">{courseTitle}</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">{state.h}</h1>
        <p className="mx-auto mt-2 max-w-md text-sm font-semibold text-brand-700 dark:text-brand-300">{title}</p>
        <p className="mx-auto mt-4 max-w-md text-muted dark:text-slate-400">{state.p}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">{state.cta}</div>
        <div className="mt-10 grid gap-3 text-left sm:grid-cols-3">
          {[['🎬', 'Class Mode', 'Har din slides mein'], ['🚀', '15 projects', 'Client-ready builds'], ['🧩', '50+ templates', 'Copy → import']].map(([i, t, s]) => (
            <div key={t} className="a-card p-4"><span className="text-2xl">{i}</span><b className="mt-2 block text-sm">{t}</b><small className="text-muted">{s}</small></div>
          ))}
        </div>
      </div>
    </section>
  );
}
