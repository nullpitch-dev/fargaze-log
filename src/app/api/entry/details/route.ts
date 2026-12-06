// GET /api/entry/details?record=<id>[&plan=1] → { rule, split } (6 Dec): what the detail pane
// can't take from the record it was handed — the repeat it belongs to (ruleOfRecord) and, for an
// ended record, its Time Use Split (splitOf) — in one answer, worked out side by side, so the
// pane can draw everything at once (Design §15.17).
import { requireUser } from '@/lib/admin/guard';
import { reply } from '@/lib/entry/reply';
import { ruleOfRecord } from '@/lib/entry/repeats';
import { splitOf } from '@/lib/entry/overlaps';

export async function GET(req: Request) {
  const g = await requireUser();
  if (g.denied) return g.denied;
  const q = new URL(req.url).searchParams;
  const id = q.get('record');
  if (!id || !/^[0-9a-f]{24}$/i.test(id)) return reply({ ok: false, status: 400, error: 'Send ?record=<id>' });
  const [r, split] = await Promise.all([
    ruleOfRecord(g.userId, id),
    q.get('plan') === '1' ? null : splitOf(g.userId, id),
  ]);
  return reply({ ok: true as const, rule: r.rule, split });
}
