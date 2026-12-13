// The demo's writer (Design §15.22) on fake models: the safety check, today cut at "now",
// a day's ID range, capped batches, and the small lists passing the app's checks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

const calls: { model: string; op: string; n: number }[] = [];
const M: any = mongoose.Model;
M.deleteMany = async function (this: any) { calls.push({ model: this.modelName, op: 'delete', n: 0 }); return { deletedCount: 0 }; };
M.insertMany = async function (this: any, docs: any[]) { calls.push({ model: this.modelName, op: 'insert', n: docs.length }); return docs; };
M.replaceOne = async function (this: any) { calls.push({ model: this.modelName, op: 'replace', n: 1 }); return {}; };
const setDb = (name: string) => Object.defineProperty(mongoose.connection, 'db', { value: { databaseName: name, collection: () => ({}) }, configurable: true });

test('the writer refuses anything but the demo site and a -demo database', async () => {
  const { assertDemo } = await import('@/lib/demo/write');
  delete process.env.DEMO_SITE; setDb('fargaze-log-demo');
  assert.throws(() => assertDemo(), /Not the demo site/);
  process.env.DEMO_SITE = '1'; setDb('fargaze-log');
  assert.throws(() => assertDemo(), /Not a demo database/);
  setDb('fargaze-log-test');
  assert.throws(() => assertDemo(), /Not a demo database/);
  setDb('fargaze-log-demo');
  assert.doesNotThrow(() => assertDemo());
});

test('today is written up to now: nothing later, the one running now open', async () => {
  const { dayDocs } = await import('@/lib/demo/write');
  const all = dayDocs('2025-10-14');
  assert.ok(all.length > 10 && all.every(d => d.userId === 'demo' && d.origin === 'app' && d._id instanceof mongoose.Types.ObjectId));
  const noon = new Date('2025-10-14T11:00:00Z');   // 12:00 BST
  const part = dayDocs('2025-10-14', noon);
  assert.ok(part.length < all.length && part.length > 3);
  assert.ok(part.every(d => !d.start?.datetime || d.start.datetime.getTime() - (d.start.timezoneOffset ?? 0) * 3600e3 <= noon.getTime()));
  const open = part.filter(d => d.start?.datetime && !d.end?.datetime);
  assert.ok(open.length <= 2, `open: ${open.map(d => d.activity.name)}`);   // e.g. Work (and lunch, if it is lunchtime)
});

test('a day’s records are one _id range, and the range gives the day back', async () => {
  const { dayDocs, dayRange, dayOfId } = await import('@/lib/demo/write');
  for (const date of ['2022-01-01', '2024-02-29', '2026-12-13']) {
    const r = dayRange(date);
    for (const d of dayDocs(date)) {
      const id = String(d._id);
      assert.ok(id >= String(r.$gte) && id <= String(r.$lte), `${date} ${id}`);
      assert.equal(dayOfId(id), date);
    }
  }
  assert.equal(dayOfId('64f0c2a1b2c3d4e5f6a7b8c9'), null);   // a visitor's record
});

test('writes go in batches of at most 200; the small lists pass the app’s checks', async () => {
  const { writeDays, writeSmall } = await import('@/lib/demo/write');
  process.env.DEMO_SITE = '1'; setDb('fargaze-log-demo');
  calls.length = 0;
  const days = Array.from({ length: 16 }, (_, i) => `2024-03-${String(i + 1).padStart(2, '0')}`);
  const n = await writeDays(days, { fresh: true });
  const inserts = calls.filter(c => c.model === 'Log' && c.op === 'insert');
  assert.equal(inserts.reduce((a, c) => a + c.n, 0), n);
  assert.ok(inserts.every(c => c.n <= 230), JSON.stringify(inserts));   // a day may tip a batch a little over
  assert.equal(calls.filter(c => c.op === 'delete').length, 0);         // fresh: no per-day deletes
  calls.length = 0;
  await writeSmall('2026-12-13');
  const by = (m: string) => calls.filter(c => c.model === m && c.op === 'insert').reduce((a, c) => a + c.n, 0);
  assert.equal(by('RepeatRule'), 8);
  assert.equal(by('LogPlan'), 5);
  assert.equal(by('EntryStamp'), 2);
  assert.ok(by('ActivityMaster') > 30);
});

test('a repeat plan the generated record covers is marked done and linked to it', async () => {
  const { settlePlans } = await import('@/lib/demo/write');
  const planId = new mongoose.Types.ObjectId(), recId = new mongoose.Types.ObjectId();
  const updates: any[] = [];
  const chain = (v: any) => { const c: any = { select: () => c, lean: async () => v }; return c; };
  M.find = function (this: any, q: any) {
    assert.equal(this.modelName, 'LogPlan');
    assert.equal(q['plan.occurrence'], '2026-12-13');
    return chain([{ _id: planId, activity: { name: 'Video call' }, plan: { state: 'open' } }, { _id: new mongoose.Types.ObjectId(), activity: { name: 'Bins out' }, plan: { state: 'open' } }]);
  };
  M.updateOne = async function (this: any, f: any, u: any) { updates.push({ f, u }); return {}; };
  const n = await settlePlans('2026-12-13', [{ _id: recId, activity: { name: 'Video call' } }, { _id: new mongoose.Types.ObjectId(), activity: { name: 'Meal' } }]);
  assert.equal(n, 1);   // bins out: no record yet today, so the plan stays open
  assert.equal(String(updates[0].f._id), String(planId));
  assert.equal(updates[0].u.$set['plan.state'], 'done');
  assert.equal(String(updates[0].u.$set['plan.recordId']), String(recId));
});
