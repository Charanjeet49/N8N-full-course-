import 'server-only';
import { checkCsrf, getUser } from './auth';
import { sameOrigin } from './http';

/** Browser fetch (JSON) APIs: login + same-origin + CSRF header */
export async function apiUser(req: Request, needCsrf = true) {
  const user = await getUser();
  if (!user) return null;
  if (needCsrf && (!sameOrigin(req) || !checkCsrf(user.sessionId, req.headers.get('x-csrf-token')))) return null;
  return user;
}

/** IST ke hisaab se aaj ki date (DATE column ke liye UTC midnight) */
export function istToday() {
  const d = new Date(Date.now() + 5.5 * 3600e3);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}
