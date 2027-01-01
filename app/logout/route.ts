import { destroySession } from '@/lib/auth';
import { publicOrigin, sameOrigin } from '@/lib/http';

export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response('Bad origin', { status: 403 });
  await destroySession();
  return Response.redirect(publicOrigin(req) + '/', 303);
}
