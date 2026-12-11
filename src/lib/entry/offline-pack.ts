// The offline pack (Design §15.21): every saved copy Now's items need with no signal, in ONE
// answer, read in batches — a fixed handful of database operations however many items
// (it replaced 2–3 requests per item, which on 11 Dec pushed Atlas over its limits).
//
// Each copy is exactly what its own route answers, keyed by that route's URL:
//   /api/records/<id>                 getForEdit       → editView
//   /api/records/<id>?view=1          the record pane  → the record without userId / sync.eventId / __v
//   /api/entry/repeats?record=<id>    ruleOfRecord     → { ok, rule }
//   /api/entry/plans/<id>             getPlan          → planView
//   /api/entry/stamps/<id>            getStamp         → { ok, stamp, used }
// An item that no longer exists is left out (the phone keeps no copy, as before).
import mongoose from 'mongoose';
import Log from '../../models/Log';
import LogPlan from '../../models/LogPlan';
import RepeatRule from '../../models/RepeatRule';
import EntryStamp from '../../models/EntryStamp';
import { getArchiveUntil } from '../archiveYear';
import { editView } from '../records/edit';
import { planView } from './save';
import { ruleView } from './repeats';
import { stampItem } from './stamps';
import { planUrl, recordUrls, stampUrl, type PackIds } from '../offline/pack';

const oid = (id: string) => new mongoose.Types.ObjectId(id);

/** The record pane's copy: the record as stored, less what GET ?view=1 leaves out. */
function paneOf(doc: any) {
  const { userId: _u, __v: _v, ...rest } = doc;
  if (rest.sync && typeof rest.sync === 'object') { const { eventId: _e, ...sync } = rest.sync; rest.sync = sync; }
  return { entry: rest };
}

export async function offlinePack(userId: string, ids: PackIds) {
  const recIds = ids.records.map(oid), planIds = ids.plans.map(oid), stampIds = ids.stamps.map(oid);
  const none = Promise.resolve([] as any[]);
  // All reads at once: 4 finds (+ the archive year when there are records).
  const [records, plans, stamps, links, archiveUntil] = await Promise.all([
    recIds.length ? Log.find({ userId, _id: { $in: recIds } }).lean() as Promise<any[]> : none,
    planIds.length ? LogPlan.find({ userId, _id: { $in: planIds } }).lean() as Promise<any[]> : none,
    stampIds.length ? EntryStamp.find({ userId, _id: { $in: stampIds } }).lean() as Promise<any[]> : none,
    // ruleOfRecord, for every record at once: the plan it came from (or itself) with a repeat.
    recIds.length
      ? LogPlan.find({ userId, $or: [{ 'plan.recordId': { $in: recIds } }, { _id: { $in: recIds } }], 'plan.repeatId': { $ne: null } })
        .select('plan.repeatId plan.recordId').lean() as Promise<any[]>
      : none,
    recIds.length ? getArchiveUntil(userId) : Promise.resolve(0),
  ]);
  const ruleIds = [...new Set(links.map(p => String(p.plan?.repeatId ?? '')).filter(Boolean))];
  const rules = ruleIds.length ? await RepeatRule.find({ userId, _id: { $in: ruleIds.map(oid) } }).lean() as any[] : [];
  const ruleById = new Map(rules.map(r => [String(r._id), r]));
  const ruleOf = new Map<string, any>();
  for (const p of links) {
    const r = ruleById.get(String(p.plan?.repeatId ?? ''));
    if (!r) continue;
    for (const key of [String(p.plan?.recordId ?? ''), String(p._id)]) if (key && !ruleOf.has(key)) ruleOf.set(key, r);
  }

  const copies: Record<string, unknown> = {};
  for (const d of records) {
    const id = String(d._id);
    const [form, pane, repeat] = recordUrls(id);
    copies[form] = editView(d, archiveUntil);
    copies[pane] = paneOf(d);
    const r = ruleOf.get(id);
    copies[repeat] = { ok: true, rule: r ? ruleView(r) : null };
  }
  for (const p of plans) copies[planUrl(String(p._id))] = planView(p);
  for (const s of stamps) copies[stampUrl(String(s._id))] = { ok: true, stamp: stampItem(s), used: !!s.usedAt };
  return { ok: true as const, copies };
}
