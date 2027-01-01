import { searchIndex } from '@/lib/content';
import { canView, courseAccess, defaultCourseSlug, getCourse } from '@/lib/courses';
import { getUser } from '@/lib/auth';

// Search sirf unko milta hai jinke paas course ka access hai (lesson ka content leak na ho)
export async function GET() {
  const slug = await defaultCourseSlug();
  const course = await getCourse(slug);
  const ok = course && canView(await courseAccess(await getUser(), course.id));
  return Response.json(ok ? searchIndex(slug) : [], { headers: { 'Cache-Control': 'private, no-store' } });
}
