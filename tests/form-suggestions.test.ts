// 4 Dec: a rename clears the form's saved suggestions (formOptions.ts forgetFormUsed), and a
// server's memory copy is used only while it is still the saved one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

// Fake database: entry_cache in a map; every record query counted.
let saved = null as { value: any; at: Date } | null;
let aggregates = 0;
const chain = (v: any) => {
  const c: any = { select: () => c, sort: () => c, session: () => c, lean: async () => v, allowDiskUse: async () => v, then: (ok: any, no: any) => Promise.resolve(v).then(ok, no) };
  return c;
};
const M: any = mongoose.Model;
M.find = function () { return chain([]); };
M.findOne = function (this: any, q: any) {
  if (this.modelName === 'EntryCache' && q?.key === 'formUsed') return chain(saved ? { ...saved } : null);
  return chain(null);
};
M.aggregate = function () { aggregates++; return chain([{ _id: '서울숲', n: 3, r: 1 }]); };
M.updateOne = async function (this: any, q: any, u: any) {
  if (this.modelName === 'EntryCache' && q?.key === 'formUsed') saved = { value: u.$set.value, at: u.$set.at };
  return { matchedCount: 1 };
};
M.deleteMany = function (this: any, q: any) {
  if (this.modelName === 'EntryCache' && q?.key === 'formUsed') saved = null;
  return Promise.resolve({ deletedCount: 1 });
};

test('suggestions: worked out once, kept, and forgotten after a rename', async () => {
  const { loadFormOptions, forgetFormUsed } = await import('@/lib/records/formOptions');
  const first = await loadFormOptions('u1');
  assert.ok(aggregates > 0);
  assert.ok(first.used.places.includes('서울숲'));
  assert.ok(saved);

  const n = aggregates;
  await loadFormOptions('u1');
  assert.equal(aggregates, n, 'the memory copy is used while it is the saved one');

  await forgetFormUsed('u1');
  assert.equal(saved, null);
  await loadFormOptions('u1');
  assert.ok(aggregates > n, 'worked out again after a rename');

  // Another server forgot it and worked it out again: this server's memory copy is not used.
  const m = aggregates;
  saved = { value: { ...(saved as any).value, places: ['New name'] }, at: new Date(Date.now() + 1000) };
  const after = await loadFormOptions('u1');
  assert.equal(aggregates, m);
  assert.deepEqual(after.used.places, ['New name']);
});
