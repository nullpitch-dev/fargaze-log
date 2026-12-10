// Rows keep their keys when a new row goes in at the top (10 Dec), and when one is edited or removed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { alignKeys } from '@/app/records/_components/fields';

const counter = (start: number) => { let n = start; return () => ++n; };

test('a row added on top gets a new key; the others keep theirs', () => {
  const a = { item: 'a' }, b = { item: 'b' };
  assert.deepEqual(alignKeys([a, b], [1, 2], [{ item: '' }, a, b], counter(2)), [3, 1, 2]);
});

test('an edit keeps the row\'s key (a new object at the same place)', () => {
  const a = { item: 'a' }, b = { item: 'b' };
  assert.deepEqual(alignKeys([a, b], [1, 2], [a, { item: 'bb' }], counter(2)), [1, 2]);
});

test('a removed row takes its key with it', () => {
  const a = { item: 'a' }, b = { item: 'b' }, c = { item: 'c' };
  assert.deepEqual(alignKeys([a, b, c], [1, 2, 3], [a, c], counter(3)), [1, 3]);
});

test('the first render: a key each', () => {
  assert.deepEqual(alignKeys([], [], [{}, {}], counter(0)), [1, 2]);
});
