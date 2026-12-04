// Step 2 of the names (3 Dec): the Calendar's quiet / reading rows, Relationship, trips home
// and the save check follow the user's names — checked with an English set.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_NAMES, mergeNames } from '@/lib/names/names';
import { quietKeyOf, quietRowsOf } from '@/lib/calendar/quietRows';
import { relationshipOf } from '@/lib/records/relationship';
import { buildRecord, transportMissing } from '@/lib/records/form';
import { blankForm } from '@/lib/entry/forms';
import { buildCalendarEvents, resolveRange } from '@/lib/calendar/calendar';

const EN = mergeNames({
  quietWork: 'Workday', quietDrink: 'Drink', quietPlaces: ['Home', 'Office'], readingRows: ['Reading (period)'],
  relationship: { alone: 'Alone', together: 'Together', others: 'Others' }, othersMethod: 'Others',
  purpose: { commute: 'To work', home: 'Home trip' }, home: 'Home', transportCategory: 'Transport',
});

test('quiet rows: Korean defaults as before', () => {
  assert.equal(quietKeyOf('평일 업무', '회사', '혼자', DEFAULT_NAMES), 'workday');
  assert.equal(quietKeyOf('음료', '회사 - 회의실 1', '혼자', DEFAULT_NAMES), 'drinks');
  assert.equal(quietKeyOf('음료', '카페', '혼자', DEFAULT_NAMES), null);
  assert.equal(quietKeyOf('음료', '회사', '함께', DEFAULT_NAMES), null);   // only alone
  assert.deepEqual(quietRowsOf(DEFAULT_NAMES).map(r => r.label), ['평일 업무', '음료 @ 집, 회사, 사이트, 2단지']);
});

test('quiet rows follow other names', () => {
  assert.equal(quietKeyOf('Drink', 'Office - Room 2', 'Alone', EN), 'drinks');
  assert.equal(quietKeyOf('음료', '회사', '혼자', EN), null);
  assert.deepEqual(quietRowsOf(EN).map(r => r.label), ['Workday', 'Drink @ Home, Office']);
});

test('Relationship from People, in the user words', () => {
  assert.equal(relationshipOf([], DEFAULT_NAMES), '혼자');
  assert.equal(relationshipOf([{ method: '대면', category: '가족' }], DEFAULT_NAMES), '함께');
  assert.equal(relationshipOf([{ method: '타인', category: '가족' }, { method: '타인', category: '친구' }], DEFAULT_NAMES), '타인');
  assert.equal(relationshipOf([{ method: 'Others', category: 'Family' }], EN), 'Others');
  assert.equal(relationshipOf([{ method: 'Face', category: 'Family' }], EN), 'Together');
});

test('a trip home needs its return type', () => {
  const trip = { from: 'Office', to: 'Home', purpose: 'Home trip', method: 'Train', returnType: '' };
  assert.deepEqual(transportMissing(trip, EN), ['Return type']);
  assert.deepEqual(transportMissing(trip, DEFAULT_NAMES), []);
  assert.deepEqual(transportMissing({ from: '회사', to: '집', purpose: '귀가', method: '기차' }, DEFAULT_NAMES), ['Return type']);
});

test('the save check: a transport record needs its journey (English names)', () => {
  const ctx: any = { activityCategory: new Map([['Commute', 'Transport']]), sheetIsTruth: false, names: EN,
    zones: new Map([['GMT', { offset: 0, iana: 'Europe/London' }]]) };
  const f: any = { ...blankForm(), start: { date: '2026-12-03', hour: '8:00', timezone: 'GMT' }, end: { date: '2026-12-03', hour: '8:30', timezone: 'GMT' } };
  f.activity = { ...f.activity, category: 'Transport', name: 'Commute', crossActivity: 'Normal' };
  const r = buildRecord(f, null, ctx);
  assert.ok(r.problems.some((p: string) => p.startsWith('Journey: a Transport record needs its journey')), r.problems.join(' | '));
  assert.equal(r.doc.activity.relationship, 'Alone');
});

test('calendar events carry their reading / quiet marks, and the filters use them', () => {
  const at = (h: number) => ({ year: 2026, month: 12, day: 3, hour: `${h}:00`, timezone: 'GMT', timezoneOffset: 0, datetime: new Date(Date.UTC(2026, 11, 3, h)) });
  const doc = (id: string, name: string, place = '', relationship = 'Alone') => ({ _id: id, activity: { category: 'C', name, relationship }, location: { activity: place }, start: at(9), end: at(10) });
  const docs = [doc('a', 'Workday'), doc('b', 'Drink', 'Office'), doc('c', 'Reading (period)'), doc('d', 'Meeting')];
  const r = resolveRange('2026-12-03', '2026-12-03', 'Europe/London');
  const all = buildCalendarEvents(docs, r, Date.UTC(2026, 11, 3, 12), { names: EN }).events;
  assert.deepEqual(all.map(e => [e.id, e.quiet, e.reading]), [['a', 'workday', false], ['b', 'drinks', false], ['c', null, true], ['d', null, false]]);
  const some = buildCalendarEvents(docs, r, Date.UTC(2026, 11, 3, 12), { names: EN, excludeRows: ['drinks'], excludeReading: true }).events;
  assert.deepEqual(some.map(e => e.id), ['a', 'd']);
});
