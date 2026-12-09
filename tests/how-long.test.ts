// How Long (9 Dec): per-record average and median by window, Last, the record filter.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { computeHowLong, median, rowOf, shortLength } from '@/lib/insights/how-long';
import InsightSettings from '@/models/InsightSettings';

const item = { kind: 'activity' as const, category: '몸단장', name: '목욕' };
// A record: local wall clock as naive UTC + the point's offset (as the database keeps them).
const rec = (day: string, from: string, to: string, offS = 0, offE = offS, endDay = day) => {
  const [y, m, d] = endDay.split('-').map(Number);
  return {
    start: { datetime: new Date(`${day}T${from}:00Z`), timezoneOffset: offS },
    end: { datetime: new Date(`${endDay}T${to}:00Z`), timezoneOffset: offE, year: y, month: m, day: d },
  };
};

test('per record: a 1 h and a 2 h 목욕 on one day average 1.5 h (Hyoje)', () => {
  const rows = [rec('2026-12-01', '19:00', '20:00'), rec('2026-12-01', '21:00', '23:00')].map(rowOf) as any[];
  const c = computeHowLong(item, rows, '2026-12-09');
  const m1 = c.windows.find(w => w.key === '1m')!;
  assert.equal(m1.n, 2);
  assert.equal(m1.average, 5400);
  assert.equal(m1.median, 5400);
  assert.deepEqual(c.last, { day: '2026-12-01', seconds: 7200 });
});

test('windows by end day; median resists one forgotten record', () => {
  const rows = [
    rec('2026-11-20', '20:00', '20:20'), rec('2026-11-25', '20:00', '20:20'), rec('2026-11-28', '20:00', '05:20', 0, 0, '2026-11-29'),
    rec('2025-06-01', '20:00', '20:30'),
  ].map(rowOf) as any[];
  const c = computeHowLong(item, rows, '2026-12-09');
  const m1 = c.windows.find(w => w.key === '1m')!, y1 = c.windows.find(w => w.key === '1y')!, y3 = c.windows.find(w => w.key === '3y')!;
  assert.equal(m1.n, 3);
  assert.equal(m1.median, 1200);                         // 20m, though one ran 9h 20m
  assert.equal(Math.round(m1.average!), Math.round((1200 + 1200 + 33600) / 3));
  assert.equal(y1.n, 3);                                 // June 2025 is before 10 Dec 2025
  assert.equal(y3.n, 4);
  assert.equal(c.total, 4);
});

test('a window with no records has no average; future records left out', () => {
  const c = computeHowLong(item, [rowOf(rec('2027-01-01', '10:00', '11:00'))!], '2026-12-09');
  assert.equal(c.windows[0].average, null);
  assert.equal(c.last, null);
});

test('rowOf: each point\'s own offset; no real length → left out', () => {
  // A flight: 10:00 BST (UTC+1) → 13:00 KST (UTC+9) next day = 19 h.
  const r = rowOf(rec('2026-07-01', '10:00', '13:00', 1, 9, '2026-07-02'))!;
  assert.equal(r.seconds, 19 * 3600);
  assert.equal(r.day, '2026-07-02');
  assert.equal(rowOf(rec('2026-07-01', '10:00', '10:00')), null);     // zero length
  assert.equal(rowOf(rec('2026-07-01', '10:00', '09:00')), null);     // ends before it starts
  assert.equal(rowOf({ start: { datetime: new Date() }, end: {} }), null);
});

test('median: odd and even counts', () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([4, 1, 3, 2]), 2.5);
  assert.equal(median([]), null);
});

test('shortLength for the bars', () => {
  assert.equal(shortLength(22 * 60), '22m');
  assert.equal(shortLength(30), '1m');
  assert.equal(shortLength(99 * 60), '99m');
  assert.equal(shortLength(100 * 60), '1.7h');
  assert.equal(shortLength(12 * 3600), '12h');
  assert.equal(shortLength(2.1 * 86400), '2.1d');
});

test('insight_settings keeps howLong', () => {
  const o: any = new InsightSettings({ userId: 'u', howLong: [{ kind: 'title', title: '부모님 영상 통화', category: '교류', name: '영상 통화' }] }).toObject();
  assert.equal(o.howLong[0].title, '부모님 영상 통화');
});

test('loadHowLong: the query asks only for timed, ended records', async () => {
  const M: any = mongoose.Model;
  const keep = M.find;
  let q: any = null;
  M.find = function (filter: any) { q = filter; return { lean: async () => [rec('2026-12-08', '07:00', '07:12')] }; };
  try {
    const { loadHowLong } = await import('@/lib/insights/how-long-db');
    const [c] = await loadHowLong('u', [item], '2026-12-09');
    assert.equal(q.userId, 'u');
    assert.equal(q['activity.name'], '목욕');
    assert.deepEqual(q['start.hour'], { $nin: [null, ''] });
    assert.deepEqual(q['end.hour'], { $nin: [null, ''] });
    assert.equal(c.last!.seconds, 720);
  } finally { M.find = keep; }
});
