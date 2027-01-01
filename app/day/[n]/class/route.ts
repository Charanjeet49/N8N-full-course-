import { serveFullPage } from '@/lib/serve';
import { defaultCourseSlug } from '@/lib/courses';

export async function GET(req: Request, { params }: { params: Promise<{ n: string }> }) {
  return serveFullPage(req, await defaultCourseSlug(), `/day/${(await params).n}/class`);
}
