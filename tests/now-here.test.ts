// 14 Dec (Hyoje: "Now should be shown the same way the Calendar does"): Now's times are the
// viewer's clock, with the record's own time and zone when they differ; its day is the viewer's.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { herePoint } from '@/lib/entry/home';
import { dayHere } from '@/lib/entry/time';

// A saved point: naive local wall clock + its offset (as the database keeps it).
const pt = (date: string, hour: string, offset: number, timezone: string) => {
  const [y, m, d] = date.split('-').map(Number);
  const [h, mi] = hour.split(':').map(Number);
  return { year: y, month: m, day: d, hour, timezone, timezoneOffset: offset, datetime: new Date(Date.UTC(y, m - 1, d, h, mi)) };
};

test('a KST record seen in London: 9:00, with its own 18:00 KST beside it', () => {
  assert.deepEqual(herePoint(pt('2026-12-14', '18:00', 9, 'KST'), 'Europe/London'), { date: '2026-12-14', hour: '9:00', own: '18:00 KST' });
});

test('a London record in London: no note', () => {
  assert.deepEqual(herePoint(pt('2026-12-14', '10:23', 0, 'GMT'), 'Europe/London'), { date: '2026-12-14', hour: '10:23', own: '' });
  assert.deepEqual(herePoint(pt('2026-07-01', '10:23', 1, 'BST'), 'Europe/London'), { date: '2026-07-01', hour: '10:23', own: '' });
});

test('done at 02:00 KST on the 15th is done on the 14th in London (Hyoje’s example)', () => {
  const end = pt('2026-12-15', '2:00', 9, 'KST');
  assert.equal(dayHere(end, 'Europe/London'), '2026-12-14');
  assert.deepEqual(herePoint(end, 'Europe/London'), { date: '2026-12-14', hour: '17:00', own: '2:00 KST' });
});

test('an all-day point keeps its own date; no point, nothing', () => {
  assert.deepEqual(herePoint({ year: 2026, month: 12, day: 15, hour: '', timezone: 'KST', timezoneOffset: 9 }, 'Europe/London'), { date: '2026-12-15', hour: '', own: '' });
  assert.equal(herePoint(null, 'Europe/London'), null);
});
