// ============================================================
//  1-PAGE CHEAT SHEET — har din ka ek A4 page (print karke class mein do)
//  scripts/pdf.js → public/pdf/day-XX-cheatsheet.pdf
// ============================================================
const cfg = require('./config');
const { modules, days } = require('./curriculum');
const LESSONS = { ...require('./lessons'), ...require('./lessons2') };
const { esc, pad, iconFor } = require('./kit');
const { builds } = require('./buildlib');
const { DEEP } = require('./deep');
const { EXAMPLES } = require('./explain');

const modById = Object.fromEntries(modules.map((m) => [m.id, m]));
const BASE = (cfg.publicUrl || '').replace(/\/$/, '');
const cut = (s, n) => { s = String(s); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

function renderCheatsheet(n) {
  const d = days.find((x) => x.day === n); const L = LESSONS[n]; const TB = builds()[n]; const D = DEEP[n]; const E = EXAMPLES[n];
  if (!d || !L || !TB) return null;
  const m = modById[d.module];
  const yaad = D ? D.concepts.slice(0, 4).map((c) => [c.t, c.yaad]) : L.concepts.slice(0, 4).map(([t, , a]) => [t, a]);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Day ${pad(n)} Cheat Sheet — ${esc(d.title)}</title>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
<style>
@page { size: A4; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: 'Plus Jakarta Sans', sans-serif; color: #17153a; width: 210mm; height: 297mm; padding: 11mm 12mm 9mm; font-size: 9.6pt; line-height: 1.38; -webkit-print-color-adjust: exact; print-color-adjust: exact; display: flex; flex-direction: column; gap: 3.2mm; overflow: hidden; }
.top { display: flex; align-items: center; gap: 10px; border-bottom: 2.5px solid ${m.color}; padding-bottom: 3mm; }
.top img { height: 30px; }
.top .t { flex: 1; }
.top small { display: block; font-size: 7.8pt; letter-spacing: .12em; text-transform: uppercase; color: ${m.color}; font-weight: 800; }
.top h1 { font-size: 16pt; line-height: 1.15; letter-spacing: -.01em; }
.top .day { font: 800 24pt 'JetBrains Mono', monospace; color: ${m.color}; }
.build { background: #f5f3ff; border-radius: 10px; padding: 3mm 4mm; }
.build b.n { font-size: 11pt; }
.build p { color: #4a4868; font-size: 8.8pt; margin-top: 1mm; }
.flow { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; margin-top: 2mm; }
.flow span { background: #fff; border: 1.2px solid ${m.color}55; border-radius: 8px; padding: 2px 7px; font-size: 8.4pt; font-weight: 700; }
.flow i { font-style: normal; color: ${m.color}; font-weight: 800; }
.cols { display: grid; grid-template-columns: 1.25fr 1fr; gap: 4mm; flex: 1; min-height: 0; }
h3 { font-size: 9.6pt; text-transform: uppercase; letter-spacing: .08em; color: ${m.color}; margin-bottom: 1.6mm; }
.box { border: 1px solid #e4e2f0; border-radius: 10px; padding: 3mm 3.4mm; margin-bottom: 3mm; }
ol.steps { list-style: none; counter-reset: s; }
ol.steps li { counter-increment: s; position: relative; padding: 0 0 2mm 7mm; }
ol.steps li::before { content: counter(s); position: absolute; left: 0; top: 0; width: 5mm; height: 5mm; border-radius: 50%; background: ${m.color}; color: #fff; font-size: 7.5pt; font-weight: 800; display: grid; place-items: center; }
ol.steps b { display: block; }
ol.steps code, .snip { font-family: 'JetBrains Mono', monospace; font-size: 7.8pt; color: #3b2a8a; word-break: break-word; }
.snip { display: block; background: #f7f6fc; border-radius: 6px; padding: 2mm; white-space: pre-wrap; max-height: 30mm; overflow: hidden; }
ul.dots { list-style: none; }
ul.dots li { padding-left: 4.4mm; position: relative; margin-bottom: 1.4mm; }
ul.dots li::before { content: '•'; position: absolute; left: 0; color: ${m.color}; font-weight: 800; }
ul.bad li::before { content: '✗'; color: #dc2626; }
.yaad li b { display: block; }
.yaad li span { color: #4a4868; }
.hw { background: #ecfdf5; border-color: #a7f3d0; }
.foot { display: flex; justify-content: space-between; font-size: 7.8pt; color: #6b6985; border-top: 1px solid #e4e2f0; padding-top: 2mm; }
.story { font-size: 8.6pt; color: #4a4868; }
</style></head><body>
<header class="top"><img src="${esc(cfg.logo)}" alt=""><div class="t"><small>Module ${m.no} · ${esc(m.title)} · 1-page cheat sheet</small><h1>${esc(d.title)}</h1></div><span class="day">D${pad(n)}</span></header>
<section class="build"><b class="n">⚡ Aaj ka build: ${esc(TB.name)}</b><p>${esc(cut(TB.what, 220))}</p>
<div class="flow">${TB.flow.map(([a, b]) => `<span>${iconFor(a)} ${esc(a)}</span>`).join('<i>→</i>')}</div></section>
<div class="cols">
  <div>
    <div class="box"><h3>▶ Step-by-step</h3><ol class="steps">${L.steps.map(([node, c]) => `<li><b>${esc(node)}</b><code>${esc(cut(c, 150))}</code></li>`).join('')}</ol></div>
    <div class="box"><h3>⌨️ Key snippet</h3><code class="snip">${esc(cut(L.snippet, 420))}</code></div>
  </div>
  <div>
    <div class="box yaad"><h3>🧠 Yaad rakho</h3><ul class="dots">${yaad.map(([t, y]) => `<li><b>${esc(t)}</b><span>${esc(cut(y, 110))}</span></li>`).join('')}</ul></div>
    <div class="box"><h3>⚠️ Common galtiyan</h3><ul class="dots bad">${L.mistakes.slice(0, 4).map((x) => `<li>${esc(cut(x, 120))}</li>`).join('')}</ul></div>
    <div class="box"><h3>🔑 Setup checklist</h3><ul class="dots">${[...TB.creds.map((c) => `Connect: ${c}`), ...(TB.setup || [])].slice(0, 4).map((x) => `<li>${esc(cut(x, 110))}</li>`).join('') || '<li>Koi setup nahi</li>'}</ul></div>
    <div class="box hw"><h3>📝 Homework</h3><p>${esc(cut(d.homework, 240))}</p></div>
  </div>
</div>
<p class="story">🪄 <b>${esc(E.story.t)}:</b> ${esc(cut(E.concept.k.replace(/^"|"$/g, ''), 160))}</p>
<footer class="foot"><span>${esc(cfg.brand)} · 📞 ${esc(cfg.contact.phone)}</span><span>Poora lesson + Class Mode: ${esc(BASE.replace(/^https?:\/\//, ''))}/day/${n}</span></footer>
</body></html>`;
}

module.exports = { renderCheatsheet };
