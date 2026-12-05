// Time Use's splitting rules (27–29 Nov).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeTimeUse, toRecord } from '@/lib/insights/time-use';
import { DEFAULT_NAMES } from '@/lib/names/names';

const day = (h: number, m = 0) => Date.UTC(2026, 10, 2, h, m);
const rec = (name: string, from: number, to: number, category = 'X') => toRecord({
  activity: { category, name, crossActivity: '평시' },
  start: { datetime: new Date(from), timezoneOffset: 0 }, end: { datetime: new Date(to), timezoneOffset: 0 },
}, DEFAULT_NAMES)!;
const minutes = (r: ReturnType<typeof computeTimeUse>) => Object.fromEntries(
  r.categories.flatMap(c => c.items.map(a => [a.name, Math.round(a.seconds / 60)])));

test('overlaps split evenly', () => {
  const r = computeTimeUse([rec('저녁 준비', day(18), day(19)), rec('공부 봐주기', day(18, 30), day(19, 15))], day(0), day(24));
  assert.deepEqual(minutes(r), { '저녁 준비': 45, '공부 봐주기': 30 });
});

test('a record wholly inside another takes its time in full', () => {
  const r = computeTimeUse([rec('개발', day(10), day(12)), rec('대변', day(10, 30), day(10, 45))], day(0), day(24));
  assert.deepEqual(minutes(r), { '개발': 105, '대변': 15 });
});

test('background work gives way; the rest is routine work', () => {
  const r = computeTimeUse([rec('평일 업무', day(9), day(17)), rec('회의', day(10), day(11))], day(0), day(24));
  assert.deepEqual(minutes(r), { '일상 업무': 420, '회의': 60 });
});

test('recorded time is never counted twice', () => {
  const r = computeTimeUse([rec('A', day(8), day(10)), rec('B', day(9), day(11))], day(0), day(24));
  assert.equal(r.recordedSeconds, 3 * 3600);
});

// ── 5 Dec: overlaps as layers (§15.17) and Split | Sum ──────────────────────
const orec = (name: string, from: number, to: number, overlap?: 'interrupt' | 'share') => {
  const r = rec(name, from, to);
  return overlap ? { ...r, overlap } : r;
};

test('layers: interrupt pauses what runs; share joins the top layer (5 Dec)', () => {
  // 개발 08:00–09:00; 아침 준비 08:10–08:40 interrupts; 공부 봐주기 08:20–08:40 shares with it
  const r = computeTimeUse([
    orec('개발', day(8), day(9)),
    orec('아침 준비', day(8, 10), day(8, 40), 'interrupt'),
    orec('공부 봐주기', day(8, 20), day(8, 40), 'share'),
  ], day(0), day(24));
  assert.deepEqual(minutes(r), { '개발': 30, '아침 준비': 20, '공부 봐주기': 10 });
  // 공부 봐주기 interrupts instead: 아침 준비 pauses too
  const i = computeTimeUse([
    orec('개발', day(8), day(9)),
    orec('아침 준비', day(8, 10), day(8, 40), 'interrupt'),
    orec('공부 봐주기', day(8, 20), day(8, 40), 'interrupt'),
  ], day(0), day(24));
  assert.deepEqual(minutes(i), { '개발': 30, '아침 준비': 10, '공부 봐주기': 20 });
  // 아침 준비 shares with 개발, then 공부 봐주기 shares: three ways
  const s3 = computeTimeUse([
    orec('개발', day(8), day(9)),
    orec('아침 준비', day(8, 10), day(8, 40), 'share'),
    orec('공부 봐주기', day(8, 20), day(8, 40), 'share'),
  ], day(0), day(24));
  assert.deepEqual(minutes(s3), { '개발': 10 + 5 + 7 + 20, '아침 준비': 5 + 7, '공부 봐주기': 7 });
});

test('layers: stored choices override the shape (5 Dec)', () => {
  // 공부 봐주기 3 h holding 개발 2 h 50 m, chosen as SHARE → split, not all to 개발
  const share = computeTimeUse([orec('공부 봐주기', day(14), day(17)), orec('개발', day(14, 5), day(16, 55), 'share')], day(0), day(24));
  assert.deepEqual(minutes(share), { '공부 봐주기': 95, '개발': 85 });
  // 대변 inside 공부 봐주기, no choice → inferred interrupt
  const poo = computeTimeUse([orec('공부 봐주기', day(18), day(20)), orec('대변', day(18, 30), day(18, 45))], day(0), day(24));
  assert.deepEqual(minutes(poo), { '공부 봐주기': 105, '대변': 15 });
  // a partial overlap chosen as INTERRUPT: the later one takes the overlap
  const part = computeTimeUse([orec('저녁 준비', day(18), day(19)), orec('공부 봐주기', day(18, 30), day(19, 15), 'interrupt')], day(0), day(24));
  assert.deepEqual(minutes(part), { '저녁 준비': 30, '공부 봐주기': 45 });
});

test('layers: a paused record takes the time again when the layer above ends (5 Dec)', () => {
  const r = computeTimeUse([orec('개발', day(10), day(12)), orec('통화', day(10, 30), day(11), 'interrupt')], day(0), day(24));
  assert.deepEqual(minutes(r), { '개발': 90, '통화': 30 });
});

test('layers: a record that began before the period keeps its layer (5 Dec)', () => {
  // 개발 from 23:00 the day before; 대변 interrupts at 00:10 → only 대변 counts then
  const prevDay = (h: number, m = 0) => Date.UTC(2026, 10, 1, h, m);
  const r = computeTimeUse([orec('개발', prevDay(23), day(1)), orec('대변', day(0, 10), day(0, 20), 'interrupt')], day(0), day(24));
  assert.deepEqual(minutes(r), { '개발': 50, '대변': 10 });
});

test('Sum: each record its whole length, overlaps counted in each (5 Dec)', () => {
  const recs = [rec('이동', day(10), day(12)), rec('독서', day(10, 30), day(11, 30))];
  const split = computeTimeUse(recs, day(0), day(24));
  assert.deepEqual(minutes(split), { '이동': 60, '독서': 60 });
  const sum = computeTimeUse(recs, day(0), day(24), true, true, undefined, { mode: 'sum' });
  assert.deepEqual(minutes(sum), { '이동': 120, '독서': 60 });
  assert.equal(sum.mode, 'sum');
  assert.equal(sum.sumSeconds, 180 * 60);
  assert.equal(sum.recordedSeconds, 120 * 60);          // the clock is unchanged
  // Split's total is the recorded time
  assert.equal(split.sumSeconds, split.recordedSeconds);
});

test('Sum: background work as itself; the switches leave out those records (5 Dec)', () => {
  const recs = [rec('평일 업무', day(9), day(17)), rec('회의', day(10), day(11)), rec('수면', day(0), day(7))];
  const all = computeTimeUse(recs, day(0), day(24), true, true, undefined, { mode: 'sum' });
  assert.deepEqual(minutes(all), { '평일 업무': 480, '회의': 60, '수면': 420 });
  const off = computeTimeUse(recs, day(0), day(24), false, false, undefined, { mode: 'sum' });
  assert.deepEqual(minutes(off), { '회의': 60 });
});

test('Sum: each record told its whole time and its Split share (records pop-up, 5 Dec)', () => {
  const recs = [rec('이동', day(10), day(12)), rec('독서', day(10, 30), day(11, 30))];
  const sum = new Map<number, number>(), split = new Map<number, number>();
  computeTimeUse(recs, day(0), day(24), true, true,
    (i, ms) => split.set(i, (split.get(i) ?? 0) + ms),
    { mode: 'sum', onGiveSum: (i, ms) => sum.set(i, (sum.get(i) ?? 0) + ms) });
  assert.equal(sum.get(0), 120 * 60_000);
  assert.equal(split.get(0), 60 * 60_000);
});
