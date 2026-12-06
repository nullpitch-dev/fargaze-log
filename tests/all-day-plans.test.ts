// 6 Dec (Design v4.50, §15.7): an all-day plan means "sometime that day" — a plan until its
// day is over; a plan has no End.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kindOf } from '../src/lib/entry/save';
import { endAheadToPlanned } from '../src/lib/entry/drafts';

const day = (y: number, m: number, d: number, offset = 0) => ({ year: y, month: m, day: d, hour: '', datetime: null, timezoneOffset: offset });
const at = (iso: string) => Date.parse(iso);

test('an all-day entry is a plan until its day is over', () => {
  const now = at('2026-12-06T11:30:00Z');
  assert.equal(kindOf({ start: day(2026, 12, 6) }, now), 'plan');      // today
  assert.equal(kindOf({ start: day(2026, 12, 7) }, now), 'plan');      // tomorrow
  assert.equal(kindOf({ start: day(2026, 12, 5) }, now), 'record');    // yesterday
  // KST: 6 Dec ended at 15:00 London time.
  assert.equal(kindOf({ start: day(2026, 12, 6, 9) }, at('2026-12-06T14:59:00Z')), 'plan');
  assert.equal(kindOf({ start: day(2026, 12, 6, 9) }, at('2026-12-06T15:00:00Z')), 'record');
});

test('a timed entry is a plan only while its start is still to come', () => {
  const now = at('2026-12-06T11:30:00Z');
  const t = (iso: string) => ({ year: 2026, month: 12, day: 6, hour: iso.slice(11, 16), datetime: new Date(iso), timezoneOffset: 0 });
  assert.equal(kindOf({ start: t('2026-12-06T11:00:00Z') }, now), 'record');
  assert.equal(kindOf({ start: t('2026-12-06T12:00:00Z') }, now), 'plan');
});

test('a plan keeps no End: it becomes the planned end', () => {
  const now = at('2026-12-06T11:30:00Z');
  const doc: any = { start: day(2026, 12, 6), end: day(2026, 12, 6) };
  assert.equal(endAheadToPlanned(doc, [], now, true), true);
  assert.equal(doc.end.year, null);
  assert.equal(doc.plannedEnd.day, 6);
  // A record keeps an End that has come (Done on an all-day plan: End = its day).
  const rec: any = { start: day(2026, 12, 6), end: day(2026, 12, 6) };
  assert.equal(endAheadToPlanned(rec, [], now), false);
  assert.equal(rec.end.day, 6);
});
