// How Long's Split (Design §15.30, Hyoje 18 Dec): each record's share, by Time Use's Split.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aroundWindows, splitLengths } from '@/lib/insights/how-long-split';
import { DEFAULT_NAMES } from '@/lib/names/names';

const at = (h: number, m = 0) => new Date(Date.UTC(2026, 11, 18, h, m));
let n = 0;
const doc = (name: string, from: Date, to: Date, extra: any = {}) => ({
  _id: `id${String(++n).padStart(4, '0')}`,
  activity: { category: 'X', name, crossActivity: '평시', relationship: '혼자', ...(extra.activity ?? {}) },
  start: { datetime: from, timezoneOffset: 0 }, end: { datetime: to, timezoneOffset: 0 },
  ...(extra.overlap ? { overlap: extra.overlap } : {}),
});
const mins = (m: Map<string, number>, d: any) => Math.round((m.get(d._id) ?? 0) / 60);
const none = new Set<string>();

test('alone: its whole length', () => {
  const v = doc('동영상 시청', at(18), at(19));
  assert.equal(mins(splitLengths([v], [], DEFAULT_NAMES, none), v), 60);
});

test('overlapping: shared, as Time Use (18:00–19:00 with a meal 18:30–19:15 → 45 min)', () => {
  const v = doc('동영상 시청', at(18), at(19)), meal = doc('식사', at(18, 30), at(19, 15));
  assert.equal(mins(splitLengths([v], [v, meal], DEFAULT_NAMES, none), v), 45);
});

test('one wholly inside it counts as an interruption, as in Time Use (§15.17)', () => {
  const v = doc('동영상 시청', at(18), at(19)), meal = doc('식사', at(18, 30), at(19));
  assert.equal(mins(splitLengths([v], [meal], DEFAULT_NAMES, none), v), 30);
});

test('an interruption takes the time in full; the card loses it', () => {
  const v = doc('동영상 시청', at(18), at(19)), call = doc('통화', at(18, 30), at(18, 50), { overlap: 'interrupt' });
  assert.equal(mins(splitLengths([v], [call], DEFAULT_NAMES, none), v), 40);
});

test('records Time Use leaves out take nothing; the card’s own always count', () => {
  const v = doc('동영상 시청', at(18), at(19));
  const theirs = doc('식사', at(18, 30), at(19), { activity: { relationship: '타인' } });
  assert.equal(mins(splitLengths([v], [theirs], DEFAULT_NAMES, none), v), 60);
  const hidden = doc('식사', at(18, 30), at(19));
  assert.equal(mins(splitLengths([v], [hidden], DEFAULT_NAMES, new Set(['식사'])), v), 60);
  const own = doc('부모님 통화', at(20), at(20, 30), { activity: { relationship: '타인' } });
  assert.equal(mins(splitLengths([own], [], DEFAULT_NAMES, none), own), 30);
});

test('the windows read around the card’s records join where they touch', () => {
  const a = doc('x', at(10), at(11)), b = doc('x', at(14), at(15));
  assert.equal(aroundWindows([a, b]).length, 1);                        // a day either side: one window
  assert.equal(aroundWindows([a, b], 60_000).length, 2);
});
