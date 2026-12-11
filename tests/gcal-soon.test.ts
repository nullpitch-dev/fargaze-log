// §15.21 (11 Dec incident): Google Calendar's catch-up run is claimed once per user, not once
// per server instance — on a fake gcal_state that behaves like the unique index on userId.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

const rows = new Map<string, any>();
const M: any = mongoose.Model;
M.findOneAndUpdate = function (this: any, q: any, u: any, o: any) {
  const run = async () => {
    const row = rows.get(q.userId);
    const ok = row && q.$or.some((c: any) => (c.soonAt === null ? row.soonAt == null : row.soonAt < c.soonAt.$lt));
    if (ok) { Object.assign(row, u.$set); return row; }
    if (!o?.upsert) return null;
    if (row) { const e: any = new Error('E11000 duplicate key'); e.code = 11000; throw e; }
    const fresh = { userId: q.userId, ...u.$set }; rows.set(q.userId, fresh); return fresh;
  };
  const c: any = { lean: run, then: (a: any, b: any) => run().then(a, b) };
  return c;
};

test('a slot every 2 minutes per user, whichever instance asks', async () => {
  const g = global as any; g.mongoose = { conn: mongoose, promise: Promise.resolve(mongoose) };
  const { claimSoon } = await import('@/lib/gcal/sync');
  const t = Date.UTC(2026, 11, 11, 15, 0);
  assert.equal(await claimSoon('u', t), true);            // first: no row yet
  assert.equal(await claimSoon('u', t + 1_000), false);   // another instance, a second later
  assert.equal(await claimSoon('u', t + 119_000), false);
  assert.equal(await claimSoon('v', t + 1_000), true);    // another user: their own slot
  assert.equal(await claimSoon('u', t + 121_000), true);  // 2 minutes on
  rows.get('u').soonAt = undefined;                       // a row from before (no soonAt)
  assert.equal(await claimSoon('u', t + 122_000), true);
});
