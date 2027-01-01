// ============================================================
//  SEARCH INDEX — Ctrl+K palette (/search.json)
//  Din, Class Mode, nodes, projects, templates, pages — sab ek jagah
// ============================================================
const { days } = require('./curriculum');
const { nodes } = require('./nodes');
const LESSONS = { ...require('./lessons'), ...require('./lessons2') };

function searchIndex() {
  const out = [];
  const add = (i, t, s, u, k, extra = '') => out.push({ i, t, s, u, k, q: `${t} ${s} ${extra}`.toLowerCase() });
  [
    ['🏠', 'Home', 'Course overview, curriculum, pricing', '/'],
    ['🧰', 'Day 0 Setup', 'n8n account, Google, Telegram, OpenAI setup', '/setup'],
    ['🚀', 'Projects', '15 practical real-client projects', '/projects'],
    ['🧩', 'Templates library', 'Saare ready n8n workflows — copy & paste', '/templates'],
    ['🧱', 'Nodes library', '100+ nodes Hinglish mein', '/nodes'],
    ['📦', 'Resources', 'Workflows, prompts, downloads', '/resources'],
    ['📝', 'Cheat sheets', 'Expressions, shortcuts, playground', '/cheatsheets'],
    ['💼', 'Business Track', '10 industries ke AI agents', '/business'],
    ['🎮', 'Mera progress', 'XP, level, badges', '/progress'],
    ['🏟️', 'Revision Arena', 'Mixed quiz revision', '/arena'],
    ['📚', 'Library', 'Docs aur reading topic-wise', '/library'],
    ['📖', 'Docs Hub', 'Official n8n docs links', '/docs'],
  ].forEach(([i, t, s, u]) => add(i, t, s, u, 'Page'));
  days.forEach((d) => {
    const L = LESSONS[d.day] || {};
    add('📘', `Day ${d.day}: ${d.title}`, d.topics.slice(0, 3).join(' · '), `/day/${d.day}`, 'Lesson', `${d.tools.join(' ')} ${d.topics.join(' ')} ${(L.mistakes || []).join(' ')}`);
    add('🎬', `Class Mode — Day ${d.day}`, `${d.title} (teacher slides)`, `/day/${d.day}/class`, 'Class', 'teach padhana slides projector');
  });
  nodes.forEach((n) => add('🧱', n.name, n.desc, `/nodes#${n.id}`, 'Node', `${n.category} ${n.use}`));
  try {
    const { PROJECTS } = require('./projects');
    PROJECTS.forEach((p) => add('🚀', p.name, p.tagline, `/projects/${p.slug}`, 'Project', `${p.industry} ${p.level} ${p.tools.join(' ')}`));
  } catch { /* projects module optional */ }
  return out;
}

module.exports = { searchIndex };
