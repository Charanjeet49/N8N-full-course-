// ============================================================
//  CONTENT BUILD — engine/ (25 din, Class Mode, projects...) ko Next.js app ke liye
//  .content/<course>/ mein JSON banata hai. `npm run build` se pehle khud chalta hai.
//    pages/<route>.json  → { kind: 'embed' | 'full', title, desc, html }
//    meta.json           → course overview (modules, days, projects) dashboard ke liye
//    search.json         → Ctrl+K search index
// ============================================================
process.env.N8N_EMBED = '1';
const fs = require('fs');
const path = require('path');

const COURSE = 'n8n';
const root = path.join(__dirname, '..');
const out = path.join(root, '.content', COURSE);
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'pages'), { recursive: true });

const { renderAll } = require('../engine/site');
const { searchIndex } = require('../engine/search');
const cfg = require('../engine/config');
const { modules, days } = require('../engine/curriculum');
const { builds } = require('../engine/buildlib');
const { PROJECTS } = require('../engine/projects');

const routeFile = (r) => (r === '/' ? '_home' : r.slice(1).replace(/\//g, '__')) + '.json';

const pages = renderAll();
let n = 0;
for (const [route, html] of Object.entries(pages)) {
  let page;
  if (html.trimStart().startsWith('{')) page = JSON.parse(html);
  else {
    const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
    page = { kind: 'full', title, desc: '', html };
  }
  fs.writeFileSync(path.join(out, 'pages', routeFile(route)), JSON.stringify(page));
  n++;
}

const B = builds();
const meta = {
  slug: COURSE,
  title: cfg.courseName,
  tagline: cfg.tagline,
  brand: cfg.brand,
  totalDays: cfg.totalDays,
  hoursPerClass: cfg.hoursPerClass,
  classTime: cfg.classTime,
  classDays: cfg.classDays,
  pricing: cfg.pricing,
  contact: cfg.contact,
  instructor: cfg.instructor,
  modules: modules.map((m) => ({ id: m.id, no: m.no, icon: m.icon, color: m.color, title: m.title, days: m.days, summary: m.summary, outcomes: m.outcomes })),
  days: days.map((d) => ({ day: d.day, module: d.module, title: d.title, hook: d.hook, topics: d.topics, build: B[d.day] ? B[d.day].name : '' })),
  projects: PROJECTS.map((p, i) => ({ slug: p.slug, no: i + 1, name: p.name, level: p.level, industry: p.industry, hours: p.hours, days: p.days, tagline: p.tagline, result: p.result, price: p.price, tools: p.tools })),
  routes: Object.keys(pages),
};
fs.writeFileSync(path.join(out, 'meta.json'), JSON.stringify(meta));
fs.writeFileSync(path.join(out, 'search.json'), JSON.stringify(searchIndex()));
console.log(`✅ content: ${n} pages → .content/${COURSE}/`);
