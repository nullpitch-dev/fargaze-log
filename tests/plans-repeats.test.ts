// 4 Dec: renames reach open plans and repeat rules (planFollow.ts); repeats with an end are
// made in full (repeats.ts horizonFor / fillDue).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { replaceAt } from '@/lib/admin/planFollow';
import { fillDue, horizonFor, occurrences } from '@/lib/entry/repeats';

test('replaceAt: a field, a list of strings, a field in each person', () => {
  const d: any = { activity: { name: '수면' }, bowel: { quality: ['좋음', '보통'] }, people: [{ method: '대면' }, { method: '타인' }] };
  assert.equal(replaceAt(d, 'activity.name', '수면', '잠'), true);
  assert.equal(d.activity.name, '잠');
  assert.equal(replaceAt(d, 'bowel.quality', '보통', '좋음'), true);
  assert.deepEqual(d.bowel.quality, ['좋음']);                    // a merge keeps it once
  assert.equal(replaceAt(d, 'people.method', '타인', 'Others'), true);
  assert.deepEqual(d.people.map((p: any) => p.method), ['대면', 'Others']);
  assert.equal(replaceAt(d, 'activity.name', '없음', 'x'), false);
});

test('replaceAt: place details move with the place name', () => {
  const d: any = { location: { activity: '회사 - 회의실 1' }, transport: { from: '회사', to: '회사앞' } };
  replaceAt(d, 'location.activity', '회사', 'Office', true);
  replaceAt(d, 'transport.from', '회사', 'Office', true);
  replaceAt(d, 'transport.to', '회사', 'Office', true);
  assert.deepEqual([d.location.activity, d.transport.from, d.transport.to], ['Office - 회의실 1', 'Office', '회사앞']);
});

test('replaceAt: ingredients inside each food', () => {
  const f: any = { food: { foods: [{ ingredients: ['커피', '우유'] }, { ingredients: ['물'] }] } };
  assert.equal(replaceAt(f, 'food.foods.ingredients', '커피', 'Coffee'), true);
  assert.deepEqual(f.food.foods[0].ingredients, ['Coffee', '우유']);
});

test('a weekly repeat with an end is made in full; ends never: 60 days', () => {
  const weekly = { freq: 'weekly', interval: 1, weekdays: [1], from: '2026-12-07' } as any;
  assert.equal(horizonFor(weekly, '2026-12-04'), 60);
  assert.equal(horizonFor({ ...weekly, until: '2027-06-30' }, '2026-12-04'), 208);
  assert.equal(horizonFor({ ...weekly, count: 40 }, '2026-12-04'), 3660);
  assert.equal(occurrences({ ...weekly, count: 40 }, '2036-12-04').length, 40);
});

test('when a rule is topped up', () => {
  const r = { freq: 'weekly', interval: 1 };
  assert.equal(fillDue({ ...r, filledUntil: null }, '2026-12-04'), true);
  assert.equal(fillDue({ ...r, filledUntil: '2027-01-10' }, '2026-12-04'), true);    // ends never: < 45 days left
  assert.equal(fillDue({ ...r, filledUntil: '2027-02-01' }, '2026-12-04'), false);
  assert.equal(fillDue({ ...r, until: '2027-06-30', filledUntil: '2027-02-02' }, '2026-12-04'), true);   // made before 4 Dec: grows now
  assert.equal(fillDue({ ...r, until: '2027-06-30', filledUntil: '2027-06-30' }, '2026-12-04'), false);  // all made
  assert.equal(fillDue({ ...r, count: 40, filledUntil: '9999-12-31' }, '2026-12-04'), false);           // "after N times" all made
});

test('a repeat saved on a day off its rule: the first occurrence is the Monday after (4 Dec)', () => {
  const rule: any = { freq: 'monthly', interval: 1, from: '2026-12-05', monthDay: 5, monthShift: 'after' };
  assert.notEqual(occurrences(rule, rule.from)[0], rule.from);        // the plan on Sat 5 Dec isn't kept
  assert.deepEqual(occurrences(rule, '2027-02-28'), ['2026-12-07', '2027-01-05', '2027-02-05']);
  const onDay: any = { ...rule, from: '2027-01-05' };
  assert.equal(occurrences(onDay, onDay.from)[0], onDay.from);       // on a rule date: kept
});

test('Coming up: a plan\'s day where the viewer is (4 Dec)', async () => {
  const { dayHere } = await import('@/lib/entry/time');
  // 06:00 KST (+9) on Sat 5 Dec = 21:00 GMT on Fri 4 Dec
  const kst = { year: 2026, month: 12, day: 5, hour: '06:00', datetime: new Date('2026-12-05T06:00:00Z'), timezoneOffset: 9 };
  assert.equal(dayHere(kst, 'Europe/London'), '2026-12-04');
  assert.equal(dayHere(kst, 'Asia/Seoul'), '2026-12-05');
  assert.equal(dayHere({ year: 2026, month: 12, day: 5, hour: '' }, 'Europe/London'), '2026-12-05');   // all day
});
