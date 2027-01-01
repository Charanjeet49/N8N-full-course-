import { serveFile } from '@/lib/serve';
import { defaultCourseSlug } from '@/lib/courses';

export async function GET(req: Request, { params }: { params: Promise<{ file: string }> }) {
  return serveFile(req, await defaultCourseSlug(), 'workflows', (await params).file);
}
