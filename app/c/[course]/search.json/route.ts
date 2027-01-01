import { searchIndex } from '@/lib/content';
import { canView, courseAccess, getCourse } from '@/lib/courses';
import { getUser } from '@/lib/auth';

export async function GET(_: Request, { params }: { params: Promise<{ course: string }> }) {
  const slug = (await params).course;
  const course = await getCourse(slug);
  const ok = course && canView(await courseAccess(await getUser(), course.id));
  return Response.json(ok ? searchIndex(slug) : [], { headers: { 'Cache-Control': 'private, no-store' } });
}
