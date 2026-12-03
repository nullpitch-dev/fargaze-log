// Monthly days 29–31 in short months and the weekend move (29 Nov); lunar dates.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shiftedDay } from '@/lib/entry/repeats';
import { lunarOf } from '@/lib/entry/lunar';

const mi = (y: number, m: number) => y * 12 + (m - 1);

test('day 31 in a 30-day month: skip, last day, or the 1st of the next', () => {
  assert.equal(shiftedDay(mi(2026, 4), 31, null), null);
  assert.equal(shiftedDay(mi(2026, 4), 31, null, 'last'), '2026-04-30');
  assert.equal(shiftedDay(mi(2026, 4), 31, null, 'next'), '2026-05-01');
});

test('February: day 29 in a leap year and not', () => {
  assert.equal(shiftedDay(mi(2028, 2), 29, null), '2028-02-29');
  assert.equal(shiftedDay(mi(2026, 2), 29, null, 'last'), '2026-02-28');
});

test('a weekend day moves to the Friday before or the Monday after', () => {
  // 21 Nov 2026 is a Saturday
  assert.equal(shiftedDay(mi(2026, 11), 21, 'before'), '2026-11-20');
  assert.equal(shiftedDay(mi(2026, 11), 21, 'after'), '2026-11-23');
  assert.equal(shiftedDay(mi(2026, 12), 21, 'before'), '2026-12-21');   // a Monday stays
});

test('lunar: 설날 2025 is 1/1', () => {
  const l = lunarOf('2025-01-29');
  assert.ok(l, 'this Node has the Korean calendar');
  assert.equal(l!.month, 1);
  assert.equal(l!.day, 1);
});
