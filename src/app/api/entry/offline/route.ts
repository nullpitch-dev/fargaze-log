// POST /api/entry/offline { records, plans, stamps } → { ok, copies: { <url>: <that route's answer> } }
// The offline pack (Design §15.21): what Now's items need with no signal, in one request.
// POST, so the service worker never caches or replays it; the page writes the copies itself.
import { requireUser } from '@/lib/admin/guard';
import { offlinePack } from '@/lib/entry/offline-pack';
import { reply, body } from '@/lib/entry/reply';
import { cleanIds } from '@/lib/offline/pack';

export async function POST(req: Request) {
  const g = await requireUser();
  if (g.denied) return g.denied;
  return reply(await offlinePack(g.userId, cleanIds(await body(req))));
}
