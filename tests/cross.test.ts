// 16 Dec (Design §15.25, Hyoje): a new record's cross activity — a running 여행(기간) /
// 출장(기간) gives 여행 / 출장; else the record before carries over; else 평시.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { covers, periodNames, pickCross } from '@/lib/entry/cross';

const N = { defaultCross: '평시', periodSuffix: '(기간)' };
const pt = (date: string, hour = '') => {
  const [y, m, d] = date.split('-').map(Number);
  const [h, mi] = hour ? hour.split(':').map(Number) : [0, 0];
  return { year: y, month: m, day: d, hour, timezone: 'GMT', timezoneOffset: 0, datetime: hour ? new Date(Date.UTC(y, m - 1, d, h, mi)) : null };
};
const at = (date: string, hour: string) => { const [y, m, d] = date.split('-').map(Number); const [h, mi] = hour.split(':').map(Number); return Date.UTC(y, m - 1, d, h, mi); };
const map = periodNames(['여행(기간)', '출장(기간)', '독서(기간)', '여행', '골프'], ['평시', '여행', '출장', '골프', '업무'], '(기간)');

test('only periods named after a cross activity count (no names in the code)', () => {
  assert.deepEqual([...map.entries()], [['여행(기간)', '여행'], ['출장(기간)', '출장']]);
});

test('a running 여행(기간) gives 여행 — all-day, timed, or not ended yet', () => {
  const trip = { _id: 'p', activity: { name: '여행(기간)' }, start: pt('2026-12-20'), end: pt('2026-12-27') };
  assert.ok(covers(trip, at('2026-12-27', '22:00')));      // an all-day end lasts its day
  assert.ok(!covers(trip, at('2026-12-28', '08:00')));
  const s = pickCross(at('2026-12-22', '09:00'), [trip], map, [{ _id: 'r', activity: { name: '아침 식사', crossActivity: '평시' }, start: pt('2026-12-22', '7:40') }], N);
  assert.deepEqual(s, { value: '여행', from: 'period', period: '여행(기간)' });
  const going = { _id: 'q', activity: { name: '출장(기간)' }, start: pt('2026-12-16', '6:00'), end: {} };
  assert.equal(pickCross(at('2026-12-16', '12:00'), [going], map, [], N).value, '출장');
});

test('no period: the record before carries over (업무 stays 업무); periods themselves are skipped', () => {
  const before = [
    { _id: 'a', activity: { name: '출근', crossActivity: '업무' }, start: pt('2026-12-16', '8:10') },
    { _id: 'b', activity: { name: '독서(기간)', crossActivity: '평시' }, start: pt('2026-12-16', '9:00') },
    { _id: 'c', activity: { name: '저녁', crossActivity: '평시' }, start: pt('2026-12-16', '19:00') },   // after the start
  ];
  assert.deepEqual(pickCross(at('2026-12-16', '12:00'), [], map, before, N), { value: '업무', from: 'previous' });
});

test('nothing before: the default; the record being edited is never its own suggestion', () => {
  assert.deepEqual(pickCross(at('2026-12-16', '12:00'), [], map, [], N), { value: '평시', from: 'default' });
  const self = [{ _id: 'me', activity: { name: '점심', crossActivity: '골프' }, start: pt('2026-12-16', '11:00') }];
  assert.equal(pickCross(at('2026-12-16', '12:00'), [], map, self, N, 'me').value, '평시');
});
