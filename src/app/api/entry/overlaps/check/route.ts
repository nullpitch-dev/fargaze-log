// POST /api/entry/overlaps/check { form, selfId? } → OverlapCheck (Design §15.17, 5 Dec):
//   applies   false when this record stands in no layer (left out of Time Use, background work)
//   atStart   (a) the top layer running at its start, and the choice it would get if none is set
//   during    (b) records that started while it ran: each one's top layer, stored and inferred choice
//   cross     (§15.25, 16 Dec) the cross activity a new record starts with: a running 여행(기간) /
//             출장(기간), else the record before's, else the default
// Writes nothing; the form asks it whenever the start or end changes, and once more on Save.
import { requireUser } from '@/lib/admin/guard';
import { reply, body } from '@/lib/entry/reply';
import { loadFormContext } from '@/lib/records/edit';
import { buildRecord } from '@/lib/records/form';
import { checkOverlaps } from '@/lib/entry/overlaps';
import { suggestCross } from '@/lib/entry/cross';

export async function POST(req: Request) {
  const g = await requireUser();
  if (g.denied) return g.denied;
  const b = await body(req);
  if (!b?.form) return reply({ ok: false, status: 400, error: 'Send { form, selfId? }' });
  const ctx = await loadFormContext(g.userId);
  const { doc } = buildRecord(b.form, null, ctx);
  const selfId = typeof b.selfId === 'string' && b.selfId ? b.selfId : undefined;
  const [o, cross] = await Promise.all([
    checkOverlaps(g.userId, doc, selfId),
    suggestCross(g.userId, doc, ctx.activityCategory.keys(), ctx.names, selfId).catch(() => null),
  ]);
  return reply({ ok: true as const, ...o, cross });
}
