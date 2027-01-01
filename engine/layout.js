// ============================================================
//  LAYOUT — har page ka common shell (head, nav, drawer, footer)
// ============================================================
const cfg = require('./config');
const { esc } = require('./kit');

const NAV = [
  ['/day/1', 'Lessons', 'lesson'],
  ['/projects', 'Projects', 'projects'],
  ['/templates', 'Templates', 'templates'],
  ['/nodes', 'Nodes', 'nodes'],
  ['/business', 'Business', 'business'],
  ['/#pricing', 'Pricing', 'home'],
];

function brandStyle() {
  const b = cfg.brandColors;
  return `<style>:root{--pri:${b.primary};--pri2:${b.secondary};--acc:${b.accent};}</style>`;
}

function logo() {
  return cfg.logo
    ? `<a href="/" class="logo"><img src="${esc(cfg.logo)}" alt="${esc(cfg.brand)} logo" class="logo-img">${cfg.showBrandText ? `<span>${esc(cfg.brand)}</span>` : ''}</a>`
    : `<a href="/" class="logo"><span class="logo-mark">◆</span>${esc(cfg.brand)}</a>`;
}

function siteFooter() {
  return `<footer class="site-foot"><div class="wrap">
    <div class="foot">
      <div>${logo()}<p>${esc(cfg.courseName)} — ${esc(cfg.tagline)}.</p></div>
      <div><h4>Course</h4><a href="/#curriculum">Curriculum</a><a href="/day/1">Day-wise lessons</a><a href="/projects">🚀 Projects</a><a href="/templates">🧩 Templates</a><a href="/nodes">Nodes library</a><a href="/docs">Docs hub</a><a href="/setup">Day 0 setup</a><a href="/resources">Workflows &amp; prompts</a><a href="/cheatsheets">Cheat sheets</a><a href="/business">💼 Business Track</a><a href="/progress">🎮 Mera progress</a><a href="/leaderboard">🏆 Leaderboard</a><a href="/arena">🏟️ Revision Arena</a><a href="/library">📚 Library</a><a href="/day/1/class">🎬 Class Mode</a></div>
      <div><h4>Contact</h4><a href="tel:${esc(cfg.contact.phone.replace(/\s/g, ''))}">📞 ${esc(cfg.contact.phone)}</a><a href="mailto:${esc(cfg.contact.email)}">✉️ ${esc(cfg.contact.email)}</a><a href="https://wa.me/${esc(cfg.contact.whatsapp)}" target="_blank" rel="noopener">💬 WhatsApp</a></div>
      <div><h4>Enroll</h4><a href="/#pricing">Plans &amp; pricing</a><a href="/#enroll">Reserve seat</a><a href="/#faq">FAQ</a></div>
    </div>
    <p class="copy-r">© ${new Date().getFullYear()} ${esc(cfg.brand)}. n8n is a trademark of n8n GmbH; this course is independent and not affiliated with n8n GmbH.</p>
  </div></footer>`;
}

function layout({ title, desc, body, total, drawerHtml, active = 'home', schema = null, extraScript = '', footer = true, label = 'sections' }) {
  if (process.env.N8N_EMBED === '1') return JSON.stringify({ kind: 'embed', title, desc, active, total, label, html: embedBody({ body, total, drawerHtml, extraScript, label }) });
  return `<!doctype html>
<html lang="hi-Latn">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website">
<meta name="theme-color" content="${esc(cfg.brandColors.primary)}">
<link rel="icon" href="${esc(cfg.favicon)}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/style.css">
<script>document.documentElement.classList.add("js");try{if(localStorage.getItem("n8n_theme")==="dark")document.documentElement.classList.add("dark")}catch(e){}</script>
${brandStyle()}
${schema ? `<script type="application/ld+json">${JSON.stringify(schema)}</script>` : ''}
</head>
<body data-page="${active}">
<div id="preloader"><div class="pl-nodes"><i></i><i></i><i></i></div><small>Loading workflows…</small></div>
<div class="progress"><span id="progressBar"></span></div>
<canvas id="bgCanvas" aria-hidden="true"></canvas>
<div class="cursor-glow" aria-hidden="true"></div>
<header class="nav" id="nav">
  <div class="wrap nav-in">
    ${logo()}
    <nav class="nav-links" id="navLinks">${NAV.map(([h, t, p]) => `<a href="${h}" class="${p === active && p !== 'home' ? 'on' : ''}">${t}</a>`).join('')}</nav>
    <div class="nav-act">
      <button type="button" class="nav-search" data-search-open aria-label="Search (Ctrl+K)">🔍 <span>Search</span><kbd>Ctrl K</kbd></button>
      <button type="button" class="nav-ic" data-theme-toggle aria-label="Dark / light mode">🌙</button>
      <a href="/progress" class="xp-chip" id="xpChip" title="Mera progress: XP, level, badges"><span data-xp-icon>🐣</span><b data-xp-total>0</b><small>XP</small></a>
      <button class="btn btn-ghost sm" id="openIndex" aria-label="All sections">☰ <span class="hide-sm">${total} ${label}</span></button>
      <!--AUTH--><a href="/#enroll" class="btn btn-primary sm">Enroll</a><!--/AUTH-->
    </div>
  </div>
</header>
<aside class="drawer" id="drawer" aria-hidden="true"><div class="dr-in"><div class="dr-h"><b>Is page par · ${total} ${label}</b><button id="closeIndex" aria-label="Close">✕</button></div>
  <div class="dr-body"><div class="dr-g dr-pages"><h5>Pages</h5><a href="/"><span>🏠</span>Home / Brochure</a><a href="/day/1"><span>📘</span>Day-wise lessons (25)</a><a href="/projects"><span>🚀</span>Practical projects</a><a href="/templates"><span>🧩</span>Templates library</a><a href="/#curriculum"><span>🗺️</span>Curriculum</a><a href="/#faq"><span>❓</span>FAQ</a><a href="/nodes"><span>🧩</span>Nodes library (100)</a><a href="/docs"><span>📚</span>n8n Docs hub</a><a href="/setup"><span>🧰</span>Day 0 setup</a><a href="/resources"><span>📦</span>Workflows & prompts</a><a href="/cheatsheets"><span>📝</span>Cheat sheets + playground</a><a href="/business"><span>💼</span>Business Track (10 industries)</a><a href="/progress"><span>🎮</span>Mera progress (XP & badges)</a><a href="/leaderboard"><span>🏆</span>Leaderboard</a><a href="/arena"><span>🏟️</span>Revision Arena</a><a href="/library"><span>📚</span>Library (saare resources)</a><a href="/day/1/class"><span>🎬</span>Class Mode (teacher)</a></div>${drawerHtml}</div></div></aside>
<div class="sec-indicator" id="secIndicator"><b>01</b>/<span>${total}</span></div>
<main>
${body}
</main>
${footer ? siteFooter() : ''}
<a class="wa-float" href="https://wa.me/${esc(cfg.contact.whatsapp)}?text=${encodeURIComponent('Hi, mujhe n8n course ke baare mein jaankari chahiye')}" target="_blank" rel="noopener" aria-label="WhatsApp">💬</a>
<button class="to-top" id="toTop" aria-label="Back to top">↑</button>
<div class="toast" id="toast"></div>
<div class="sp" id="searchPal" role="dialog" aria-label="Search"><div class="sp-box"><div class="sp-in">🔍<input type="search" placeholder="Din, node, project, error… (jaise: webhook, day 9, sheets)" aria-label="Search"><kbd>Esc</kbd></div><div class="sp-list"></div><div class="sp-foot">↑ ↓ chuno · Enter kholo · Ctrl+K ya / se kabhi bhi kholo</div></div></div>
<script type="application/json" id="gameData">${JSON.stringify(require('./game').clientData()).replace(/</g, '\\u003c')}</script>
<script type="application/json" id="glossaryData">${JSON.stringify(require('./student').glossary).replace(/</g, '\\u003c')}</script>
<script>window.__WA__=${JSON.stringify(cfg.contact.whatsapp)};${extraScript}</script>
<script src="/js/main.js" defer></script>
</body>
</html>`;
}

// Next.js app ke andar embed: header/footer React se aate hain, yahan sirf page ka content + legacy JS ke zaroori elements.
function embedBody({ body, total, drawerHtml, extraScript, label }) {
  return `<div class="progress"><span id="progressBar"></span></div>
<div id="nav" hidden></div>
<div class="cbar"><button class="cbar-btn" id="openIndex" aria-label="All sections">☰ <span>${total} ${label}</span></button><a href="/progress" class="xp-chip" id="xpChip" title="Mera progress: XP, level, badges"><span data-xp-icon>🐣</span><b data-xp-total>0</b><small>XP</small></a></div>
<aside class="drawer" id="drawer" aria-hidden="true"><div class="dr-in"><div class="dr-h"><b>Is page par · ${total} ${label}</b><button id="closeIndex" aria-label="Close">✕</button></div>
  <div class="dr-body">${drawerHtml || ''}</div></div></aside>
<div class="sec-indicator" id="secIndicator"><b>01</b>/<span>${total}</span></div>
<main>
${body}
</main>
<a class="wa-float" href="https://wa.me/${esc(cfg.contact.whatsapp)}?text=${encodeURIComponent('Hi, mujhe n8n course ke baare mein jaankari chahiye')}" target="_blank" rel="noopener" aria-label="WhatsApp">💬</a>
<button class="to-top" id="toTop" aria-label="Back to top">↑</button>
<div class="toast" id="toast"></div>
<script type="application/json" id="gameData">${JSON.stringify(require('./game').clientData()).replace(/</g, '\\u003c')}</script>
<script type="application/json" id="glossaryData">${JSON.stringify(require('./student').glossary).replace(/</g, '\\u003c')}</script>
<script>window.__WA__=${JSON.stringify(cfg.contact.whatsapp)};${extraScript}</script>`;
}

module.exports = { layout, logo };
