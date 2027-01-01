import { serveFullPage } from '@/lib/serve';

export async function GET(req: Request, { params }: { params: Promise<{ course: string; n: string }> }) {
  const p = await params;
  return serveFullPage(req, p.course, `/day/${p.n}/class`);
}
