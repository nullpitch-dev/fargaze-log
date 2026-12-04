// The save check (buildRecord): the wrong-zone warning (2 Dec).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildRecord } from '@/lib/records/form';
import { blankForm } from '@/lib/entry/forms';
import { DEFAULT_NAMES } from '@/lib/names/names';

const ctx: any = {
  activityCategory: new Map([['대변', '생리']]), sheetIsTruth: false, names: DEFAULT_NAMES,
  zones: new Map([['GMT', { offset: 0, iana: 'Europe/London' }], ['BST', { offset: 1, iana: 'Europe/London' }], ['UTC', { offset: 0 }]]),
};
const zoneWarnings = (date: string, hour: string, tz: string, base: any = null) => {
  const f: any = { ...blankForm(), start: { date, hour, timezone: tz }, end: { date, hour, timezone: tz } };
  f.activity = { ...f.activity, category: '생리', name: '대변', crossActivity: '평시' };
  return buildRecord(f, base, ctx).warnings.filter((w: string) => w.includes('zone'));
};

test('a code that is wrong for its day warns, naming the right one', () => {
  const w = zoneWarnings('2026-12-02', '18:00', 'BST');
  assert.equal(w.length, 2);   // start and end
  assert.match(w[0], /BST is wrong for 2026-12-02 \(Europe\/London uses GMT then\)/);
});

test('a code that fits, or a zone with no place, gives no warning', () => {
  assert.deepEqual(zoneWarnings('2026-12-02', '18:00', 'GMT'), []);
  assert.deepEqual(zoneWarnings('2026-07-01', '10:00', 'UTC'), []);
});

test('an old record left untouched does not warn', () => {
  const p = { year: 2026, month: 7, day: 1, hour: '10:30', timezone: 'GMT', timezoneOffset: 0, datetime: new Date(Date.UTC(2026, 6, 1, 10, 30)) };
  assert.deepEqual(zoneWarnings('2026-07-01', '10:30', 'GMT', { start: p, end: p }), []);
});
