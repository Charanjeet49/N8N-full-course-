// ============================================================
//  SITE — saare pages ek jagah (server + static build dono yahi use karte hain)
// ============================================================
const PAGES = () => {
  const { render } = require('./render');
  const { renderLesson } = require('./pages/lesson');
  const { renderNodes } = require('./pages/nodes');
  const { renderDocs } = require('./pages/docs');
  const { renderResources } = require('./pages/resources');
  const { renderSetup } = require('./pages/setup');
  const { renderCheatsheets } = require('./pages/cheatsheets');
  const { renderClass } = require('./classmode');
  const { renderProjects, renderProject, renderTemplates } = require('./pages/projects');
  const { PROJECTS } = require('./projects');
  const { renderProgress } = require('./pages/progress');
  const { renderBusiness, renderIndustry } = require('./pages/business');
  const { INDUSTRIES } = require('./bizlib');
  const { renderArena } = require('./pages/arena');
  const { renderLibrary } = require('./pages/library');
  const { renderLeaderboard } = require('./pages/leaderboard');
  const { totalDays } = require('./config');
  const map = { '/': render, '/nodes': renderNodes, '/docs': renderDocs, '/resources': renderResources, '/setup': renderSetup, '/cheatsheets': renderCheatsheets, '/progress': renderProgress, '/business': renderBusiness, '/arena': renderArena, '/library': renderLibrary, '/leaderboard': renderLeaderboard, '/projects': renderProjects, '/templates': renderTemplates };
  for (const p of PROJECTS) map[`/projects/${p.slug}`] = () => renderProject(p.slug);
  for (const ind of INDUSTRIES) map[`/business/${ind.slug}`] = () => renderIndustry(ind.slug);
  for (let d = 1; d <= totalDays; d++) { map[`/day/${d}`] = () => renderLesson(d); map[`/day/${d}/class`] = () => renderClass(d); }
  return map;
};

function renderAll() {
  const out = {};
  for (const [route, fn] of Object.entries(PAGES())) out[route] = fn();
  return out;
}

module.exports = { renderAll };
