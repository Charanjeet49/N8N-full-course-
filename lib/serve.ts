import 'server-only';
import fs from 'node:fs';
import { getUser, csrfFor } from './auth';
import { canView, courseAccess, getCourse, matches, defaultCourseSlug } from './courses';
import { contentPage, courseMeta, prefixLinks, storageFile } from './content';
import { logEvent } from './events';
import { publicOrigin } from './http';
import { watermarkDiv } from './watermark';

async function ctx(course: string) {
  const dbCourse = await getCourse(course);
  if (!dbCourse || !dbCourse.published) return null;
  const user = await getUser();
  const access = await courseAccess(user, dbCourse.id);
  const isDefault = course === (await defaultCourseSlug());
  return { dbCourse, user, access, base: isDefault ? '' : `/c/${course}`, isDefault };
}

const notFound = () => new Response('Not found', { status: 404 });

/** Class Mode jaisi full-screen pages (apna poora HTML) */
export async function serveFullPage(req: Request, course: string, route: string) {
  const c = await ctx(course);
  const page = contentPage(course, route);
  const meta = courseMeta(course);
  if (!c || !page || !meta) return notFound();
  const unlocked = matches(c.dbCourse.freePaths, route) || canView(c.access);
  if (!unlocked) {
    // lesson page par bhejo — wahan "locked" screen + login/register options hain
    const lesson = route.replace(/\/class$/, '');
    return Response.redirect(publicOrigin(req) + c.base + lesson, 303);
  }
  let html = c.isDefault ? page.html : prefixLinks(page.html, course, meta.routes);
  const lms = { course, base: c.base, track: !!c.user, csrf: c.user ? csrfFor(c.user.sessionId) : null };
  html = html.replace('</body>', `<script>window.__LMS__=${JSON.stringify(lms)};</script><script src="/js/track.js" defer></script>${c.user && c.user.role !== 'ADMIN' ? watermarkDiv(`${c.user.name} · ${c.user.email}`) : ''}</body>`);
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store' } });
}

const TYPES: Record<string, string> = { pdf: 'application/pdf', json: 'application/json; charset=utf-8', zip: 'application/zip', csv: 'text/csv; charset=utf-8', txt: 'text/plain; charset=utf-8', md: 'text/markdown; charset=utf-8' };

/** Gated downloads: PDF notes, cheat sheets, workflow JSON */
export async function serveFile(req: Request, course: string, kind: 'pdf' | 'workflows', name: string) {
  const c = await ctx(course);
  const file = storageFile(course, kind, name);
  if (!c || !file) return notFound();
  const allowed = matches(c.dbCourse.freeFiles, `${kind}/${name}`) || canView(c.access);
  if (!allowed) {
    const wantsHtml = (req.headers.get('accept') || '').includes('text/html');
    if (wantsHtml) return Response.redirect(`${publicOrigin(req)}/login?next=${encodeURIComponent(c.base + '/' + kind + '/' + name)}`, 303);
    return Response.json({ ok: false, error: 'locked', message: 'Yeh file members ke liye hai — login / enroll karo.' }, { status: 403 });
  }
  const ext = name.split('.').pop()!.toLowerCase();
  const buf = fs.readFileSync(file);
  if (c.user) logEvent('download', { userId: c.user.id, courseId: c.dbCourse.id, path: `/${kind}/${name}` });
  return new Response(new Uint8Array(buf), {
    headers: {
      'Content-Type': TYPES[ext] || 'application/octet-stream',
      'Content-Length': String(buf.length),
      'Content-Disposition': `${ext === 'pdf' || ext === 'json' ? 'inline' : 'attachment'}; filename="${name}"`,
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex',
    },
  });
}
