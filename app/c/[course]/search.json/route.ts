import { searchIndex } from '@/lib/content';

export async function GET(_: Request, { params }: { params: Promise<{ course: string }> }) {
  return Response.json(searchIndex((await params).course), { headers: { 'Cache-Control': 'public, max-age=600' } });
}
