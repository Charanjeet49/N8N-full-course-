// ============================================================
//  PROJECTS — /projects + /projects/:slug  (15 real-client practical projects)
//  TEMPLATES — /templates (saare ready workflows: lessons + projects + business)
// ============================================================
const cfg = require('../config');
const { days } = require('../curriculum');
const { layout } = require('../layout');
const { esc, pad, makeBuilder, chips, iconFor } = require('../kit');
const { projectBuilds, LEVELS } = require('../projects');
const { buildBlock } = require('../buildview');
const { labelFor } = require('../classmode');

const LV = { Beginner: ['🌱', '#0f8a4f'], Intermediate: ['⚡', '#d97706'], Advanced: ['🚀', '#7c3aed'] };
const dayTitle = Object.fromEntries(days.map((d) => [d.day, d.title]));

function projectCard(p, i) {
  const [ic, c] = LV[p.level];
  return `<a href="/projects/${p.slug}" class="card pj-card reveal" data-level="${p.level}" data-ind="${esc(p.industry)}" style="--c:${c};--d:${(i % 6) * 50}ms">
    <div class="pj-top"><span class="pj-no">#${pad(p.no)}</span><span class="pj-lv">${ic} ${p.level}</span></div>
    <h3>${esc(p.name)}</h3><p>${esc(p.tagline)}</p>
    <div class="pj-flow">${p.flow.slice(0, 6).map(([, t]) => `<span title="${esc(labelFor(t))}">${iconFor(labelFor(t))}</span>`).join('<i>→</i>')}</div>
    <div class="pj-meta"><span>🏷 ${esc(p.industry)}</span><span>⏱ ${p.hours}h</span><span>💰 ${esc(p.price.split(' ')[0])}+</span></div>
  </a>`;
}

function renderProjects() {
  const B = makeBuilder();
  const P = projectBuilds();
  const S = [];
  const inds = [...new Set(P.map((p) => p.industry))];
  S.push(B.sec({
    id: 'pj-hero', title: 'Projects', head: false, cls: 'lesson-hero', group: 'Projects',
    body: `<div class="reveal"><span class="eyebrow">Portfolio + freelancing · real client jaise projects</span>
      <h1 class="lh-title">${P.length} Practical Projects<br><span class="grad">jo aap client ko bech sakte ho</span></h1>
      <p class="lead">Har project mein: client ki kahani, final result, step-by-step plan, ready n8n workflow (copy → paste), test data, upgrade ideas aur client ko kitne mein bechna hai.</p>
      <div class="res-stats"><div><b>${P.filter((p) => p.level === 'Beginner').length}</b><small>🌱 Beginner</small></div><div><b>${P.filter((p) => p.level === 'Intermediate').length}</b><small>⚡ Intermediate</small></div><div><b>${P.filter((p) => p.level === 'Advanced').length}</b><small>🚀 Advanced</small></div><div><b>${inds.length}</b><small>industries</small></div></div></div>`,
  }));
  S.push(B.sec({
    id: 'all-projects', group: 'Projects', eyebrow: 'Level chuno', title: 'Saare projects',
    sub: 'Beginner se shuru karo. Har project ke saath likha hai kaunse din pehle complete hone chahiye.',
    body: `<div class="pj-filter reveal" data-pj-filter><button class="on" data-f="all">Sab</button>${LEVELS.map((l) => `<button data-f="${l}">${LV[l][0]} ${l}</button>`).join('')}</div>
      <div class="grid g3 pj-grid">${P.map(projectCard).join('')}</div>`,
  }));
  S.push(B.sec({
    id: 'how-to-sell', group: 'Projects', eyebrow: 'Freelancing', title: '💼 Project ko paise mein kaise badlein',
    body: `<div class="grid g4">${[['1️⃣', 'Banao', 'Project apne account mein banao aur 2 minute ka screen recording lo.'], ['2️⃣', 'Dikhao', 'LinkedIn / Instagram par video: "yeh kaam pehle 2 ghante leta tha, ab 0".'], ['3️⃣', 'Pitch', 'Har project page par ready 1-line pitch hai — local business ko WhatsApp karo.'], ['4️⃣', 'Retainer', 'Setup fee + monthly maintenance (₹1,000–5,000) — recurring income.']].map(([i, t, d]) => `<div class="card reveal"><span style="font-size:28px">${i}</span><h3>${t}</h3><p>${d}</p></div>`).join('')}</div>`,
  }));
  return layout({ title: `${P.length} Practical n8n Projects — ${cfg.courseName} | ${cfg.brand}`, desc: 'Real client jaise n8n + AI automation projects: ready workflow JSON, steps, test data aur pricing.', body: S.join('\n'), total: B.registry.length, drawerHtml: B.drawer(), active: 'projects', label: 'sections' });
}

function renderProject(slug) {
  const P = projectBuilds();
  const p = P.find((x) => x.slug === slug);
  if (!p) return null;
  const [ic, c] = LV[p.level];
  const B = makeBuilder();
  const S = [];
  const G = p.name;
  S.push(B.sec({
    id: 'pj-hero', title: p.name, head: false, cls: 'lesson-hero', group: G, style: `--c:${c}`,
    body: `<nav class="crumbs reveal"><a href="/">Home</a> / <a href="/projects">Projects</a> / <b>#${pad(p.no)}</b></nav>
      <div class="reveal"><span class="eyebrow">${ic} ${p.level} · ${esc(p.industry)} · ⏱ ${p.hours} ghante</span>
      <h1 class="lh-title">${esc(p.name)}</h1><p class="lead">${esc(p.tagline)}</p>${chips(p.tools)}
      <div class="hero-cta"><button type="button" class="btn btn-primary magnetic" data-copy-el="wf-p${p.no}">📋 Copy workflow</button><a class="btn btn-ghost" href="${p.url}" download>⬇ .json</a><a class="btn btn-ghost" href="#steps">▶ Steps</a></div></div>`,
  }));
  S.push(B.sec({
    id: 'story', group: G, eyebrow: 'Client ki kahani', title: 'Problem → Solution',
    body: `<div class="grid g2"><div class="panel reveal pj-prob"><h4>😩 Problem</h4><p>${esc(p.story)}</p></div><div class="panel reveal pj-sol"><h4>⚡ Aapka automation</h4><p>${esc(p.result)}</p></div></div>
      <div class="grid g2"><div class="panel reveal"><h4>💰 Client ko kitne mein</h4><p><b>${esc(p.price)}</b> <small>(andaaza — shehar aur scope ke hisaab se)</small></p></div><div class="panel reveal"><h4>🗣 1-line pitch</h4><p>“${esc(p.pitch)}”</p><button class="btn btn-link sm copy" data-copy="${esc(p.pitch)}">Copy pitch</button></div></div>
      <p class="hint reveal">📚 Pehle yeh din complete karo: ${p.days.map((d) => `<a href="/day/${d}">Day ${d} · ${esc(dayTitle[d])}</a>`).join(' · ')}</p>`,
  }));
  S.push(B.sec({
    id: 'steps', group: G, eyebrow: 'Build plan', title: 'Step-by-step kaise banayein',
    body: `<ol class="build">${p.steps.map(([t, d], i) => `<li class="reveal" style="--d:${i * 50}ms"><span class="b-num">${i + 1}</span><span class="b-ic">${iconFor(t)}</span><div><b>${esc(t)}</b><p>${esc(d)}</p></div></li>`).join('')}</ol>`,
  }));
  const blk = { ...p, day: `p${p.no}`, what: p.result, flow: p.flow.map(([n, t]) => [labelFor(t), n]), setup: p.spec.setup, test: p.spec.test, sample: p.spec.sample, prompts: [] };
  S.push(B.sec({ id: 'workflow', group: G, eyebrow: 'Ready workflow', title: 'Copy → n8n mein paste → chalao', body: buildBlock(blk, c).replace(/⚡ Day p\d+ build/, `⚡ Project ${p.no}`) }));
  S.push(B.sec({
    id: 'level-up', group: G, eyebrow: 'Level up', title: '🚀 Isko aur advanced banao',
    sub: 'Client ko "Version 2" bechne ke ideas — har ek extra paisa hai.',
    body: `<div class="list-x">${p.extend.map((x, i) => `<div class="li good reveal" style="--d:${i * 60}ms"><span>★</span>${esc(x)}</div>`).join('')}</div>
      <nav class="lesson-next reveal">${p.no > 1 ? `<a class="btn btn-ghost" href="/projects/${P[p.no - 2].slug}">← ${esc(P[p.no - 2].name)}</a>` : '<span></span>'}<a class="btn btn-ghost" href="/projects">Saare projects</a>${p.no < P.length ? `<a class="btn btn-primary" href="/projects/${P[p.no].slug}">Next: ${esc(P[p.no].name)} →</a>` : '<span></span>'}</nav>`,
  }));
  return layout({ title: `${p.name} — n8n Project | ${cfg.brand}`, desc: p.tagline, body: S.join('\n'), total: B.registry.length, drawerHtml: B.drawer(), active: 'projects', label: 'sections' });
}

function renderTemplates() {
  const { builds } = require('../buildlib');
  const { bizBuilds, INDUSTRIES } = require('../bizlib');
  const rows = [
    ...Object.values(builds()).map((b) => ({ kind: 'Lesson', t: b.name, d: b.what, url: b.url, page: `/day/${b.day}`, tag: `Day ${b.day}`, nodes: b.json.nodes })),
    ...projectBuilds().map((p) => ({ kind: 'Project', t: p.name, d: p.tagline, url: p.url, page: `/projects/${p.slug}`, tag: p.level, nodes: p.json.nodes })),
    ...INDUSTRIES.map((ind) => { const b = bizBuilds()[ind.slug]; return { kind: 'Business', t: b.json.name.replace('Business — ', ''), d: `${ind.name} ka Level 1 lead capture system`, url: b.url, page: `/business/${ind.slug}`, tag: ind.name, nodes: b.json.nodes }; }),
  ];
  const caps = (nodes) => {
    const t = nodes.map((n) => n.type).join(' ');
    return [[/langchain/, 'AI'], [/googleSheets/, 'Sheets'], [/telegram/i, 'Telegram'], [/gmail/i, 'Email'], [/webhook|formTrigger/, 'Form/Webhook'], [/schedule/i, 'Schedule'], [/slack/, 'Slack'], [/whatsApp/, 'WhatsApp']].filter(([re]) => re.test(t)).map((x) => x[1]);
  };
  const B = makeBuilder();
  const S = [];
  const allCaps = ['AI', 'Sheets', 'Telegram', 'Email', 'Form/Webhook', 'Schedule', 'Slack', 'WhatsApp'];
  S.push(B.sec({
    id: 'tpl-hero', title: 'Templates', head: false, cls: 'lesson-hero', group: 'Templates',
    body: `<div class="reveal"><span class="eyebrow">Copy → paste → automation ready</span>
      <h1 class="lh-title">${rows.length} Ready n8n Templates<br><span class="grad">lessons + projects + business</span></h1>
      <p class="lead">Koi bhi template copy karo, n8n canvas par <kbd>Ctrl</kbd>+<kbd>V</kbd> — poora workflow aa jayega. Setup Note (peela sticky) mein likha hai kya connect karna hai.</p>
      <div class="hero-cta"><a class="btn btn-primary" href="/workflows/n8n-course-all-workflows.zip" download>⬇ Saare templates (ZIP)</a></div></div>`,
  }));
  S.push(B.sec({
    id: 'tpl-list', group: 'Templates', eyebrow: 'Filter karo', title: 'Template library',
    body: `<div class="tpl-bar reveal"><input type="search" class="search" placeholder="🔍 Template dhoondho… (lead, invoice, AI, telegram)" data-tpl-q><div class="pj-filter" data-tpl-kind><button class="on" data-f="all">Sab (${rows.length})</button>${['Lesson', 'Project', 'Business'].map((k) => `<button data-f="${k}">${k} (${rows.filter((r) => r.kind === k).length})</button>`).join('')}</div><div class="pj-filter sm" data-tpl-cap><button class="on" data-f="all">Sab tools</button>${allCaps.map((c) => `<button data-f="${c}">${c}</button>`).join('')}</div></div>
      <div class="grid g3 tpl-grid">${rows.map((r, i) => { const cp = caps(r.nodes); return `<div class="card tpl-card reveal" data-kind="${r.kind}" data-caps="${cp.join(',')}" data-q="${esc(`${r.t} ${r.d} ${r.tag} ${cp.join(' ')}`.toLowerCase())}" style="--d:${(i % 6) * 40}ms"><div class="pj-top"><span class="pj-no">${esc(r.kind)} · ${esc(r.tag)}</span><span class="pj-lv">${r.nodes.length - 1} nodes</span></div><h3><a href="${r.page}">${esc(r.t)}</a></h3><p>${esc(r.d)}</p><div class="tpl-caps">${cp.map((c) => `<span>${c}</span>`).join('')}</div><div class="tpl-act"><button class="btn btn-primary sm" data-copy-url="${r.url}">📋 Copy</button><a class="btn btn-ghost sm" href="${r.url}" download>⬇ .json</a><a class="btn btn-link sm" href="${r.page}">Details →</a></div></div>`; }).join('')}</div>
      <p class="tpl-empty" data-tpl-empty hidden>Kuch nahi mila — filter hatao ya doosra shabd try karo.</p>`,
  }));
  return layout({ title: `${rows.length} n8n Templates — ${cfg.brand}`, desc: 'Ready-to-import n8n workflow templates: lead capture, AI agents, invoices, reports, bots.', body: S.join('\n'), total: B.registry.length, drawerHtml: B.drawer(), active: 'templates', label: 'sections' });
}

module.exports = { renderProjects, renderProject, renderTemplates };
