// 5 Dec (Design §15.17): the overlap questions the form asks, one-tap defaults, Today's
// paused / shared — on a fake database.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

let logs: any[] = [];
const chain = (v: any) => {
  const c: any = { select: () => c, sort: () => c, session: () => c, lean: async () => v, then: (ok: any, no: any) => Promise.resolve(v).then(ok, no) };
  return c;
};
const M: any = mongoose.Model;
M.find = function (this: any) { return chain(this.modelName === 'Log' ? [...logs] : []); };
M.findOne = function (this: any, q: any) {
  if (this.modelName === 'Log') return chain(logs.find(d => String(d._id) === String(q?._id)) ?? null);
  return chain(null);
};
M.updateOne = async function (this: any, q: any, u: any) {
  const d = logs.find(x => String(x._id) === String(q?._id));
  if (d && (q.overlap === undefined || JSON.stringify(q.overlap) !== JSON.stringify({ $ne: u.$set.overlap }) || d.overlap !== u.$set.overlap)) {
    const before = d.overlap; d.overlap = u.$set.overlap; return { modifiedCount: before === d.overlap ? 0 : 1 };
  }
  return { modifiedCount: 0 };
};

const pt = (h: number, m = 0) => ({
  datetime: new Date(Date.UTC(2026, 11, 5, h, m)), timezoneOffset: 0, timezone: 'GMT',
  year: 2026, month: 12, day: 5, hour: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`,
});
const doc = (id: string, name: string, s: [number, number?], e?: [number, number?], extra: any = {}) => ({
  _id: id, activity: { category: 'X', name, relationship: '혼자', crossActivity: '평시', title: '' },
  start: pt(...s), end: e ? pt(...e) : {}, ...extra,
});
const names = (r: any[]) => r.map(x => x.name);

test('a new record started during another: asked about it (a)', async () => {
  const { checkOverlaps } = await import('@/lib/entry/overlaps');
  logs = [doc('a1', '개발', [8], [9])];
  const c = await checkOverlaps('u', doc('', '아침 준비', [8, 10], [8, 40]));
  assert.equal(c.applies, true);
  assert.deepEqual(names(c.atStart.top), ['개발']);
  assert.equal(c.atStart.inferred, 'interrupt');      // wholly inside → interrupt
  assert.deepEqual(c.during, []);
});

test('the top layer is what it is asked about (a)', async () => {
  const { checkOverlaps } = await import('@/lib/entry/overlaps');
  logs = [doc('a1', '개발', [8], [9]), doc('a2', '아침 준비', [8, 10], [8, 40], { overlap: 'interrupt' })];
  const c = await checkOverlaps('u', doc('', '공부 봐주기', [8, 20], [9, 10]));
  assert.deepEqual(names(c.atStart.top), ['아침 준비']);
  assert.equal(c.atStart.inferred, 'share');          // inside nothing (runs past 개발 too) → share
  const inside = await checkOverlaps('u', doc('', '공부 봐주기', [8, 20], [8, 50]));
  assert.equal(inside.atStart.inferred, 'interrupt'); // wholly inside 개발 (paused, but running) → interrupt
});

test('a record entered later that holds others: asked about each (b)', async () => {
  const { checkOverlaps } = await import('@/lib/entry/overlaps');
  logs = [doc('b1', '개발', [8, 30], [8, 50]), doc('b2', '대변', [8, 40], [8, 45], { overlap: 'interrupt' })];
  const c = await checkOverlaps('u', doc('', '공부 봐주기', [8], [9]));
  assert.deepEqual(names(c.atStart.top), []);
  assert.deepEqual(c.during.map(d => [d.name, names(d.top), d.stored, d.inferred]), [
    ['개발', ['공부 봐주기'], null, 'interrupt'],      // inside 공부 봐주기 → inferred interrupt
    ['대변', ['개발'], 'interrupt', 'interrupt'],
  ]);
});

test('starting first and ending inside another: asked about the other (b)', async () => {
  const { checkOverlaps } = await import('@/lib/entry/overlaps');
  logs = [doc('c1', '개발', [8, 30], [10])];
  const c = await checkOverlaps('u', doc('', '공부 봐주기', [8], [9]));
  assert.deepEqual(c.during.map(d => [d.name, d.inferred]), [['개발', 'share']]);
});

test('editing: the record itself is left out of the others', async () => {
  const { checkOverlaps } = await import('@/lib/entry/overlaps');
  logs = [doc('d1', '개발', [8], [9]), doc('d2', '아침 준비', [8, 10], [8, 40], { overlap: 'share' })];
  const c = await checkOverlaps('u', doc('d2', '아침 준비', [8, 10], [8, 40], { overlap: 'share' }), 'd2');
  assert.deepEqual(names(c.atStart.top), ['개발']);
  assert.deepEqual(c.during, []);
});

test('left out of Time Use, or background work: no questions', async () => {
  const { checkOverlaps } = await import('@/lib/entry/overlaps');
  logs = [doc('e1', '개발', [8], [9])];
  const others = await checkOverlaps('u', { ...doc('', '아침 준비', [8, 10], [8, 40]), activity: { category: 'X', name: '아침 준비', relationship: '타인' } });
  assert.equal(others.applies, false);
  logs = [doc('e2', '평일 업무', [8], [17])];
  const c = await checkOverlaps('u', doc('', '회의', [10], [11]));
  assert.deepEqual(c.atStart.top, []);                // work is under every layer: not asked
});

test('a record still going counts as running (Start now during it)', async () => {
  const { checkOverlaps } = await import('@/lib/entry/overlaps');
  logs = [doc('f1', '개발', [8])];                     // no end
  const c = await checkOverlaps('u', doc('', '대변', [10]), undefined, Date.UTC(2026, 11, 5, 10, 1));
  assert.deepEqual(names(c.atStart.top), ['개발']);
});

test('one-tap start: interrupt by default, and what it interrupted', async () => {
  const { defaultOverlap } = await import('@/lib/entry/overlaps');
  logs = [doc('g1', '개발', [8]), doc('g2', '대변', [10])];
  const got = await defaultOverlap('u', 'g2', Date.UTC(2026, 11, 5, 10, 1));
  assert.deepEqual(names(got), ['개발']);
  assert.equal(logs[1].overlap, 'interrupt');
  logs = [doc('h1', '개발', [8])];
  assert.deepEqual(await defaultOverlap('u', 'h1', Date.UTC(2026, 11, 5, 10)), []);   // nothing ran
  assert.equal(logs[0].overlap, undefined);
});

test('Today: paused (and since when), shared with whom', async () => {
  const { standingOf } = await import('@/lib/entry/overlaps');
  logs = [
    doc('i1', '개발', [8]),
    doc('i2', '아침 준비', [8, 10], undefined, { overlap: 'interrupt' }),
    doc('i3', '공부 봐주기', [8, 20], undefined, { overlap: 'share' }),
  ];
  const s = await standingOf('u', ['i1', 'i2', 'i3'], Date.UTC(2026, 11, 5, 8, 30));
  assert.deepEqual(s.i1, { state: 'paused', by: '아침 준비', at: { date: '2026-12-05', hour: '08:10', timezone: 'GMT' } });
  assert.deepEqual(s.i2, { state: 'shared', with: ['공부 봐주기'] });
  assert.deepEqual(s.i3, { state: 'shared', with: ['아침 준비'] });
});

test('export: CL / CM say how a record met the layers (5 Dec)', async () => {
  const { overlapStarts } = await import('@/lib/entry/overlaps');
  const { recordRow, COL_OVERLAP, COL_OVERLAP_WITH, EXPORT_WIDTH } = await import('@/lib/export/rows');
  const { DEFAULT_NAMES } = await import('@/lib/names/names');
  const docs = [
    doc('j1', '개발', [8], [9]),
    doc('j2', '아침 준비', [8, 10], [8, 40], { overlap: 'interrupt' }),
    doc('j3', '공부 봐주기', [8, 20], [8, 40]),      // no choice: inside 개발 → interrupt (inferred)
    doc('j4', 'TV', [20], [21]),                    // met nothing
  ];
  const s = overlapStarts(docs, DEFAULT_NAMES, new Set());
  assert.deepEqual(s.get('j2'), { choice: 'interrupt', stored: true, with: ['개발'] });
  assert.deepEqual(s.get('j3'), { choice: 'interrupt', stored: false, with: ['아침 준비'] });
  assert.equal(s.has('j1'), false);
  assert.equal(s.has('j4'), false);
  const row = recordRow(docs[2], s.get('j3'));
  assert.equal(row.length, EXPORT_WIDTH);
  assert.equal(row[COL_OVERLAP], 'interrupt (inferred)');
  assert.equal(row[COL_OVERLAP_WITH], '아침 준비');
  const shared = recordRow(docs[1], { choice: 'share', stored: true, with: ['개발', '통화'] });
  assert.equal(shared[COL_OVERLAP], 'share');
  assert.equal(shared[COL_OVERLAP_WITH], '개발 • 통화');
  assert.equal(recordRow(docs[3])[COL_OVERLAP], '');
});

test('detail pane: a record\'s Split time and how it met others (5 Dec)', async () => {
  const { splitOf } = await import('@/lib/entry/overlaps');
  logs = [doc('k1', '개발', [8], [9]), doc('k2', '아침 준비', [8, 10], [8, 40], { overlap: 'interrupt' })];
  const dev = await splitOf('u', 'k1');
  assert.deepEqual(dev, { counted: true, seconds: 3600, split: 1800, overlap: null, interruptedBy: [{ name: '아침 준비', hour: '08:10' }], sharedBy: [] });
  const prep = await splitOf('u', 'k2');
  assert.deepEqual(prep, { counted: true, seconds: 1800, split: 1800, overlap: { choice: 'interrupt', stored: true, with: ['개발'] }, interruptedBy: [], sharedBy: [] });
  logs = [doc('k3', '개발', [8])];                    // still going: nothing to show
  assert.equal(await splitOf('u', 'k3'), null);
});

test('background: Today shows it, the export says it (5 Dec)', async () => {
  const { standingOf, overlapStarts, checkOverlaps } = await import('@/lib/entry/overlaps');
  const { DEFAULT_NAMES } = await import('@/lib/names/names');
  logs = [doc('m1', 'Swim Gala', [8, 37]), doc('m2', '커피 음용', [8, 40], undefined, { overlap: 'background' })];
  const s = await standingOf('u', ['m1', 'm2'], Date.UTC(2026, 11, 5, 8, 45));
  assert.deepEqual(s.m2, { state: 'background', behind: ['Swim Gala'] });
  assert.equal(s.m1, undefined);                      // the gala takes the time alone: no tag
  const ended = [doc('n1', 'Swim Gala', [8, 37], [10, 33]), doc('n2', '커피 음용', [8, 40], [8, 55], { overlap: 'background' })];
  assert.deepEqual(overlapStarts(ended, DEFAULT_NAMES, new Set()).get('n2'), { choice: 'background', stored: true, with: ['Swim Gala'] });
  // a record starting while only coffee runs: nothing to ask (rule 3)
  logs = [doc('p1', '커피 음용', [8, 40], [9, 30], { overlap: 'background' }), doc('p0', 'Swim Gala', [8, 37], [8, 50])];
  const c = await checkOverlaps('u', doc('', '통화', [9], [9, 10]));
  assert.deepEqual(c.atStart.top, []);
});

test('the form saves the choice made, any of the three (5 Dec fix)', async () => {
  const { ownChoice } = await import('@/app/records/_components/OverlapBlock');
  assert.equal(ownChoice('background', 'interrupt'), 'background');
  assert.equal(ownChoice('share', 'interrupt'), 'share');
  assert.equal(ownChoice('interrupt', 'share'), 'interrupt');
  assert.equal(ownChoice('', 'share'), 'share');         // not chosen: the suggestion
  assert.equal(ownChoice(undefined, null), 'interrupt');
});

test('detail pane: "interrupted by" only while it took the time (5 Dec)', async () => {
  const { splitOf } = await import('@/lib/entry/overlaps');
  // 개발 08–10; 아침 준비 08:10–08:40 interrupts it; 대변 08:20–08:25 interrupts 아침 준비 (개발 already
  // paused: not "by" for 개발); 통화 09:00–09:10 interrupts 개발 again; 커피 in the background
  logs = [
    doc('q1', '개발', [8], [10]),
    doc('q2', '아침 준비', [8, 10], [8, 40], { overlap: 'interrupt' }),
    doc('q3', '대변', [8, 20], [8, 25], { overlap: 'interrupt' }),
    doc('q4', '통화', [9], [9, 10], { overlap: 'interrupt' }),
    doc('q5', '커피 음용', [9, 30], [9, 45], { overlap: 'background' }),
  ];
  const r = await splitOf('u', 'q1');
  assert.deepEqual(r?.interruptedBy, [{ name: '아침 준비', hour: '08:10' }, { name: '통화', hour: '09:00' }]);
  assert.deepEqual(r?.sharedBy, []);                  // the background coffee took nothing
  assert.deepEqual((await splitOf('u', 'q2'))?.interruptedBy, [{ name: '대변', hour: '08:20' }]);
});

test('detail pane: "shared by" — a share into its layer while it took the time (5 Dec)', async () => {
  const { splitOf } = await import('@/lib/entry/overlaps');
  // 개발 08–10; 아침 준비 08:10–08:40 interrupts; 공부 봐주기 08:20–08:30 shares — into 아침 준비's
  // layer (개발 paused: not for 개발); 통화 09:20–09:40 shares with 개발 itself
  logs = [
    doc('s1', '개발', [8], [10]),
    doc('s2', '아침 준비', [8, 10], [8, 40], { overlap: 'interrupt' }),
    doc('s3', '공부 봐주기', [8, 20], [8, 30], { overlap: 'share' }),
    doc('s4', '통화', [9, 20], [9, 40], { overlap: 'share' }),
  ];
  const dev = await splitOf('u', 's1');
  assert.deepEqual(dev?.interruptedBy, [{ name: '아침 준비', hour: '08:10' }]);
  assert.deepEqual(dev?.sharedBy, [{ name: '통화', hour: '09:20' }]);
  assert.equal(dev?.split, (10 + 40 + 10 + 20) * 60);   // 08–08:10, 08:40–09:20, half of 09:20–09:40, 09:40–10
  assert.deepEqual((await splitOf('u', 's2'))?.sharedBy, [{ name: '공부 봐주기', hour: '08:20' }]);
});

test('detail pane: the Split row in words (5 Dec)', async () => {
  const { splitText } = await import('@/lib/entry/splitText');
  assert.equal(splitText({ counted: true, seconds: 3600, split: 1800, overlap: null, interruptedBy: [{ name: '아침 준비', hour: '08:10' }, { name: '통화', hour: '09:00' }] }),
    '30m of 1h · interrupted by 아침 준비 (08:10), 통화 (09:00)');
  assert.equal(splitText({ counted: true, seconds: 1800, split: 1800, overlap: { choice: 'interrupt', stored: true, with: ['개발'] } }), '30m · interrupted 개발');
  assert.equal(splitText({ counted: true, seconds: 900, split: 0, overlap: { choice: 'background', stored: true, with: ['윤희 Swim Gala 참관'] } }),
    '0m of 15m · in the background behind 윤희 Swim Gala 참관');
  assert.equal(splitText({ counted: true, seconds: 3600, split: 2700, overlap: { choice: 'share', stored: false, with: ['아침 준비'] } }), '45m of 1h · shared with 아침 준비 (inferred)');
  assert.equal(splitText({ counted: false, seconds: 60, split: 0, overlap: null }), 'Not in Time Use');
  assert.equal(splitText(null), null);
  const many = [1, 2, 3, 4, 5].map(i => ({ name: `R${i}`, hour: `0${i}:00` }));
  assert.match(splitText({ counted: true, seconds: 7200, split: 3600, overlap: null, interruptedBy: many })!, /R3 \(03:00\) \+2 more$/);
  assert.equal(splitText({ counted: true, seconds: 7200, split: 3900, overlap: null, interruptedBy: [{ name: '아침 준비', hour: '08:10' }], sharedBy: [{ name: '공부 봐주기', hour: '09:20' }] }),
    '1h 5m of 2h · interrupted by 아침 준비 (08:10) · shared by 공부 봐주기 (09:20)');
});

// (9 Dec, speed) The query around a time: a top-level $or, each part bounded by end.datetime
// (served by the { userId, end.datetime } index), never "started before X" alone.
test('around: each $or part is bounded by end.datetime', async () => {
  const M: any = (await import('mongoose')).default.Model;
  const keep = M.find;
  let q: any = null;
  M.find = function (this: any, filter: any) {
    if (this.modelName === 'Log') q = filter;
    const c: any = { sort: () => c, select: () => c, lean: async () => [] };
    return c;
  };
  try {
    const { standingOf } = await import('@/lib/entry/overlaps');
    await standingOf('u', ['x'], Date.parse('2026-12-09T09:00:00Z'));
    assert.ok(Array.isArray(q?.$or) && q.$or.length === 2, 'two parts');
    assert.equal(q.userId, undefined, 'userId sits inside each part');
    for (const part of q.$or) {
      assert.equal(part.userId, 'u');
      assert.ok('end.datetime' in part, 'bounded by end.datetime');
      assert.ok(part['start.datetime']?.$lt instanceof Date);
    }
    assert.ok(q.$or[0]['end.datetime'].$gt instanceof Date);
    assert.equal(q.$or[1]['end.datetime'], null);
  } finally { M.find = keep; }
});
