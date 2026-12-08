// Whole meal kept on the record (8 Dec): the form reopens ticked; the total with the tick off.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildRecord, fromRecord, wholeMealChanged } from '@/lib/records/form';
import { mealTotalText } from '@/lib/records/meal';
import { blankForm } from '@/lib/entry/forms';
import { DEFAULT_NAMES } from '@/lib/names/names';
import Log from '@/models/Log';

const ctx: any = {
  activityCategory: new Map([['아침 식사', '식음']]), sheetIsTruth: false, names: DEFAULT_NAMES,
  zones: new Map([['GMT', { offset: 0, iana: 'Europe/London' }]]),
};
const food = (item: string, amount: string, unit = '인분') => ({ item, amount, unit, note: '', ingredients: ['계란'] });
const meal = (foods: any[], wholeMeal?: boolean) => {
  const f: any = { ...blankForm(), start: { date: '2026-12-08', hour: '08:00', timezone: 'GMT' }, end: { date: '2026-12-08', hour: '08:20', timezone: 'GMT' } };
  f.activity = { ...f.activity, name: '아침 식사', crossActivity: '평시' };
  f.food = { ...f.food, type: '아침', foods, ...(wholeMeal === undefined ? {} : { wholeMeal }) };
  return buildRecord(f, null, ctx).doc as any;
};

test('the tick is saved with two or more foods, and read back', () => {
  const doc = meal([food('계란 오믈렛', '0.857'), food('아보카도', '0.643')], true);
  assert.equal(doc.food.wholeMeal, true);
  assert.equal(fromRecord(doc).food.wholeMeal, true);
});

test('no tick, or one food, saves nothing; an old record reads as off', () => {
  assert.equal(meal([food('a', '1'), food('b', '1')], false).food.wholeMeal, undefined);
  assert.equal(meal([food('a', '1')], true).food.wholeMeal, undefined);
  assert.equal(fromRecord({ food: { foods: [] } }).food.wholeMeal, false);
});

test('a tick-only edit is a change', () => {
  assert.equal(wholeMealChanged({ food: {} }, { food: { wholeMeal: true } }), true);
  assert.equal(wholeMealChanged({ food: { wholeMeal: true } }, { food: { wholeMeal: true } }), false);
  assert.equal(wholeMealChanged(null, { food: {} }), false);
});

test('the Log model keeps the field', () => {
  const o: any = new Log({ userId: 'x', food: { wholeMeal: true } }).toObject();
  assert.equal(o.food.wholeMeal, true);
});

test('the total: one unit, mixed units, missing amounts', () => {
  assert.equal(mealTotalText([food('a', '0.857'), food('b', '0.643')]), 'Total 1.5 인분');
  assert.equal(mealTotalText([food('a', '1'), food('b', '200', 'g')]), 'Total 1 인분 + 200 g');
  assert.equal(mealTotalText([food('a', '1'), food('b', '')]), '');
  assert.equal(mealTotalText([food('a', '1')]), '');
  assert.equal(mealTotalText([food('a', '1,000', 'g'), food('b', 'x', 'g')]), '');
});
