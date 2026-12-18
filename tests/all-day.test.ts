// Multi-day all-day plans and records (Design §15.28, Hyoje 18 Dec: the winter break).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { doneAsPlannedProblem, multiDayAllDay, runningAllDay, planActions, plannedOver, recordActions, suggestAt, atDays, atProblem, fromInputTime, toInputTime } from '@/lib/entry/allday';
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
  assert.deepEqual(planActions({ start: P('2026-12-18'), plannedEnd: null }, '2026-12-18'), { main: 'doneAllDay', menu: ['doneAllDay', 'doneNow', 'doneAt', 'startNow'] });
  assert.deepEqual(planActions({ start: P('2026-12-18', '9:00'), plannedEnd: P('2026-12-18', '10:00') }, '2026-12-18'), { main: 'startNow', menu: ['doneNow', 'doneAt', 'startedAsPlanned', 'startedAt', 'startNow'] });
});

test('running records: all day at both ends or timed at both ends', () => {
  // Started all day: End (all day); Ended as planned only from its end day.
  assert.deepEqual(recordActions(winter, '2026-12-20'), { main: 'endAllDay', menu: ['endAllDay'] });
  assert.deepEqual(recordActions(winter, '2027-01-05'), { main: 'endAllDay', menu: ['endedAsPlanned', 'endAllDay'] });
  // An old period (all day, no planned end)
  assert.deepEqual(recordActions({ start: P('2025-07-01'), plannedEnd: null }, '2026-12-20'), { main: 'endAllDay', menu: ['endAllDay'] });
  // Started with a time: as before, but a date-only planned end isn't offered (it would never close).
  assert.deepEqual(recordActions({ start: P('2026-12-18', '9:00'), plannedEnd: P('2026-12-18', '10:00') }, '2026-12-18'), { main: 'endNow', menu: ['endedAsPlanned', 'endedAtStart', 'endedAt', 'endNow'] });
  assert.deepEqual(recordActions({ start: P('2026-12-18', '9:00'), plannedEnd: P('2027-01-05') }, '2026-12-18'), { main: 'endNow', menu: ['endedAtStart', 'endedAt', 'endNow'] });
});

test('a record started all day counts as open for the save rules; plans as before v4.91', () => {
  const rec = { start: D('2026-12-18'), end: { year: null }, plannedEnd: D('2027-01-05') };
  assert.equal(isOpen(rec), true);
  assert.equal(isOpen({ start: D('2026-12-18'), end: { year: null }, plannedEnd: null }), false);   // as before
  assert.equal(isOpen({ start: D('2026-12-18', '9:00'), end: { year: null } }), true);              // as before
  const missing = ['Bowel is required for 대변'];
  assert.deepEqual(relaxOpen(rec, missing, []).problems, []);                 // may wait while running
  // Plans as before v4.91 (Hyoje, 18 Dec: a 식사 plan refused for Foods): a timed one with no end
  // time may wait; an all-day one (one day or many) may not.
  assert.deepEqual(relaxOpen(rec, missing, [], true).problems, missing);
  const timedPlan = { start: D('2026-12-18', '17:00'), end: { year: null, hour: null }, plannedEnd: null };
  assert.deepEqual(relaxOpen(timedPlan, missing, [], true).problems, []);
  assert.match(relaxOpen(timedPlan, missing, [], true).warnings[0], /^Bowel is required for 대변/);
  const timedPlanWithEnd = { start: D('2026-12-18', '17:00'), end: { year: null, hour: null }, plannedEnd: D('2026-12-18', '18:00') };
  assert.deepEqual(relaxOpen(timedPlanWithEnd, missing, [], true).problems, []);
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

// §15.29 (Hyoje, 18 Dec): a plan started late, a bill paid at 11:10 recorded at 12:00.
const now = { date: '2026-12-18', hour: '17:00' };
test('Started at… / Done at…: the planned time, unless still to come or none', () => {
  const pickup = { start: P('2026-12-18', '16:10'), plannedEnd: P('2026-12-18', '16:20') };
  assert.deepEqual(suggestAt('startedAt', pickup, now), { date: '2026-12-18', hour: '16:10' });
  assert.deepEqual(suggestAt('doneAt', { start: P('2026-12-18', '11:00') }, now), { date: '2026-12-18', hour: '11:00' });
  assert.deepEqual(suggestAt('startedAt', { start: P('2026-12-18', '18:00') }, now), now);   // still to come
  assert.deepEqual(suggestAt('doneAt', { start: P('2026-12-18') }, now), now);              // no start time
  assert.deepEqual(suggestAt('startedAt', { start: P('2026-12-17', '9:00') }, now), { date: '2026-12-17', hour: '9:00' });
});
test('Ended at…: the planned end if it has a time and has passed, else now', () => {
  assert.deepEqual(suggestAt('endedAt', { start: P('2026-12-17', '21:00'), plannedEnd: P('2026-12-17', '23:00') }, now), { date: '2026-12-17', hour: '23:00' });
  assert.deepEqual(suggestAt('endedAt', { start: P('2026-12-18', '16:00'), plannedEnd: P('2026-12-18', '18:00') }, now), now);
  assert.deepEqual(suggestAt('endedAt', { start: P('2026-12-17', '21:00'), plannedEnd: null }, now), now);
  assert.deepEqual(suggestAt('endedAt', { start: P('2026-12-18', '9:00'), plannedEnd: P('2027-01-05') }, now), now);   // date only
});
test('the box offers days up to today; Ended at… from the start day; refuses the future and before the start', () => {
  const reading = { start: P('2026-12-17', '21:00') };
  assert.deepEqual(atDays('endedAt', reading, '2026-12-18'), { min: '2026-12-17', max: '2026-12-18' });
  assert.deepEqual(atDays('startedAt', reading, '2026-12-18'), { max: '2026-12-18' });
  assert.equal(atProblem('endedAt', reading, { date: '2026-12-17', hour: '23:30' }, now), null);
  assert.equal(atProblem('endedAt', reading, { date: '2026-12-17', hour: '20:00' }, now), 'That’s before it started (21:00)');
  assert.equal(atProblem('startedAt', reading, { date: '2026-12-18', hour: '17:01' }, now), 'That time hasn’t come yet');
  assert.equal(atProblem('doneAt', reading, { date: '2026-12-18', hour: '' }, now), 'Pick a day and a time');
  assert.equal(toInputTime('9:05'), '09:05'); assert.equal(fromInputTime('09:05'), '9:05'); assert.equal(fromInputTime('16:15'), '16:15');
});

test('Done as planned on a timed plan, first, once its planned end has passed (v4.97)', () => {
  const pickup = { start: P('2026-12-18', '12:00'), plannedEnd: P('2026-12-18', '12:00') };
  assert.equal(plannedOver(pickup, { date: '2026-12-18', hour: '12:30' }), true);
  assert.equal(plannedOver(pickup, { date: '2026-12-18', hour: '11:59' }), false);
  const lesson = { start: P('2026-12-18', '9:00'), plannedEnd: P('2026-12-18', '10:00') };
  assert.equal(plannedOver(lesson, { date: '2026-12-18', hour: '9:30' }), false);       // under way
  assert.equal(plannedOver({ start: P('2026-12-18', '11:00'), plannedEnd: null }, { date: '2026-12-18', hour: '11:00' }), true);   // no end: its start
  assert.equal(plannedOver({ start: P('2026-12-18'), plannedEnd: null }, { date: '2026-12-19', hour: '9:00' }), false);           // all day: not this
  // (v4.99, audit) not with a date-only planned end, nor before its start
  assert.equal(plannedOver({ start: P('2026-12-18', '9:00'), plannedEnd: P('2026-12-18') }, { date: '2026-12-18', hour: '20:00' }), false);
  assert.equal(plannedOver({ start: P('2026-12-18', '16:00'), plannedEnd: P('2026-12-18', '10:00') }, { date: '2026-12-18', hour: '14:00' }), false);
  assert.deepEqual(planActions(pickup, '2026-12-18', true).menu, ['doneAsPlanned', 'doneNow', 'doneAt', 'startedAsPlanned', 'startedAt', 'startNow']);
  assert.equal(planActions(pickup, '2026-12-18', true).main, 'startNow');
  assert.ok(!planActions(pickup, '2026-12-18', false).menu.includes('doneAsPlanned'));
});

test('Done as planned refuses a timed plan with a date-only planned end (v5.00)', () => {
  assert.match(doneAsPlannedProblem({ start: P('2026-12-18', '9:00'), plannedEnd: P('2027-01-05') })!, /no time/);
  assert.equal(doneAsPlannedProblem({ start: P('2026-12-18', '9:00'), plannedEnd: P('2026-12-18', '10:00') }), null);
  assert.equal(doneAsPlannedProblem({ start: P('2026-12-18', '9:00'), plannedEnd: null }), null);
  assert.equal(doneAsPlannedProblem({ start: P('2026-12-18'), plannedEnd: P('2027-01-05') }), null);   // all day: its own rule
});
