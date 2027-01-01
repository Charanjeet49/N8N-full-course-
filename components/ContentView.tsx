import { notFound } from 'next/navigation';
import { getUser, csrfFor } from '@/lib/auth';
import { canView, courseAccess, getCourse, matches, defaultCourseSlug } from '@/lib/courses';
import { contentPage, prefixLinks, courseMeta } from '@/lib/content';
import { Header } from './Header';
import { Footer } from './Footer';
import { Locked } from './Locked';
import { watermarkStyle } from '@/lib/watermark';

const NAV_ACTIVE: Record<string, string> = { lesson: '/day/1', projects: '/projects', templates: '/templates', nodes: '/nodes', business: '/business' };

export async function contentTitle(course: string, route: string) {
  const p = contentPage(course, route === '/overview' ? '/' : route);
  return p ? { title: p.title.replace(/\s+\|\s+Adify Skills$/, ''), description: p.desc } : {};
}

export async function ContentView({ course, route }: { course: string; route: string }) {
  const engineRoute = route === '/overview' ? '/' : route;
  const page = contentPage(course, engineRoute);
  const meta = courseMeta(course);
  const dbCourse = await getCourse(course);
  if (!page || !meta || !dbCourse || page.kind !== 'embed') notFound();
  if (!dbCourse.published) notFound();

  const user = await getUser();
  const free = matches(dbCourse.freePaths, route);
  const access = await courseAccess(user, dbCourse.id);
  const isDefault = course === (await defaultCourseSlug());
  const base = isDefault ? '' : `/c/${course}`;
  const unlocked = free || canView(access);

  const html = isDefault ? page.html : prefixLinks(page.html, course, meta.routes);
  const lms = {
    course, base, free: dbCourse.freePaths, access: canView(access),
    user: user ? { name: user.name } : null,
    csrf: user ? csrfFor(user.sessionId) : null,
    track: !!user && unlocked,
  };

  return (
    <>
      <Header active={NAV_ACTIVE[page.active || ''] } />
      {unlocked ? (
        <div className="content-shell">
          <style dangerouslySetInnerHTML={{ __html: '@import url("/css/style.css") layer(legacy);' }} />
          <style dangerouslySetInnerHTML={{ __html: ':root{--pri:#4c1d95;--pri2:#0f8a4f;--acc:#16a34a}' }} />
          <div dangerouslySetInnerHTML={{ __html: html }} />
          <script dangerouslySetInnerHTML={{ __html: `window.__LMS__=${JSON.stringify(lms).replace(/</g, '\\u003c')};` }} />
          <script src="/js/main.js" defer />
          {user && user.role !== 'ADMIN' && <div aria-hidden="true" style={watermarkStyle(`${user.name} · ${user.email}`)} />}
        </div>
      ) : (
        <Locked access={access} title={page.title.split(' — ')[0]} courseTitle={dbCourse.title} next={base + route} />
      )}
      <Footer />
    </>
  );
}
