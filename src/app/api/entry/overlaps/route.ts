// PUT /api/entry/overlaps { set: [{ id, overlap: 'interrupt' | 'share' | '' }] } → { changed }
// (Design §15.17, 5 Dec): the form's answers for records that started during the one saved, and
// the "Share instead" toast after a one-tap start. '' puts a record back to the inferred choice.
import { requireUser } from '@/lib/admin/guard';
import { reply, body } from '@/lib/entry/reply';
import { setOverlaps } from '@/lib/entry/overlaps';

export async function PUT(req: Request) {
  const g = await requireUser();
  if (g.denied) return g.denied;
  const b = await body(req);
  if (!Array.isArray(b?.set)) return reply({ ok: false, status: 400, error: 'Send { set: [{ id, overlap }] }' });
  const changed = await setOverlaps(g.userId, b.set.slice(0, 200));
  return reply({ ok: true as const, changed });
}
