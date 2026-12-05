// GET /api/entry/overlaps?record=<id> → { split } (5 Dec): the detail pane's Split row — the record's
// time in Time Use's Split against its length, and how it met what ran at its start.
// PUT /api/entry/overlaps { set: [{ id, overlap: 'interrupt' | 'share' | 'background' | '' }] } → { changed }
// (Design §15.17, 5 Dec): the form's answers for records that started during the one saved, and
// the "Share instead" toast after a one-tap start. '' puts a record back to the inferred choice.
import { requireUser } from '@/lib/admin/guard';
import { reply, body } from '@/lib/entry/reply';
import { setOverlaps, splitOf } from '@/lib/entry/overlaps';

export async function PUT(req: Request) {
  const g = await requireUser();
  if (g.denied) return g.denied;
  const b = await body(req);
  if (!Array.isArray(b?.set)) return reply({ ok: false, status: 400, error: 'Send { set: [{ id, overlap }] }' });
  const changed = await setOverlaps(g.userId, b.set.slice(0, 200));
  return reply({ ok: true as const, changed });
}

export async function GET(req: Request) {
  const g = await requireUser();
  if (g.denied) return g.denied;
  const id = new URL(req.url).searchParams.get('record');
  if (!id || !/^[0-9a-f]{24}$/i.test(id)) return reply({ ok: false, status: 400, error: 'Send ?record=<id>' });
  return reply({ ok: true as const, split: await splitOf(g.userId, id) });
}
