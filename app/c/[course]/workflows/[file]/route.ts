import { serveFile } from '@/lib/serve';

export async function GET(req: Request, { params }: { params: Promise<{ course: string; file: string }> }) {
  const p = await params;
  return serveFile(req, p.course, 'workflows', p.file);
}
