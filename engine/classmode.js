// ============================================================
//  CLASS MODE — /day/:n/class
//  Projector-friendly, ek screen = ek step. Teacher bas "Next" dabata hai.
//  Saara data existing content se aata hai (builds + deep + lessons) —
//  isliye naya din add karo to Class Mode apne aap ban jaata hai.
// ============================================================
const cfg = require('./config');
const { modules, days } = require('./curriculum');
const LESSONS = { ...require('./lessons'), ...require('./lessons2') };
const { esc, pad, iconFor } = require('./kit');
const { EXAMPLES } = require('./explain');
const { builds } = require('./buildlib');
const { CREDS } = require('./wf');
const { DEEP } = require('./deep');
const { shotFor } = require('./shots');
const { challenges } = require('./student');

const modById = Object.fromEntries(modules.map((m) => [m.id, m]));

// n8n node type → UI mein dikhne wala naam (teacher ko yahi dhoondhna hai "+" menu mein)
const TYPE_LABEL = {
  scheduleTrigger: 'Schedule Trigger', manualTrigger: 'Manual Trigger', formTrigger: 'n8n Form Trigger', webhook: 'Webhook',
  telegramTrigger: 'Telegram Trigger', gmailTrigger: 'Gmail Trigger', chatTrigger: 'Chat Trigger', rssFeedReadTrigger: 'RSS Feed Trigger',
  errorTrigger: 'Error Trigger', httpRequest: 'HTTP Request', set: 'Edit Fields (Set)', code: 'Code', if: 'If', switch: 'Switch',
  gmail: 'Gmail', googleSheets: 'Google Sheets', telegram: 'Telegram', slack: 'Slack', extractFromFile: 'Extract from File',
  convertToFile: 'Convert to File', respondToWebhook: 'Respond to Webhook', googleCalendar: 'Google Calendar', supabase: 'Supabase',
  rssFeedRead: 'RSS Read', wait: 'Wait', limit: 'Limit', whatsApp: 'WhatsApp Business Cloud', github: 'GitHub', n8n: 'n8n (API)',
  linkedIn: 'LinkedIn', googleDrive: 'Google Drive', merge: 'Merge', filter: 'Filter', splitOut: 'Split Out', aggregate: 'Aggregate',
  agent: 'AI Agent', lmChatOpenAi: 'OpenAI Chat Model', memoryBufferWindow: 'Simple Memory', toolCalculator: 'Calculator (tool)',
  googleSheetsTool: 'Google Sheets Tool', googleCalendarTool: 'Google Calendar Tool', chainLlm: 'Basic LLM Chain',
  textClassifier: 'Text Classifier', informationExtractor: 'Information Extractor', vectorStoreInMemory: 'Simple Vector Store',
  embeddingsOpenAi: 'Embeddings OpenAI', documentDefaultDataLoader: 'Default Data Loader', textSplitterRecursiveCharacterTextSplitter: 'Recursive Text Splitter',
  toolVectorStore: 'Vector Store Tool', sentimentAnalysis: 'Sentiment Analysis', html: 'HTML', markdown: 'Markdown', noOp: 'No Operation',
};
const shortType = (t) => t.split('.').pop();
const labelFor = (t) => TYPE_LABEL[shortType(t)] || shortType(t).replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());

// Node type ke hisaab se "error aaye to" fix — class mein atakne se bachane ke liye
function fixFor(type, cred) {
  const t = shortType(type);
  const out = [];
  if (cred) out.push(`Node par laal ⚠️ dikhe → node kholo → Credential → "${cred}" connect karo.`);
  if (/webhook|formTrigger|chatTrigger/.test(t)) out.push('Test karte waqt "Test URL" use karo aur pehle "Listen for test event" dabao. Production URL sirf Active workflow par chalta hai.');
  if (/scheduleTrigger/.test(t)) out.push('Time par nahi chala? Workflow "Active" hai aur Settings → Timezone = Asia/Kolkata check karo.');
  if (/googleSheets/.test(t)) out.push('"Sheet not found"? Sheet ID aur tab ka naam (capital/small bhi) check karo. Pehli row mein headers zaroori.');
  if (/lmChat|agent|chainLlm|textClassifier|informationExtractor|embeddings/.test(t)) out.push('401 = API key galat. 429 = credit khatam / bahut fast requests. OpenAI billing check karo.');
  if (/^code$/.test(t)) out.push('Code error? Har item ke liye `return items` ya `return [{ json: {...} }]` format check karo.');
  if (/^if$|switch|filter/.test(t)) out.push('Galat branch mein ja raha hai? Left value ka type (string/number) aur condition dobara check karo.');
  if (/httpRequest/.test(t)) out.push('HTTP error? URL browser mein kholke check karo. 4xx = request galat, 5xx = server ki dikkat (retry on).');
  if (/gmail|telegram|slack/.test(t) && !cred) out.push('Message nahi gaya? Chat ID / email address sahi hai aur account connect hai?');
  return out.slice(0, 2);
}

// Raw n8n parameters → aasaan "Setting : Value" rows (jo class mein type karna hai)
const human = (k) => k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase()).replace(/ Id\b/, ' ID');
const val = (v) => (typeof v === 'string' ? v.replace(/^=/, '') : Array.isArray(v) && v.every((x) => typeof x !== 'object') ? v.join(', ') : JSON.stringify(v));
function settingsRows(params = {}) {
  const rows = [];
  for (const [k, v] of Object.entries(params)) {
    if (v == null || k === 'options' || k === 'additionalFields') { if (v && Object.keys(v).length) Object.entries(v).forEach(([a, b]) => rows.push([human(a), val(b)])); continue; }
    if (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length) continue;
    if (v && v.__rl) { rows.push([human(k), String(v.value)]); continue; }
    if (k === 'assignments' && v.assignments) { v.assignments.forEach((a) => rows.push([`Field: ${a.name}`, val(a.value)])); continue; }
    if (k === 'formFields' && v.values) { rows.push(['Form fields', v.values.map((f) => `${f.fieldLabel}${f.fieldType && f.fieldType !== 'text' ? ` (${f.fieldType})` : ''}${f.requiredField ? '*' : ''}`).join(', ')]); continue; }
    if (k === 'columns' && v.mappingMode) {
      if (v.mappingMode === 'autoMapInputData') rows.push(['Columns', 'Map Automatically (headers = field names)']);
      else Object.entries(v.value || {}).forEach(([a, b]) => rows.push([`Column: ${a}`, val(b)]));
      continue;
    }
    if (k === 'jsCode') { rows.push(['JavaScript code', v]); continue; }
    rows.push([human(k), val(v)]);
  }
  return rows.slice(0, 9);
}

// Slide shell
const slide = (kind, title, body, { note = '', eyebrow = '' } = {}) => `<section class="cm-slide cm-${kind}" data-title="${esc(title)}">
  <div class="cm-in">${eyebrow ? `<span class="cm-eye">${eyebrow}</span>` : ''}<h2 class="cm-h">${title}</h2>${body}</div>
  ${note ? `<aside class="cm-note"><b>🗣 Bolo / dhyaan do</b><p>${note}</p></aside>` : ''}
</section>`;

function classSlides(n) {
  const d = days.find((x) => x.day === n);
  const L = LESSONS[n]; const E = EXAMPLES[n]; const D = DEEP[n]; const TB = builds()[n];
  if (!d || !L || !TB) return null;
  const m = modById[d.module];
  const S = [];

  // 1 — Intro
  const canvas = shotFor(n, 'canvas');
  S.push(slide('intro', `${esc(TB.name)}`, `
    <p class="cm-lead">${esc(TB.what)}</p>
    <div class="cm-flow">${TB.flow.map(([a, b], i) => `<div class="cm-fn" style="--i:${i}"><span>${iconFor(a)}</span><b>${esc(a)}</b><small>${esc(b)}</small></div>`).join('<i class="cm-arrow">→</i>')}</div>
    ${canvas ? `<figure class="cm-shot"><img src="${canvas}" alt="Final workflow in n8n"><figcaption>📸 Class ke end tak n8n mein yeh ban jayega</figcaption></figure>` : ''}`,
  { eyebrow: `Day ${pad(n)} · Module ${m.no} · ${cfg.hoursPerClass} ghante`, note: `Shuru mein hi final result dikhao: "Aaj class ke end tak aapka yeh automation chal raha hoga." ${esc(d.hook)}` }));

  // 2 — Class se pehle checklist + backup workflow
  const checks = [
    ...TB.creds.map((c) => `Account connect: <b>${esc(c)}</b>`),
    ...(TB.setup || []).map((s) => esc(s)),
    'n8n khula hai aur naya blank workflow ready hai',
  ];
  S.push(slide('prep', '✅ Class se pehle — 5 minute', `
    <ul class="cm-checks" data-cm-checks="${n}">${checks.map((c, i) => `<li><label><input type="checkbox" data-k="${i}"><span>${c}</span></label></li>`).join('')}</ul>
    <div class="cm-backup"><div><b>🛟 Backup plan</b><p>Live build kahin atak jaye to ready workflow paste kar do: n8n canvas par click → <kbd>Ctrl</kbd>+<kbd>V</kbd>. Class kabhi nahi rukegi.</p></div>
      <div class="cm-btns"><button class="cm-btn pri" data-cm-copy="wf-${n}">📋 Copy poora workflow</button><a class="cm-btn" href="${TB.url}" download>⬇ .json</a></div></div>
    <script type="application/json" id="wf-${n}">${TB.jsonText.replace(/</g, '\\u003c')}</script>`,
  { eyebrow: 'Teacher checklist', note: 'Yeh slide class shuru hone se pehle akele mein dekho. Ticks isi browser mein save rehte hain.' }));

  // 3 — 1 minute mein samjhao (kahani)
  const quick = D ? D.concepts.slice(0, 3).map((c) => [c.t, c.yaad]) : L.concepts.slice(0, 3).map(([t, , a]) => [t, a]);
  S.push(slide('story', `🪄 ${esc(E.story.t)}`, `
    <ol class="cm-story">${E.story.s.map(([em, scene, map], i) => `<li style="--i:${i}"><span>${em}</span><b>${esc(scene)}</b><small>= ${esc(map)}</small></li>`).join('')}</ol>
    <div class="cm-quick">${quick.map(([t, y]) => `<div><b>${esc(t)}</b><span>${esc(y)}</span></div>`).join('')}</div>`,
  { eyebrow: '1 minute mein samjhao', note: `Pehle kahani, phir n8n. Ek line: "${esc(E.concept.k.replace(/^"|"$/g, ''))}"` }));

  // 4.. — Har node ek slide
  const wfNodes = TB.json.nodes.filter((x) => !/stickyNote/.test(x.type));
  const used = new Set();
  const norm = (x) => x.toLowerCase().replace(/^n8n /, '').replace(/ \(.*\)/, '').trim();
  const matchDeep = (type) => {
    if (!D) return null;
    const w = norm(labelFor(type)).split(' ');
    const k = D.nodes.findIndex((dn, i) => { const x = norm(dn.n); return !used.has(i) && x.startsWith(w[0]) && (!w[1] || x.includes(w[1])); });
    if (k < 0) return null;
    used.add(k); return { dn: D.nodes[k], i: k };
  };
  const traceBy = Object.fromEntries((D ? D.trace : []).map(([nm, note, data]) => [nm, { note, data }]));
  wfNodes.forEach((nd, i) => {
    const deep = matchDeep(nd.type);
    const tr = traceBy[nd.name];
    const credLabel = CREDS[nd.type] || '';
    const rows = deep ? deep.dn.s.map(([a, what, v]) => [a, v, what]) : settingsRows(nd.parameters).map(([a, v]) => [a, v, '']);
    const shot = deep ? shotFor(n, 'node', deep.i) : null;
    const fixes = fixFor(nd.type, credLabel);
    const isSub = /langchain\.(lmChat|memory|tool|embeddings|document|textSplitter|vectorStore)/.test(nd.type) && !/agent/.test(nd.type);
    S.push(slide('step', `${iconFor(labelFor(nd.type))} ${esc(nd.name)}`, `
      <p class="cm-add">➕ Add node: <b>${esc(labelFor(nd.type))}</b>${isSub ? ' <em>(AI Agent ke neeche wale + se jodo)</em>' : ''}</p>
      <div class="cm-grid ${shot ? '' : 'one'}">
        <div class="cm-set"><h4>⌨️ Yeh settings bharo</h4><table>${rows.map(([a, v, what]) => `<tr><th>${esc(a)}${what ? `<small>${esc(what)}</small>` : ''}</th><td><code>${esc(String(v).length > 260 ? String(v).slice(0, 260) + '…' : v)}</code><button class="cm-cp" data-cm-text="${esc(v)}" title="Copy">⧉</button></td></tr>`).join('') || '<tr><td>Default settings theek hain — kuch badalna nahi.</td></tr>'}</table></div>
        ${shot ? `<figure class="cm-shot sm"><img src="${shot}" alt="${esc(nd.name)} settings in n8n" loading="lazy"><figcaption>📸 Asli n8n screen</figcaption></figure>` : ''}
      </div>
      <div class="cm-foot">
        ${tr ? `<details class="cm-out"><summary>👀 Is step ke baad output (press O)</summary><pre>${esc(JSON.stringify(tr.data, null, 2))}</pre></details>` : ''}
        ${fixes.length ? `<div class="cm-fix"><b>🧯 Error aaye to</b>${fixes.map((f) => `<p>${esc(f)}</p>`).join('')}</div>` : ''}
      </div>`,
    { eyebrow: `Step ${i + 1} / ${wfNodes.length}`, note: esc(tr ? tr.note : deep ? deep.dn.why : (L.steps[i] ? L.steps[i][1] : 'Node add karo, settings bharo, phir "Execute step" dabao.')) + ' <br>✅ Har step ke baad <b>Execute step</b> dabao aur output dikhao.' }));
  });

  // Test
  S.push(slide('test', '▶ Ab chalao aur test karo', `
    <ol class="cm-test">${(TB.test || []).map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
    ${TB.sample && TB.sample.json ? `<div class="cm-sample"><h4>📥 Test data <button class="cm-cp" data-cm-text="${esc(JSON.stringify(TB.sample.json, null, 2))}">⧉ Copy</button></h4><pre>${esc(JSON.stringify(TB.sample.json, null, 2))}</pre></div>` : ''}
    <p class="cm-win">🎉 Sab green? Upar <b>Active</b> toggle ON karo — ab yeh 24×7 apne aap chalega.</p>`,
  { eyebrow: 'Test', note: 'Kisi student se live data bharwao (form / message). Jab unka data sheet ya phone par aata hai — class ka "wow" moment wahi hai.' }));

  // Common mistakes
  S.push(slide('stuck', '🧯 Sabse common galtiyan', `
    <div class="cm-mist">${L.mistakes.slice(0, 4).map((x) => `<div><span>!</span>${esc(x)}</div>`).join('')}</div>
    <div class="cm-tips">${L.tips.slice(0, 3).map((x) => `<div><span>★</span>${esc(x)}</div>`).join('')}</div>`,
  { eyebrow: 'Atke to', note: L.teach.map(esc).join(' · ') }));

  // Quick check
  S.push(slide('quiz', '🎯 2 minute quick check', `
    <div class="cm-quiz">${L.quiz.slice(0, 3).map(([q, o, a, ex]) => `<div class="cm-q"><b>${esc(q)}</b><div>${o.map((x, k) => `<button data-ok="${k === a ? 1 : 0}">${String.fromCharCode(65 + k)}. ${esc(x)}</button>`).join('')}</div>${ex ? `<p>${esc(ex)}</p>` : ''}</div>`).join('')}</div>`,
  { eyebrow: 'Self-check', note: 'Class se jawab bulwao, phir option par click karke sahi jawab dikhao.' }));

  // Homework + next
  const next = days.find((x) => x.day === n + 1);
  const ch = challenges[n];
  S.push(slide('end', '🏁 Aaj ka kaam ho gaya!', `
    <div class="cm-end">
      <div><h4>📝 Homework</h4><p>${esc(d.homework)}</p></div>
      ${ch ? `<div><h4>🧩 Challenge</h4><p>${esc(ch[0])}</p></div>` : ''}
      <div><h4>🔗 Students ko yeh link bhejo</h4><p class="cm-link">${esc(cfg.publicUrl.replace(/^https?:\/\//, ''))}/day/${n}</p><button class="cm-btn" data-cm-share="/day/${n}">📋 Link copy karo</button></div>
      ${next ? `<div><h4>➡ Agli class: Day ${next.day}</h4><p>${esc(next.title)}</p></div>` : ''}
    </div>`,
  { eyebrow: 'Wrap-up', note: 'Notes PDF aur quiz ke liye students ko lesson link bhejo. Sab wahan hai.' }));

  return { d, m, TB, slides: S };
}

function renderClass(n) {
  const C = classSlides(n);
  if (!C) return null;
  const { d, m, slides } = C;
  return `<!doctype html>
<html lang="hi-Latn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Class Mode · Day ${n}: ${esc(d.title)} | ${esc(cfg.brand)}</title>
<meta name="robots" content="noindex"><link rel="icon" href="${esc(cfg.favicon)}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/class.css">
<style>:root{--pri:${cfg.brandColors.primary};--acc:${cfg.brandColors.accent};--mc:${m.color}}</style>
</head><body class="cm">
<header class="cm-top">
  <a href="/day/${n}" class="cm-x" title="Lesson par wapas (Esc)">✕</a>
  <img src="${esc(cfg.logo)}" alt="${esc(cfg.brand)}" class="cm-logo">
  <div class="cm-t"><small>Day ${pad(n)} · Class Mode</small><b>${esc(d.title)}</b></div>
  <div class="cm-tools">
    <span class="cm-count"><b data-cm-i>1</b>/<span>${slides.length}</span></span>
    <button data-cm-notes title="Teacher notes (N)">🗣 Notes</button>
    <button data-cm-theme title="Light/Dark (T)">🌓</button>
    <button data-cm-full title="Fullscreen (F)">⛶</button>
  </div>
  <div class="cm-bar"><i data-cm-bar></i></div>
</header>
<main class="cm-stage">${slides.join('\n')}</main>
<nav class="cm-nav">
  <button class="cm-prev" data-cm-prev aria-label="Previous">←</button>
  <div class="cm-dots">${slides.map((_, i) => `<button data-cm-go="${i}" aria-label="Slide ${i + 1}"></button>`).join('')}</div>
  <button class="cm-next" data-cm-next aria-label="Next">Next →</button>
</nav>
<div class="cm-help">← → chalo · F fullscreen · N notes · O output · T theme</div>
<div class="cm-toast" id="cmToast"></div>
<script src="/js/class.js" defer></script>
</body></html>`;
}

module.exports = { renderClass, classSlides, labelFor };
