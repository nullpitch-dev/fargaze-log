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

// ── 5 Dec: parallel activities and Split | Sum ───────────────────────────────
const withParallel = { ...DEFAULT_NAMES, parallelActivities: ['공부 봐주기', '병행 식사'] };
const prec = (name: string, from: number, to: number) => toRecord({
  activity: { category: 'X', name, crossActivity: '평시' },
  start: { datetime: new Date(from), timezoneOffset: 0 }, end: { datetime: new Date(to), timezoneOffset: 0 },
}, withParallel)!;

test('a parallel activity nested in another splits evenly (5 Dec)', () => {
  // 개발 10–14 with 병행 식사 12–13 inside: 30 / 30 in that hour, not 60 to the meal
  const r = computeTimeUse([prec('개발', day(10), day(14)), prec('병행 식사', day(12), day(13))], day(0), day(24));
  assert.deepEqual(minutes(r), { '개발': 210, '병행 식사': 30 });
  // a parallel OUTER record splits too
  const o = computeTimeUse([prec('공부 봐주기', day(18), day(20)), prec('설거지', day(18, 30), day(19))], day(0), day(24));
  assert.deepEqual(minutes(o), { '공부 봐주기': 105, '설거지': 15 });
  // not parallel: the inner one still takes it all (29 Nov)
  const n = computeTimeUse([prec('개발', day(10), day(12)), prec('대변', day(10, 30), day(10, 45))], day(0), day(24));
  assert.deepEqual(minutes(n), { '개발': 105, '대변': 15 });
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
