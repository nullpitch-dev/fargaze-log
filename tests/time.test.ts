// Zone codes vs the place's real clock (2 Dec: BST on a December day).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { zoneCodeFor, zoneFits } from '@/lib/entry/time';

const zones = [
  { code: 'GMT', offsetUTC: 0, ianaTimezone: 'Europe/London' },
  { code: 'BST', offsetUTC: 1, ianaTimezone: 'Europe/London' },
  { code: 'KST', offsetUTC: 9, ianaTimezone: 'Asia/Seoul' },
];

test('GMT in winter, BST in summer', () => {
  assert.equal(zoneFits('Europe/London', '2026-12-02', '18:00', 0), true);
  assert.equal(zoneFits('Europe/London', '2026-12-02', '18:00', 1), false);
  assert.equal(zoneFits('Europe/London', '2026-07-01', '10:30', 1), true);
  assert.equal(zoneFits('Europe/London', '2026-07-01', '10:30', 0), false);
  assert.equal(zoneCodeFor('Europe/London', '2026-12-02', '18:00', zones), 'GMT');
  assert.equal(zoneCodeFor('Europe/London', '2026-07-01', '10:30', zones), 'BST');
});

test('the hour the clocks go back fits both', () => {
  assert.equal(zoneFits('Europe/London', '2026-10-25', '1:30', 1), true);
  assert.equal(zoneFits('Europe/London', '2026-10-25', '1:30', 0), true);
});

test('a place with no summer time; no time given reads as noon', () => {
  assert.equal(zoneFits('Asia/Seoul', '2026-07-01', '18:30', 9), true);
  assert.equal(zoneFits('Europe/London', '2026-07-01', '', 1), true);
  assert.equal(zoneFits('Europe/London', '2026-07-01', '', 0), false);
});
