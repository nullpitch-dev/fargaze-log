// Whole meal portions with pins (11 Dec): the proposal's worked example.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { added, even, rebalance, removed, togglePin, typed } from '@/lib/records/portions';

const r = (xs: any[]) => xs.map(x => (typeof x.portion === 'number' ? Math.round(x.portion * 10) / 10 : x.portion));
const meal = (): any[] => [{ item: '계란 오믈렛', portion: 57 }, { item: '아보카도', portion: 43 }];

test('a new food: an equal share, the others shrink keeping their ratio', () => {
  const out = added([{ item: '' } as any, ...meal()], 0);
  assert.deepEqual(r(out), [33.3, 38, 28.7]);
  assert.equal(Math.round(out.reduce((a, x: any) => a + x.portion, 0)), 100);
});

test('typing pins that food; the unpinned share the rest', () => {
  const three = added([{ item: '' } as any, ...meal()], 0);
  const out = typed(three, 2, 50);
  assert.equal(out[2].pinned, true);
  assert.equal(out[2].portion, 50);
  assert.equal(Math.round((out[0].portion as number) + (out[1].portion as number)), 50);
  assert.ok(Math.abs((out[1].portion as number) / (out[0].portion as number) - 38 / 33.3) < 0.01, 'ratio kept');
});

test('Even: unpinned equal shares of what the pinned leave', () => {
  const out = even(typed(added([{ item: '' } as any, ...meal()], 0), 2, 50));
  assert.deepEqual(r(out), [25, 25, 50]);
});

test('a pinned food is left alone when another is added or removed', () => {
  const pinned = typed(meal(), 0, 70);                  // 70 pinned, 30 free
  const withNew = added([{ item: '' } as any, ...pinned], 0);  // new 33.3, the free one 0 → nothing left for it
  assert.equal(withNew[1].portion, 70);
  const gone = removed([withNew[1], withNew[2]]);       // the new one removed again
  assert.deepEqual(r(gone), [70, 30]);
});

test('an emptied box stays empty while typing (nothing moves)', () => {
  const out = typed(meal(), 0, '');
  assert.equal(out[0].portion, '');
  assert.equal(out[1].portion, 43);
});

test('pinned over 100%: nothing moves (Portions shows red)', () => {
  const both = typed(typed(meal(), 0, 80), 1, 40);
  assert.deepEqual(r(both), [80, 40]);
  assert.deepEqual(r(rebalance([...both, { item: 'x', portion: 10 } as any])), [80, 40, 10]);
});

test('a pin can be released; its portion stays', () => {
  const out = togglePin(typed(meal(), 0, 70), 0);
  assert.equal(out[0].pinned, false);
  assert.equal(out[0].portion, 70);
});
