// The save rules as a table (Hyoje, 18 Dec: a 식사 plan was suddenly refused for Foods after a
// change elsewhere). Every kind of entry × each situation → what saving does with the
// activity's required details: refused, waits (saved, with a note), or fine. Pinned to the
// behaviour before 18 Dec (checked by running this file against 7417183); rows marked NEW are
// the changes Hyoje agreed on 18 Dec (§15.28). A row that starts failing means a change in the
// save rules: intended ones update the row and say so in the delivery; others are bugs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

// ── A fake database: only what the save check reads ────────────────────────
const ACTS = [
  { name: '식사', category: '식음', groups: { required: ['foods'] } },
  { name: '독서', category: '취미', groups: null },
];
const chain = (v: any) => {
  const c: any = { select: () => c, sort: () => c, limit: () => c, session: () => c, lean: async () => v, then: (ok: any, no: any) => Promise.resolve(v).then(ok, no) };
  return c;
};
const table = (name: string): any[] => name === 'ActivityMaster' ? ACTS
  : name === 'TimezoneMaster' ? [{ code: 'GMT', offsetUTC: 0, ianaTimezone: 'Europe/London' }]
  : name === 'Log' || name === 'LogPlan' || name === 'NameSettings' ? []
  : [{}];                                     // the other lists: not empty (their check is not under test)
const M: any = mongoose.Model;
M.find = function (this: any) { return chain(table(this.modelName)); };
M.findOne = function (this: any) { return chain(table(this.modelName)[0] ?? null); };

// ── Entries ────────────────────────────────────────────────────────────────
const NOW = Date.UTC(2026, 11, 18, 14, 0);   // Fri 18 Dec 2026, 14:00 London
const pt = (date = '', hour = '') => ({ date, hour, timezone: date ? 'GMT' : '' });
const TODAY = '2026-12-18', TOMORROW = '2026-12-19';
async function form(name: string, start: any, end: any, plannedEnd: any = pt()) {
  const { blankForm } = await import('@/lib/entry/forms');
  const f: any = blankForm();
  f.activity = { ...f.activity, category: ACTS.find(a => a.name === name)!.category, name, crossActivity: '평시', relationship: '혼자' };
  f.start = start; f.end = end; f.plannedEnd = plannedEnd;
  return f;
}
const REQ = /^Foods is required for 식사/;
/** What saving does with the missing Foods. */
async function verdict(name: string, start: any, end: any, opts: { plannedEnd?: any; kind?: 'plan' | 'record'; base?: any } = {}) {
  const { checkEntry } = await import('@/lib/entry/save');
  const c = await checkEntry('u', await form(name, start, end, opts.plannedEnd), { now: NOW, kind: opts.kind, base: opts.base });
  const required = c.problems.some(p => REQ.test(p)) ? 'refused' : c.warnings.some(w => REQ.test(w)) ? 'waits' : 'fine';
  return { kind: c.kind, required, open: !c.doc.end?.year };
}
// A stored base (what's being edited or ended), as the database keeps it.
const D = (date: string, hour: string | null = null) => { const [y, m, d] = date.split('-').map(Number); return { year: y, month: m, day: d, hour, timezoneOffset: 0, datetime: new Date(Date.UTC(y, m - 1, d, ...(hour ? hour.split(':').map(Number) : [0, 0]) as [number, number])) }; };
const NOEND = { year: null, month: null, day: null, hour: null };

const ROWS: [string, () => Promise<any>, { kind: string; required: string; open?: boolean }][] = [
  // New entries (kind from the time)
  ['record, timed, ended',                    () => verdict('식사', pt(TODAY, '12:00'), pt(TODAY, '13:00')), { kind: 'record', required: 'waits', open: false }],   // marked to fill in (29 Nov)
  ['record, timed, still going',              () => verdict('식사', pt(TODAY, '12:00'), pt()), { kind: 'record', required: 'waits', open: true }],
  ['record, timed, end still to come',        () => verdict('식사', pt(TODAY, '12:00'), pt(TODAY, '18:00')), { kind: 'record', required: 'waits', open: true }],
  ['record, other activity (nothing required)', () => verdict('독서', pt(TODAY, '12:00'), pt(TODAY, '13:00')), { kind: 'record', required: 'fine', open: false }],
  ['plan, timed, no end (the 18 Dec bug)',    () => verdict('식사', pt(TODAY, '17:00'), pt()), { kind: 'plan', required: 'waits', open: true }],
  ['plan, timed, planned end',                () => verdict('식사', pt(TODAY, '17:00'), pt(), { plannedEnd: pt(TODAY, '18:00') }), { kind: 'plan', required: 'waits', open: true }],
  ['plan, timed, tomorrow',                   () => verdict('식사', pt(TOMORROW, '9:00'), pt()), { kind: 'plan', required: 'waits', open: true }],
  ['plan, all day, tomorrow',                 () => verdict('식사', pt(TOMORROW), pt()), { kind: 'plan', required: 'refused', open: true }],
  ['plan, all day, today (v4.50: a plan)',    () => verdict('식사', pt(TODAY), pt()), { kind: 'plan', required: 'refused', open: true }],
  ['plan, all day, several days',             () => verdict('식사', pt(TOMORROW), pt(), { plannedEnd: pt('2027-01-05') }), { kind: 'plan', required: 'refused', open: true }],
  // Saved as told (a plan being made a record, an edit that stays a plan)
  ['as plan: timed, start passed',            () => verdict('식사', pt(TODAY, '12:00'), pt(), { kind: 'plan' }), { kind: 'plan', required: 'waits', open: true }],
  ['as record: all day, yesterday, one day',  () => verdict('식사', pt('2026-12-17'), pt('2026-12-17'), { kind: 'record' }), { kind: 'record', required: 'waits', open: false }],
  // Ending something still going (the base)
  ['ending a timed record',                   () => verdict('식사', pt(TODAY, '12:00'), pt(TODAY, '13:00'), { base: { start: D(TODAY, '12:00'), end: NOEND } }), { kind: 'record', required: 'waits', open: false }],
  // NEW (18 Dec, §15.28): a record started all day with a later planned end is going
  ['NEW record started all day, planned end later', () => verdict('식사', pt(TODAY), pt(), { kind: 'record', plannedEnd: pt('2027-01-05') }), { kind: 'record', required: 'waits', open: true }],
  ['NEW ending a record started all day',    () => verdict('식사', pt(TODAY), pt(TODAY), { kind: 'record', base: { start: D(TODAY), end: NOEND, plannedEnd: D('2027-01-05') } }), { kind: 'record', required: 'waits', open: false }],
];

for (const [name, run, want] of ROWS) {
  test(`save rules: ${name}`, async () => {
    const got = await run();
    assert.deepEqual({ kind: got.kind, required: got.required, ...(want.open === undefined ? {} : { open: got.open }) }, want);
  });
}
