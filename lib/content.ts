import 'server-only';
import fs from 'node:fs';
import path from 'node:path';

export type ContentPage = { kind: 'embed' | 'full'; title: string; desc?: string; active?: string; total?: number; label?: string; html: string };
export type CourseMeta = {
  slug: string; title: string; tagline: string; brand: string; totalDays: number; hoursPerClass: number; classTime: string; classDays: string;
  pricing: { currency: string; plans: { id: string; name: string; price: number; mrp: number; tag: string; featured?: boolean; features: string[]; missing: string[] }[] };
  contact: { phone: string; whatsapp: string; email: string };
  instructor: { name: string; title: string; bio: string; highlights: string[] };
  modules: { id: string; no: number; icon: string; color: string; title: string; days: number[]; summary: string; outcomes: string[] }[];
  days: { day: number; module: string; title: string; hook: string; topics: string[]; build: string }[];
  projects: { slug: string; no: number; name: string; level: string; industry: string; hours: number; days: number[]; tagline: string; result: string; price: string; tools: string[] }[];
  routes: string[];
};

const ROOT = path.join(process.cwd(), '.content');
const STORAGE = path.join(process.cwd(), 'storage');
const cache = new Map<string, unknown>();
const SAFE = /^[a-z0-9][a-z0-9-]*$/;

function readJson<T>(file: string): T | null {
  if (cache.has(file)) return cache.get(file) as T;
  try {
    const v = JSON.parse(fs.readFileSync(file, 'utf8')) as T;
    cache.set(file, v);
    return v;
  } catch {
    return null;
  }
}

export function courseMeta(course: string): CourseMeta | null {
  if (!SAFE.test(course)) return null;
  return readJson<CourseMeta>(path.join(ROOT, course, 'meta.json'));
}

export function contentCourses(): string[] {
  try { return fs.readdirSync(ROOT).filter((d) => SAFE.test(d)); } catch { return []; }
}

export function normalizeRoute(parts: string[] | undefined) {
  const r = '/' + (parts || []).map((p) => decodeURIComponent(p)).join('/');
  return r.length > 1 ? r.replace(/\/+$/, '') : '/';
}

export function contentPage(course: string, route: string): ContentPage | null {
  const meta = courseMeta(course);
  if (!meta || !meta.routes.includes(route)) return null;
  const file = (route === '/' ? '_home' : route.slice(1).replace(/\//g, '__')) + '.json';
  return readJson<ContentPage>(path.join(ROOT, course, 'pages', file));
}

export function searchIndex(course: string) {
  return readJson<unknown[]>(path.join(ROOT, course, 'search.json')) || [];
}

/** Gated downloads: storage/<course>/(pdf|workflows)/<file> */
export function storageFile(course: string, kind: 'pdf' | 'workflows', name: string) {
  if (!SAFE.test(course) || !/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(name) || name.includes('..')) return null;
  const f = path.join(STORAGE, course, kind, name);
  try { return fs.statSync(f).isFile() ? f : null; } catch { return null; }
}

/** Default course ke bahar ke courses /c/<slug>/... par chalte hain — unke andar ke links prefix karo */
export function prefixLinks(html: string, course: string, routes: string[]) {
  const firsts = new Set(routes.map((r) => r.split('/')[1]).filter(Boolean).concat(['pdf', 'workflows', 'search.json']));
  return html.replace(/(href|src)="\/([a-z0-9.-]+)([^"]*)"/g, (m, attr, seg, rest) => (firsts.has(seg) ? `${attr}="/c/${course}/${seg}${rest}"` : m));
}
