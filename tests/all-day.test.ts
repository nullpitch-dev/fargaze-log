// Multi-day all-day plans and records (Design §15.28, Hyoje 18 Dec: the winter break).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { multiDayAllDay, runningAllDay, planActions, recordActions } from '@/lib/entry/allday';
import { isOpen } from '@/lib/entry/groups';
import { relaxOpen } from '@/lib/entry/drafts';
import { openListOf } from '@/lib/entry/home';
import { whyOf } from '@/lib/offline/outbox';

const P = (date: string, hour = '') => ({ date, hour, timezone: 'GMT' });
const D = (date: string, hour: string | null = null) => { const [y, m, d] = date.split('-').map(Number); return { year: y, month: m, day: d, hour }; };
const winter = { start: P('2026-12-18'), plannedEnd: P('2027-01-05') };

test('which plans and records are multi-day all-day', () => {
  assert.equal(multiDayAllDay(winter), true);
  assert.equal(multiDayAllDay({ start: P('2026-12-18'), plannedEnd: P('2026-12-18') }), false);   // one day
  assert.equal(multiDayAllDay({ start: P('2026-12-18'), plannedEnd: null }), false);
  assert.equal(multiDayAllDay({ start: P('2026-12-18', '9:00'), plannedEnd: P('2027-01-05') }), false);   // timed
  // Stored shape too
  assert.equal(runningAllDay({ start: D('2026-12-18'), end: { year: null }, plannedEnd: D('2027-01-05') }), true);
  assert.equal(runningAllDay({ start: D('2026-12-18'), end: D('2027-01-05'), plannedEnd: D('2027-01-05') }), false);   // ended
  assert.equal(runningAllDay({ start: D('2025-07-01'), end: { year: null }, plannedEnd: null }), false);   // an old period
});

test('a multi-day all-day plan: Start (all day); Started as planned from day 2; Done from its end day', () => {
  assert.deepEqual(planActions(winter, '2026-12-18'), { main: 'startAllDay', menu: ['startAllDay', 'startNow'] });
  assert.deepEqual(planActions(winter, '2026-12-20'), { main: 'startAllDay', menu: ['startedAllDay', 'startAllDay', 'startNow'] });
  assert.deepEqual(planActions(winter, '2027-01-05'), { main: 'doneAllDay', menu: ['doneAllDay', 'startedAllDay', 'startNow'] });
  assert.ok(!planActions(winter, '2026-12-18').menu.includes('doneAllDay'));   // the morning's mistake
});

test('other plans keep their buttons', () => {
  assert.deepEqual(planActions({ start: P('2026-12-18'), plannedEnd: null }, '2026-12-18'), { main: 'doneAllDay', menu: ['doneAllDay', 'doneNow', 'startNow'] });
  assert.deepEqual(planActions({ start: P('2026-12-18', '9:00'), plannedEnd: P('2026-12-18', '10:00') }, '2026-12-18'), { main: 'startNow', menu: ['doneNow', 'startedAsPlanned', 'startNow'] });
});

test('running records: all day at both ends or timed at both ends', () => {
  // Started all day: End (all day); Ended as planned only from its end day.
  assert.deepEqual(recordActions(winter, '2026-12-20'), { main: 'endAllDay', menu: ['endAllDay'] });
  assert.deepEqual(recordActions(winter, '2027-01-05'), { main: 'endAllDay', menu: ['endedAsPlanned', 'endAllDay'] });
  // An old period (all day, no planned end)
  assert.deepEqual(recordActions({ start: P('2025-07-01'), plannedEnd: null }, '2026-12-20'), { main: 'endAllDay', menu: ['endAllDay'] });
  // Started with a time: as before, but a date-only planned end isn't offered (it would never close).
  assert.deepEqual(recordActions({ start: P('2026-12-18', '9:00'), plannedEnd: P('2026-12-18', '10:00') }, '2026-12-18'), { main: 'endNow', menu: ['endedAsPlanned', 'endedAtStart', 'endNow'] });
  assert.deepEqual(recordActions({ start: P('2026-12-18', '9:00'), plannedEnd: P('2027-01-05') }, '2026-12-18'), { main: 'endNow', menu: ['endedAtStart', 'endNow'] });
});

test('a record started all day counts as open for the save rules; a plan never does', () => {
  const rec = { start: D('2026-12-18'), end: { year: null }, plannedEnd: D('2027-01-05') };
  assert.equal(isOpen(rec), true);
  assert.equal(isOpen({ start: D('2026-12-18'), end: { year: null }, plannedEnd: null }), false);   // as before
  assert.equal(isOpen({ start: D('2026-12-18', '9:00'), end: { year: null } }), true);              // as before
  const missing = ['Bowel is required for 대변'];
  assert.deepEqual(relaxOpen(rec, missing, []).problems, []);                 // may wait while running
  assert.deepEqual(relaxOpen(rec, missing, [], true).problems, missing);      // a plan: unchanged
});

test('Now: started all day → In progress on its day, Ongoing after; old ones as before', () => {
  const rec = { start: D('2026-12-18'), end: { year: null }, plannedEnd: D('2027-01-05') };
  const at = (today: string, yesterday: string, r: any = rec) => openListOf(r, '2026-12-18', today, yesterday, '수면');
  assert.equal(at('2026-12-18', '2026-12-17'), 'inProgress');   // was hidden (the winter break)
  assert.equal(at('2026-12-19', '2026-12-18'), 'ongoing');
  const old = { start: D('2026-12-18'), end: { year: null }, plannedEnd: null };
  assert.equal(at('2026-12-18', '2026-12-17', old), null);       // v4.50: done on its day
  assert.equal(at('2026-12-19', '2026-12-18', old), 'ongoing');  // a period
  assert.equal(at('2026-12-18', '2026-12-17', { start: D('2026-12-18', '9:00'), end: { year: null } }), 'inProgress');
});

test('On phone says why the page kept it (§15.28.5)', () => {
  const abort = Object.assign(new Error('x'), { name: 'AbortError' });
  assert.equal(whyOf('/api/entry/plans/abc?x=1', abort, 5000, 'PUT'), "The server didn't answer within 5 s (saving a plan)");
  assert.equal(whyOf('/api/entry/plans/abc/confirm', abort, 6000, 'POST'), "The server didn't answer within 6 s (starting or finishing a plan)");
  assert.equal(whyOf('https://log.fargaze.co/api/entry/check', new TypeError('Failed to fetch'), 2500, 'POST'), 'Couldn’t reach the server (checking the form)');
  assert.equal(whyOf('/api/records/abc', abort, 8000), "The server didn't answer within 8 s (opening a record)");
});
