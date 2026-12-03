// The names the code looks for (names-1): saved values over the defaults.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_NAMES, mergeNames } from '@/lib/names/names';

test('nothing saved: the defaults', () => {
  assert.deepEqual(mergeNames(undefined), DEFAULT_NAMES);
  assert.deepEqual(mergeNames({}), DEFAULT_NAMES);
});

test('saved values replace their defaults; others stay', () => {
  const n = mergeNames({ exerciseCategory: 'Exercise', sleep: { name: 'Sleep' }, quietPlaces: ['Home', ' Office '] });
  assert.equal(n.exerciseCategory, 'Exercise');
  assert.deepEqual(n.sleep, { category: DEFAULT_NAMES.sleep.category, name: 'Sleep' });
  assert.deepEqual(n.quietPlaces, ['Home', 'Office']);
  assert.equal(n.transportCategory, DEFAULT_NAMES.transportCategory);
});

test('a value of the wrong shape is ignored', () => {
  const n = mergeNames({ exerciseCategory: ['x'], quietPlaces: 'Home', sleep: 'Sleep', home: '  ' });
  assert.equal(n.exerciseCategory, DEFAULT_NAMES.exerciseCategory);
  assert.deepEqual(n.quietPlaces, DEFAULT_NAMES.quietPlaces);
  assert.deepEqual(n.sleep, DEFAULT_NAMES.sleep);
  assert.equal(n.home, DEFAULT_NAMES.home);
});

test('the defaults are not changed by a merge', () => {
  const n = mergeNames({ quietPlaces: ['A'] });
  n.backgroundWork.push('x');
  assert.notDeepEqual(DEFAULT_NAMES.backgroundWork, n.backgroundWork);
});
