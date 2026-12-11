// Offline edits merged into the record as it is now (11 Dec).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeEdit, nothingChanged } from '@/lib/records/mergeEdit';

const pt = (date: string, hour: string) => ({ date, hour, timezone: 'GMT' });
// Hyoje's golf round: opened while going, the score and title typed at the club house; End now
// was pressed first and reached the server first.
const base = { activity: { name: '골프', title: 'ㅇㅇㅇ 라운드', category: '운동' }, start: pt('2026-12-11', '08:00'), end: pt('', ''), golf: { score: '' } };
const edited = { ...base, activity: { ...base.activity, title: 'ㅇㅇㅇ 라운드 (Blue)' }, golf: { score: '92' } };
const now = { ...base, end: pt('2026-12-11', '13:10') };   // End now, already on the server

test('only the phone\'s changes are applied; End now stays', () => {
  const m = mergeEdit(now, base, edited);
  assert.deepEqual(m.end, pt('2026-12-11', '13:10'));
  assert.equal(m.activity.title, 'ㅇㅇㅇ 라운드 (Blue)');
  assert.equal(m.activity.category, '운동');
  assert.deepEqual(m.golf, { score: '92' });
});

test('field by field inside a part: a changed hour keeps the date as it is now', () => {
  const b = { start: pt('2026-12-11', '08:00') };
  const e = { start: pt('2026-12-11', '08:15') };
  const c = { start: pt('2026-12-12', '08:00') };         // moved a day elsewhere meanwhile
  assert.deepEqual(mergeEdit(c, b, e).start, pt('2026-12-12', '08:15'));
});

test('the same field changed in both places: the phone wins', () => {
  const m = mergeEdit({ ...now, activity: { ...now.activity, title: 'other device' } }, base, edited);
  assert.equal(m.activity.title, 'ㅇㅇㅇ 라운드 (Blue)');
});

test('lists are taken whole when changed', () => {
  const b = { people: [{ target: 'A' }] }, e = { people: [{ target: 'A' }, { target: 'B' }] }, c = { people: [{ target: 'C' }] };
  assert.deepEqual(mergeEdit(c, b, e).people, [{ target: 'A' }, { target: 'B' }]);
  assert.deepEqual(mergeEdit(c, b, b).people, [{ target: 'C' }]);
});

test('nothing changed', () => {
  assert.equal(nothingChanged(base, { ...base }), true);
  assert.equal(nothingChanged(base, edited), false);
});
