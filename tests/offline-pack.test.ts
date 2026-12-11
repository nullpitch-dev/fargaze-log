// 11 Dec incident (Design §15.21): the offline pack — one request, a fixed number of database
// calls however many items, and every copy exactly what its own route answers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

const hex = (n: number) => n.toString(16).padStart(24, '0');
let logs: any[] = [], plans: any[] = [], stamps: any[] = [], rules: any[] = [];
let calls = 0;
const chain = (v: any) => {
  const c: any = { select: () => c, sort: () => c, limit: () => c, session: () => c, lean: async () => v, then: (ok: any, no: any) => Promise.resolve(v).then(ok, no) };
  return c;
};
const table = (name: string) => (name === 'Log' ? logs : name === 'LogPlan' ? plans : name === 'EntryStamp' ? stamps : name === 'RepeatRule' ? rules : []);
const has = (xs: any, v: any) => (xs ?? []).some((x: any) => String(x) === String(v));
const matches = (d: any, q: any): boolean => {
  if (q?.$or) return q.$or.some((s: any) => matches(d, s)) && matches(d, { ...q, $or: undefined });
  if (q?._id?.$in && !has(q._id.$in, d._id)) return false;
  if (q?._id && !q._id.$in && String(q._id) !== String(d._id)) return false;
  if (q?.['plan.recordId']?.$in && !has(q['plan.recordId'].$in, d.plan?.recordId)) return false;
  if (q?.['plan.repeatId']?.$ne === null && d.plan?.repeatId == null) return false;
  return true;
};
const M: any = mongoose.Model;
M.find = function (this: any, q: any) { calls++; return chain(table(this.modelName).filter(d => matches(d, q))); };
M.findOne = function (this: any, q: any) { calls++; return chain(table(this.modelName).find(d => matches(d, q)) ?? null); };

const pt = (h: number) => ({ datetime: new Date(Date.UTC(2026, 11, 11, h)), timezoneOffset: 0, timezone: 'GMT', year: 2026, month: 12, day: 11, hour: `${h}:00` });
const rec = (i: number) => ({
  _id: new mongoose.Types.ObjectId(hex(i)), userId: 'u', __v: 0, origin: 'app', sync: { eventId: 'e', other: 1 },
  activity: { category: 'X', name: `n${i}`, relationship: '혼자', crossActivity: '평시', title: '' },
  start: pt(8), end: pt(9), updatedAt: new Date(Date.UTC(2026, 11, 11, 10)),
});

function seed(n: number) {
  logs = Array.from({ length: n }, (_, i) => rec(i + 1));
  rules = [{ _id: new mongoose.Types.ObjectId(hex(9000)), userId: 'u', name: 'Rule' }];
  plans = [
    { ...rec(5000), plan: { state: 'open', repeatId: null } },
    { ...rec(5001), plan: { state: 'done', repeatId: rules[0]._id, recordId: logs[0]._id } },   // record 1 came from a repeat
  ];
  stamps = [{ _id: new mongoose.Types.ObjectId(hex(7000)), userId: 'u', note: 'hi', start: { date: '2026-12-11', hour: '9:00', timezone: 'GMT' }, updatedAt: new Date() }];
}
const json = (x: unknown) => JSON.parse(JSON.stringify(x));

test('the pack: a fixed number of database calls, however many records', async () => {
  const { offlinePack } = await import('@/lib/entry/offline-pack');
  const count = async (n: number) => {
    seed(n); calls = 0;
    await offlinePack('u', { records: logs.map(d => String(d._id)), plans: [String(plans[0]._id)], stamps: [String(stamps[0]._id)] });
    return calls;
  };
  const small = await count(3), big = await count(120);
  assert.equal(small, big);
  assert.ok(big <= 6, `calls: ${big}`);
});

test('each copy is what its own route answers', async () => {
  const { offlinePack } = await import('@/lib/entry/offline-pack');
  const { getForEdit } = await import('@/lib/records/edit');
  const { getPlan } = await import('@/lib/entry/save');
  const { ruleOfRecord } = await import('@/lib/entry/repeats');
  const { getStamp } = await import('@/lib/entry/stamps');
  seed(3);
  const [r1, r2] = logs.map(d => String(d._id));
  const p = String(plans[0]._id), s = String(stamps[0]._id);
  const { copies } = json(await offlinePack('u', { records: [r1, r2, hex(4444)], plans: [p], stamps: [s] }));
  assert.deepEqual(copies[`/api/records/${r1}`], json(await getForEdit('u', r1)));
  assert.deepEqual(copies[`/api/entry/plans/${p}`], json(await getPlan('u', p)));
  assert.deepEqual(copies[`/api/entry/stamps/${s}`], json(await getStamp('u', s)));
  // The repeat: record 1 came from the rule, record 2 from none.
  assert.deepEqual(copies[`/api/entry/repeats?record=${r1}`], json(await ruleOfRecord('u', r1)));
  assert.equal(copies[`/api/entry/repeats?record=${r1}`].rule.name, 'Rule');
  assert.deepEqual(copies[`/api/entry/repeats?record=${r2}`], { ok: true, rule: null });
  // The pane: as stored, less userId, __v and the calendar event's ID.
  const pane = copies[`/api/records/${r1}?view=1`].entry;
  assert.equal(pane.userId, undefined); assert.equal(pane.__v, undefined);
  assert.deepEqual(pane.sync, { other: 1 });
  assert.equal(pane.activity.name, 'n1');
  // A record that no longer exists: no copy.
  assert.equal(copies[`/api/records/${hex(4444)}`], undefined);
});

test('pack IDs and stamp from a Now answer', async () => {
  const { packIds, packStamp, cleanIds } = await import('@/lib/offline/pack');
  const h = {
    inProgress: [{ id: hex(1), updatedAt: 'a' }], done: [{ id: hex(2), updatedAt: 'b' }], ongoing: [],
    comingUp: [{ id: hex(3), updatedAt: 'c' }], stamps: [{ id: hex(4), updatedAt: 'd' }],
    recent: [{ id: hex(3), plan: true }, ...Array.from({ length: 12 }, (_, i) => ({ id: hex(100 + i), updatedAt: 'r' }))],
  };
  const ids = packIds(h);
  assert.equal(ids.records.length, 2 + 8);
  assert.deepEqual(ids.plans, [hex(3)]);
  assert.deepEqual(ids.stamps, [hex(4)]);
  const before = packStamp(h);
  assert.equal(packStamp(JSON.parse(JSON.stringify(h))), before);
  h.done[0].updatedAt = 'b2';
  assert.notEqual(packStamp(h), before);
  assert.deepEqual(cleanIds({ records: ['x', hex(1), hex(1)], plans: 'no' }), { records: [hex(1)], plans: [], stamps: [] });
});
