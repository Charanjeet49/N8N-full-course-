import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { EnrollForm } from '@/components/EnrollForm';
import { courseMeta } from '@/lib/content';
import { defaultCourseSlug } from '@/lib/courses';
import { db } from '@/lib/db';
import { SITE } from '@/lib/site';


const inr = (n: number) => '₹' + n.toLocaleString('en-IN');

export default async function Home() {
  const slug = await defaultCourseSlug().catch(() => 'n8n');
  const m = courseMeta(slug);
  const courses = await db.course.findMany({ where: { published: true }, orderBy: { sortOrder: 'asc' } }).catch(() => []);
  if (!m) return null;

  const faqs: [string, string][] = [
    ['Coding aani chahiye?', 'Bilkul nahi. n8n visual tool hai — drag, drop, connect. Jahan thoda code (JavaScript/expressions) aata hai, wahan copy-paste snippets aur Class Mode slides hain.'],
    ['Classes miss ho gayi to?', 'Har din ka lesson page, Class Mode slides, 1-page cheat sheet, notes PDF aur ready workflow JSON dashboard mein hamesha rehta hai.'],
    ['Access kaise milta hai?', 'Free account banao → team aapko approve karti hai → poora course, projects aur templates aapke account mein khul jaate hain. Access sirf approved students ko milta hai.'],
    ['Kya isse freelancing / job mil sakti hai?', 'Course mein 15 client-ready projects hain, har ek ke saath pricing aur pitch. Business Track mein 10 industries ke liye ready offers hain.'],
    ['Kaunse tools sikhaoge?', 'n8n, Google Sheets, Gmail, Telegram, WhatsApp, OpenAI/Gemini, AI Agents, RAG, webhooks, APIs, CRM, databases aur production deploy.'],
  ];

  return (
    <>
      <Header />
      <main>
        {/* HERO */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_20%_0%,rgb(139_92_246/.18),transparent),radial-gradient(40%_40%_at_90%_20%,rgb(16_185_129/.14),transparent)]" />
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgb(23_21_58/.04)_1px,transparent_1px),linear-gradient(to_bottom,rgb(23_21_58/.04)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)] dark:bg-[linear-gradient(to_right,rgb(255_255_255/.04)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/.04)_1px,transparent_1px)]" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 pb-20 pt-16 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:pt-24">
            <div className="animate-fade-up">
              <span className="a-chip border border-brand-200 bg-white/70 py-1 text-brand-700 backdrop-blur dark:border-white/10 dark:bg-white/5 dark:text-brand-300">
                <span className="size-1.5 animate-pulse rounded-full bg-leaf-500" /> Naya batch · {m.classDays}
              </span>
              <h1 className="mt-6 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
                AI Automation seekho.<br /><span className="a-grad animate-shine">Real projects banao.</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg text-muted dark:text-slate-400">{m.tagline}. Har din ek live build, Class Mode slides, ready workflows — Hinglish mein, zero coding se.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href="/register" className="a-btn a-btn-primary h-12 px-7 text-base">Account banao →</a>
                <a href="/day/1" className="a-btn a-btn-ghost h-12 px-7 text-base">▶ Day 1 dekho</a>
              </div>
              <div className="mt-10 flex flex-wrap gap-8">
                {[[String(m.totalDays), 'Live days'], [String(m.projects.length), 'Real projects'], ['50+', 'Templates'], [`${m.totalDays * m.hoursPerClass}h`, 'Hands-on']].map(([n, l]) => (
                  <div key={l}><b className="block text-3xl font-extrabold tracking-tight">{n}</b><small className="text-muted dark:text-slate-400">{l}</small></div>
                ))}
              </div>
            </div>
            {/* Product preview */}
            <div className="relative animate-fade-up [animation-delay:.15s]">
              <div className="absolute -inset-6 rounded-[2rem] bg-gradient-to-br from-brand-500/30 to-leaf-500/20 blur-2xl" />
              <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#15122b]">
                <div className="flex items-center gap-1.5 border-b border-slate-100 px-4 py-3 dark:border-white/10">
                  <i className="size-2.5 rounded-full bg-red-400" /><i className="size-2.5 rounded-full bg-amber-400" /><i className="size-2.5 rounded-full bg-emerald-400" />
                  <span className="ml-3 truncate text-xs text-muted">adifyskills.com/dashboard</span>
                </div>
                <div className="grid gap-4 p-5">
                  <div className="flex items-center justify-between"><div><small className="text-muted">Welcome back</small><b className="block text-lg">Rahul 👋</b></div><span className="a-chip bg-amber-100 text-amber-700">🔥 7 day streak</span></div>
                  <div className="rounded-2xl bg-gradient-to-br from-brand-700 to-brand-900 p-4 text-white">
                    <small className="text-white/70">Continue · Day 9</small>
                    <b className="mt-1 block">WhatsApp AI Lead Bot</b>
                    <div className="mt-3 h-2 rounded-full bg-white/20"><div className="h-2 w-[36%] rounded-full bg-leaf-400" /></div>
                    <small className="mt-2 block text-white/70">9 / 25 days · 1,840 XP</small>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {[['⏱', '4h 20m', 'Is hafte'], ['🎯', '92%', 'Quiz avg'], ['🏆', '#12', 'Rank']].map(([i, n, l]) => (
                      <div key={l} className="rounded-2xl border border-slate-100 p-3 dark:border-white/10"><span>{i}</span><b className="block text-sm">{n}</b><small className="text-[11px] text-muted">{l}</small></div>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 overflow-hidden">
                    {['⚡ Trigger', '🧠 AI Agent', '📊 Sheets', '💬 WhatsApp'].map((n, i) => (
                      <span key={n} className="flex shrink-0 items-center gap-2 text-xs font-semibold">{i > 0 && <span className="text-brand-400">→</span>}<span className="rounded-lg border border-brand-200 bg-brand-50 px-2 py-1 dark:border-white/10 dark:bg-white/5">{n}</span></span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="absolute -bottom-6 -left-6 hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-xl animate-float sm:block dark:border-white/10 dark:bg-[#15122b]">
                <small className="text-muted">🎬 Class Mode</small><b className="block text-sm">Slide 4 / 12 · IF node</b>
              </div>
            </div>
          </div>
        </section>

        {/* FEATURES */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <p className="a-kicker text-center">Kyun alag hai</p>
          <h2 className="mx-auto mt-3 max-w-2xl text-center text-3xl font-extrabold tracking-tight sm:text-4xl">Padhna kam, banana zyada — teacher aur student dono ke liye bana</h2>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ['🎬', 'Class Mode', 'Har din full-screen slides: node-by-node settings, output aur screenshot. Class mein kabhi atkoge nahi.'],
              ['📋', 'Copy → Import workflows', 'Har lesson ka ready n8n JSON. Ek click copy, n8n mein paste — turant chalne wala workflow.'],
              ['🚀', '15 real projects', 'Clinic, real-estate, e-com, restaurant… har project ke saath client pricing aur pitch.'],
              ['📊', 'Progress dashboard', 'XP, streak, quiz score, time spent — aur "aage kya padhna hai" hamesha saamne.'],
              ['🧩', '50+ templates', 'Lessons, projects aur business offers — filter karo, copy karo, customise karo.'],
              ['📄', '1-page cheat sheets', 'Har din ka print-ready summary: flow, steps, galtiyan, homework.'],
            ].map(([i, t, s]) => (
              <div key={t} className="a-card group p-6 transition hover:-translate-y-1 hover:shadow-glow">
                <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-2xl transition group-hover:scale-110 dark:bg-white/10">{i}</span>
                <h3 className="mt-5 text-lg font-bold">{t}</h3>
                <p className="mt-2 text-sm text-muted dark:text-slate-400">{s}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CURRICULUM */}
        <section id="curriculum" className="scroll-mt-20 bg-slate-50/70 py-20 dark:bg-white/[.02]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div><p className="a-kicker">Curriculum</p><h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">{m.modules.length} modules · {m.totalDays} din · har din ek build</h2></div>
              <a href="/overview" className="a-btn a-btn-ghost">Poora syllabus →</a>
            </div>
            <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {m.modules.map((mod) => (
                <div key={mod.id} className="a-card overflow-hidden">
                  <div className="h-1.5" style={{ background: mod.color }} />
                  <div className="p-6">
                    <div className="flex items-center gap-3"><span className="text-2xl">{mod.icon}</span><small className="font-mono text-xs text-muted">Module {mod.no} · Day {mod.days[0]}–{mod.days[mod.days.length - 1]}</small></div>
                    <h3 className="mt-3 text-lg font-bold">{mod.title}</h3>
                    <p className="mt-2 text-sm text-muted dark:text-slate-400">{mod.summary}</p>
                    <ul className="mt-4 grid gap-1.5">
                      {m.days.filter((d) => mod.days.includes(d.day)).map((d) => (
                        <li key={d.day}><a href={`/day/${d.day}`} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-slate-50 dark:hover:bg-white/5">
                          <span className="w-10 shrink-0 font-mono text-xs text-muted">D{String(d.day).padStart(2, '0')}</span><span className="truncate">{d.title}</span>
                        </a></li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* PROJECTS */}
        <section id="projects" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div><p className="a-kicker">Portfolio-ready</p><h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">{m.projects.length} projects jo client ko bech sakte ho</h2></div>
            <a href="/projects" className="a-btn a-btn-ghost">Saare projects →</a>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {m.projects.slice(0, 6).map((p) => (
              <a key={p.slug} href={`/projects/${p.slug}`} className="a-card group flex flex-col p-6 transition hover:-translate-y-1 hover:shadow-glow">
                <div className="flex items-center justify-between"><span className="a-chip bg-brand-50 text-brand-700 dark:bg-white/10 dark:text-brand-300">{p.level}</span><small className="text-xs text-muted">{p.industry}</small></div>
                <h3 className="mt-4 font-bold group-hover:text-brand-700 dark:group-hover:text-brand-300">{p.name}</h3>
                <p className="mt-2 flex-1 text-sm text-muted dark:text-slate-400">{p.tagline}</p>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-xs dark:border-white/10"><b className="text-leaf-600">{p.price}</b><span className="text-muted">{p.tools.slice(0, 3).join(' · ')}</span></div>
              </a>
            ))}
          </div>
        </section>

        {/* COURSES (multi-course) */}
        {courses.length > 1 && (
          <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
            <p className="a-kicker">Saare courses</p>
            <div className="mt-6 grid gap-5 md:grid-cols-3">
              {courses.map((c) => (
                <a key={c.id} href={`/courses/${c.slug}`} className="a-card p-6 hover:shadow-glow"><b>{c.title}</b><p className="mt-2 text-sm text-muted">{c.tagline}</p></a>
              ))}
            </div>
          </section>
        )}

        {/* PRICING */}
        <section id="pricing" className="scroll-mt-20 bg-brand-950 py-20 text-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <p className="a-kicker text-center !text-leaf-400">Plans</p>
            <h2 className="mt-3 text-center text-3xl font-extrabold tracking-tight sm:text-4xl">Apna plan chuno</h2>
            <div className="mt-12 grid gap-6 lg:grid-cols-3">
              {m.pricing.plans.map((p) => (
                <div key={p.id} className={`relative flex flex-col rounded-3xl border p-7 ${p.featured ? 'border-leaf-400/60 bg-white/10 shadow-[0_0_60px_-15px_rgb(52_211_153/.5)]' : 'border-white/10 bg-white/5'}`}>
                  {p.featured && <span className="a-chip absolute -top-3 left-7 bg-leaf-500 text-white">⭐ {p.tag}</span>}
                  <small className="text-white/60">{!p.featured && p.tag}</small>
                  <h3 className="text-xl font-bold">{p.name}</h3>
                  <div className="mt-4 flex items-end gap-2"><b className="text-4xl font-extrabold">{inr(p.price)}</b><s className="mb-1 text-white/40">{inr(p.mrp)}</s></div>
                  <ul className="mt-6 grid flex-1 gap-2.5 text-sm">
                    {p.features.map((f) => <li key={f} className="flex gap-2"><span className="text-leaf-400">✓</span>{f}</li>)}
                    {p.missing.map((f) => <li key={f} className="flex gap-2 text-white/35"><span>✕</span>{f}</li>)}
                  </ul>
                  <a href="#enroll" className={`a-btn mt-7 h-11 ${p.featured ? 'a-btn-leaf' : 'border border-white/20 bg-white/5 text-white hover:bg-white/10'}`}>Seat reserve karo</a>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ENROLL + FAQ */}
        <section className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2">
          <div id="enroll" className="scroll-mt-24">
            <p className="a-kicker">Enroll</p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight">Seat reserve karo — team aapko call karegi</h2>
            <p className="mt-3 text-muted dark:text-slate-400">Ya seedha <a href="/register" className="font-semibold text-brand-700 underline dark:text-brand-300">account</a> banao — approve hote hi course khul jayega.</p>
            <div className="a-card mt-8 p-6"><EnrollForm plans={m.pricing.plans.map((p) => p.name)} /></div>
          </div>
          <div id="faq" className="scroll-mt-24">
            <p className="a-kicker">FAQ</p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight">Aapke sawaal</h2>
            <div className="mt-8 grid gap-3">
              {faqs.map(([q, a]) => (
                <details key={q} className="a-card group p-5 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">{q}<span className="text-brand-500 transition group-open:rotate-45">＋</span></summary>
                  <p className="mt-3 text-sm text-muted dark:text-slate-400">{a}</p>
                </details>
              ))}
            </div>
            <a href={`https://wa.me/${SITE.whatsapp}`} target="_blank" rel="noopener" className="a-btn a-btn-leaf mt-6">💬 WhatsApp par poochho</a>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
