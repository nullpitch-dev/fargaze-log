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
