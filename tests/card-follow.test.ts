// How Often and Since Then cards follow activity renames, moves and merges (9 Dec).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cardsAfter } from '@/lib/admin/cardFollow';

const act = (category: string, name: string) => ({ kind: 'activity', category, name });

test('a move takes the new category (Hyoje: 식사 준비 생활 → 가사)', () => {
  const cards = [act('생활', '식사 준비'), act('생활', '목욕'), { kind: 'keyword', keyword: '장보기', category: '생활', name: '식사 준비' }];
  const out = cardsAfter(cards, { mode: 'row', from: { key: '식사 준비', cat: '생활' }, to: { key: '식사 준비', cat: '가사' } });
  assert.deepEqual(out, [act('가사', '식사 준비'), act('생활', '목욕'), { kind: 'keyword', keyword: '장보기', category: '가사', name: '식사 준비' }]);
});

test('a rename takes the new name; Since Then keeps First / Last', () => {
  const out = cardsAfter([{ ...act('생리', '수면'), from: 'last' }], { mode: 'row', from: { key: '수면', cat: '생리' }, to: { key: '잠', cat: '생리' } });
  assert.deepEqual(out, [{ ...act('생리', '잠'), from: 'last' }]);
});

test('a title card with no category follows by name alone', () => {
  const out = cardsAfter([{ kind: 'title', title: '이발', name: '이발' }], { mode: 'row', from: { key: '이발', cat: '생활' }, to: { key: '이발', cat: '몸단장' } });
  assert.deepEqual(out, [{ kind: 'title', title: '이발', name: '이발' }]);
});

test('a category rename moves every card under it; others stay', () => {
  const out = cardsAfter([act('생활', '목욕'), act('운동', '정식 운동')], { mode: 'category', from: '생활', to: '몸단장' });
  assert.deepEqual(out, [act('몸단장', '목욕'), act('운동', '정식 운동')]);
});

test('a merge follows to the kept activity, and a card that becomes a copy is dropped', () => {
  const out = cardsAfter([act('생활', '씻기'), act('생활', '목욕')], { mode: 'row', from: { key: '씻기', cat: '생활' }, to: { key: '목욕', cat: '생활' } });
  assert.deepEqual(out, [act('생활', '목욕')]);
});

test('the same activity in another category is left alone', () => {
  const cards = [act('개인', '정리')];
  assert.deepEqual(cardsAfter(cards, { mode: 'row', from: { key: '정리', cat: '생활' }, to: { key: '정리', cat: '가사' } }), cards);
});

// ── The database part (rename.ts cardsChange / cardsUndo) with a fake insight_settings ──
import mongoose from 'mongoose';

let doc: any = null;
const writes: any[] = [];
const chain = (v: any) => { const c: any = { session: () => c, lean: async () => v, then: (ok: any, no: any) => Promise.resolve(v).then(ok, no) }; return c; };
const M: any = mongoose.Model;
const keep = { findOne: M.findOne, updateOne: M.updateOne };
M.findOne = function (this: any) { return chain(this.modelName === 'InsightSettings' && doc ? structuredClone(doc) : null); };
M.updateOne = async function (this: any, _q: any, u: any) {
  if (this.modelName === 'InsightSettings') { writes.push(u.$set); doc = { ...doc, ...u.$set }; }
  return { matchedCount: 1 };
};

test('a move saves the cards, and Undo puts them back while nothing else changed them', async () => {
  const { cardsChange, cardsUndo } = await import('@/lib/admin/rename');
  doc = { userId: 'u', howOften: [act('생활', '목욕')], sinceThen: [{ ...act('생활', '목욕'), from: 'first' }], howLong: [act('생활', '목욕')] };
  const p: any = { mode: 'row', action: 'move', from: { key: '목욕', cat: '생활' }, to: { key: '목욕', cat: '몸단장' } };
  assert.ok(await cardsChange('u', p, false), 'the preview sees a change');
  assert.equal(writes.length, 0, 'the preview writes nothing');
  const kept = await cardsChange('u', p, true, {} as any);
  assert.deepEqual(doc.howOften, [act('몸단장', '목욕')]);
  assert.deepEqual(doc.sinceThen, [{ ...act('몸단장', '목욕'), from: 'first' }]);
  assert.deepEqual(doc.howLong, [act('몸단장', '목욕')]);
  // A How Often card added since: How Often stays, Since Then goes back.
  doc.howOften = [...doc.howOften, act('운동', '정식 운동')];
  await cardsUndo('u', {} as any, kept!);
  assert.deepEqual(doc.howOften, [act('몸단장', '목욕'), act('운동', '정식 운동')]);
  assert.deepEqual(doc.sinceThen, [{ ...act('생활', '목욕'), from: 'first' }]);
  assert.deepEqual(doc.howLong, [act('생활', '목욕')]);
  assert.equal(await cardsChange('u', { mode: 'category', action: 'rename', from: '없음', to: 'x' } as any, true), null, 'nothing to move → nothing saved');
  M.findOne = keep.findOne; M.updateOne = keep.updateOne;
});
