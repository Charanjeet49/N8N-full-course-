import { searchIndex } from '@/lib/content';
import { defaultCourseSlug } from '@/lib/courses';

export async function GET() {
  return Response.json(searchIndex(await defaultCourseSlug()), { headers: { 'Cache-Control': 'public, max-age=600' } });
}
