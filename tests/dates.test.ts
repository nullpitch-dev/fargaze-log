// Since Then's years / months / days and notes; How Often's months back (28 Nov).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { noteFor, ymdBetween } from '@/lib/insights/since-then';
import { monthsBack } from '@/lib/insights/how-often';

test('whole months first, then days', () => {
  assert.deepEqual(ymdBetween('2026-01-31', '2026-03-01'), { y: 0, m: 1, d: 1 });
  assert.deepEqual(ymdBetween('2018-03-03', '2026-11-28'), { y: 8, m: 8, d: 25 });
  // 29 Feb's anniversary in a year without one is 28 Feb: one whole year
  assert.deepEqual(ymdBetween('2024-02-29', '2025-02-28'), { y: 1, m: 0, d: 0 });
});

test('quiet notes near round numbers', () => {
  assert.equal(noteFor('2026-01-01', '2026-01-01'), null);   // day 0: nothing to say
  assert.equal(noteFor('2024-03-01', '2026-11-23'), '1,000 days in 3 days');
  assert.equal(noteFor('2017-11-29', '2026-11-29'), '9 years today');
});

test('months back keeps the day, clamped to the month', () => {
  assert.equal(monthsBack('2026-11-28', 3), '2026-08-28');
  assert.equal(monthsBack('2026-03-31', 1), '2026-02-28');
  assert.equal(monthsBack('2026-01-15', 12), '2025-01-15');
});
