// 14 Dec (Design §15.23, Hyoje): plan notifications — per plan, "At the start" and / or
// "10 minutes before", Off by default; the per-minute check reads only plans whose alertAt
// has come (near-future only), sends each once, and never sends late.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { alertText, cleanNotify, dueNow, nextAlertAt, notifyLabel, notifyOf, sentKey } from '@/lib/notify/alerts';

const MIN = 60_000;
const S = Date.UTC(2026, 11, 15, 7, 0);   // a plan at 07:00 GMT

test('the chip: Off by default, two ticks make the value', () => {
  assert.equal(cleanNotify(undefined), '');
  assert.equal(cleanNotify('nonsense'), '');
  assert.equal(notifyOf(false, false), '');
  assert.equal(notifyOf(true, true), 'both');
  assert.equal(notifyLabel(''), 'Off');
  assert.equal(notifyLabel('both'), 'Start · 10 min');
  assert.equal(notifyLabel('before'), '10 min');
});

test('alertAt: the next one due; none when Off or without a time', () => {
  assert.equal(nextAlertAt('', S, [], S - 60 * MIN), null);
  assert.equal(nextAlertAt('both', null, [], S - 60 * MIN), null);
  assert.equal(nextAlertAt('both', S, [], S - 60 * MIN)?.getTime(), S - 10 * MIN);
  assert.equal(nextAlertAt('start', S, [], S - 60 * MIN)?.getTime(), S);
  assert.equal(nextAlertAt('both', S, [sentKey('before', S)], S - 9 * MIN)?.getTime(), S);
});

test('the check: the reminder at 06:50, then the start at 07:00, each once', () => {
  const a = dueNow('both', S, [], S - 10 * MIN);
  assert.deepEqual(a.send.map(x => x.kind), ['before']);
  assert.equal(a.alertAt?.getTime(), S);
  const again = dueNow('both', S, a.sent, S - 9 * MIN);
  assert.deepEqual(again.send, []);                          // not twice
  const b = dueNow('both', S, a.sent, S + 1 * MIN);
  assert.deepEqual(b.send.map(x => x.kind), ['start']);
  assert.equal(b.alertAt, null);                             // nothing left: off the index
});

test('never late: a missed reminder is dropped at the start; a start alert 15+ min late is skipped', () => {
  const r = dueNow('both', S, [], S + 2 * MIN);              // the server missed 06:50
  assert.deepEqual(r.send.map(x => x.kind), ['start']);
  const late = dueNow('start', S, [], S + 16 * MIN);
  assert.deepEqual(late.send, []);
  assert.equal(late.alertAt, null);
  // A plan made at 06:55 with "10 minutes before": still before the start, so it goes now.
  assert.equal(nextAlertAt('before', S, [], S - 5 * MIN)?.getTime(), S - 10 * MIN);
  assert.equal(alertText('before', '체중', '7:00', S, S - 5 * MIN).body, 'In 5 min · 07:00');
});

test('the words', () => {
  assert.deepEqual(alertText('before', '체중', '7:00', S, S - 10 * MIN), { title: '체중', body: 'In 10 min · 07:00' });
  assert.deepEqual(alertText('start', '체중', '7:00', S, S), { title: '체중', body: 'Now · 07:00' });
});

test('a plan moved to a new time notifies again; the form without the chip keeps the plan’s', async () => {
  const { notifyFields } = await import('@/lib/entry/save');
  const doc = (ms: number) => ({ start: { datetime: new Date(ms), timezoneOffset: 0 } });
  const prev = { notify: 'both', sent: [sentKey('before', S), sentKey('start', S)] };
  const moved = notifyFields(undefined, doc(S + 60 * MIN), prev, S + 5 * MIN);
  assert.equal(moved.notify, 'both');
  assert.deepEqual(moved.sent, []);
  assert.equal(moved.alertAt?.getTime(), S + 50 * MIN);
  const same = notifyFields(undefined, doc(S), prev, S - 30 * MIN);
  assert.equal(same.alertAt, null);                          // both already sent for 07:00
  const off = notifyFields('', doc(S), prev, S - 30 * MIN);
  assert.equal(off.notify, '');
  assert.equal(off.alertAt, null);
  const allDay = notifyFields('both', { start: { datetime: null, year: 2026, month: 12, day: 15 } }, null, S - 30 * MIN);
  assert.equal(allDay.alertAt, null);                        // no time of day: nothing to send
});

// The check against a fake database: what it reads and writes.
test('the per-minute check: one read when nothing is due; claims before sending; done plans leave the index', async () => {
  const hex = (n: number) => n.toString(16).padStart(24, '0');
  let plans: any[] = [];
  const reads: any[] = [], writes: any[] = [];
  const chain = (v: any) => { const c: any = { select: () => c, limit: () => c, lean: async () => v }; return c; };
  const M: any = mongoose.Model;
  const oldFind = M.find, oldUpdate = M.updateOne;
  M.find = function (this: any, q: any) {
    reads.push([this.modelName, q]);
    if (this.modelName === 'PushSubscription') return chain([]);   // no devices: nothing goes out
    const lim = q?.['plan.alertAt']?.$lte?.getTime();
    return chain(plans.filter(p => p.plan.alertAt && p.plan.alertAt.getTime() <= lim));
  };
  M.updateOne = async function (this: any, q: any, u: any) {
    writes.push([q, u]);
    const p = plans.find(x => String(x._id) === String(q._id) && x.plan.alertAt === q['plan.alertAt']);
    if (!p) return { matchedCount: 0, modifiedCount: 0 };
    p.plan = { ...p.plan, ...Object.fromEntries(Object.entries(u.$set).map(([k, v]) => [k.replace('plan.', ''), v])) };
    return { matchedCount: 1, modifiedCount: 1 };
  };
  try {
    const { checkAlerts } = await import('@/lib/notify/send');
    const r0 = await checkAlerts(S - 30 * MIN);
    assert.deepEqual(r0, { due: 0, sent: 0 });
    assert.equal(reads.length, 1);
    assert.equal(writes.length, 0);

    plans = [
      { _id: new mongoose.Types.ObjectId(hex(1)), userId: 'u', activity: { name: '체중', title: '' },
        start: { datetime: new Date(S), timezoneOffset: 0, hour: '7:00' }, plan: { state: 'open', notify: 'both', sent: [], alertAt: new Date(S - 10 * MIN) } },
      { _id: new mongoose.Types.ObjectId(hex(2)), userId: 'u', activity: { name: 'Gone' },
        start: { datetime: new Date(S), timezoneOffset: 0, hour: '7:00' }, plan: { state: 'done', notify: 'start', sent: [], alertAt: new Date(S - 10 * MIN) } },
    ];
    reads.length = 0; writes.length = 0;
    await checkAlerts(S - 10 * MIN);
    assert.equal(plans[0].plan.alertAt.getTime(), S);          // moved on to the start
    assert.deepEqual(plans[0].plan.sent, [sentKey('before', S)]);
    assert.equal(plans[1].plan.alertAt, null);                 // a done plan is taken off
    assert.ok(writes.every(([, u]) => !('updatedAt' in u.$set)));   // the plan's version is untouched
  } finally {
    M.find = oldFind; M.updateOne = oldUpdate;
  }
});
