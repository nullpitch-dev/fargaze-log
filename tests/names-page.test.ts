// Step 4 of the names (4 Dec): the roles on the Names page, and the rename link's rules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_NAMES, ROLES, renamedValue, roleValues, sourceMatches } from '@/lib/names/names';
import { linkOf, rowLink } from '@/lib/admin/nameLink';

const role = (k: string) => ROLES.find(r => r.key === k)!;

test('every name has one role on the page, and object roles list their fields', () => {
  const keys = Object.keys(DEFAULT_NAMES).sort();
  assert.deepEqual(ROLES.map(r => r.key).sort(), keys);
  assert.equal(new Set(ROLES.map(r => r.key)).size, ROLES.length);
  for (const r of ROLES) {
    const d: any = (DEFAULT_NAMES as any)[r.key];
    if (r.fields) assert.deepEqual(r.fields.map(f => f.key).sort(), Object.keys(d).sort(), r.key);
    else if (d && typeof d === 'object' && !Array.isArray(d)) assert.ok(r.key === 'sleep' || r.key === 'bowel', `${r.key} needs fields`);
  }
});

test('a rename moves a single value, a list item, an object field', () => {
  assert.equal(renamedValue(role('exerciseCategory'), '운동', '운동', 'Exercise'), 'Exercise');
  assert.equal(renamedValue(role('exerciseCategory'), '운동', '이동', 'Transport'), null);
  assert.deepEqual(renamedValue(role('quietPlaces'), ['집', '회사'], '회사', 'Office'), ['집', 'Office']);
  assert.deepEqual(renamedValue(role('relationship'), { alone: '혼자', together: '함께', others: '타인' }, '혼자', 'Alone'),
    { alone: 'Alone', together: '함께', others: '타인' });
});

test('a merge into a value already in a list keeps it once', () => {
  assert.deepEqual(renamedValue(role('quietPlaces'), ['집', '회사', '사이트'], '사이트', '회사'), ['집', '회사']);
});

test('a pair role follows its activity, with a new category when given', () => {
  assert.deepEqual(renamedValue(role('sleep'), { category: '생리', name: '수면' }, '수면', '잠', '신체'), { category: '신체', name: '잠' });
  assert.deepEqual(roleValues(role('sleep'), { category: '생리', name: '수면' }), ['수면']);
});

test('which lists a role follows', () => {
  assert.ok(sourceMatches('activityOrCategory', 'category'));
  assert.ok(sourceMatches('bowelAny', 'bowelQuality'));
  assert.ok(!sourceMatches('activity', 'category'));
  assert.ok(!sourceMatches('free', 'activity'));
});

test('what a change renamed (each kind of plan)', () => {
  const act: any = { slug: 'activity' }, ref: any = { slug: 'ref-food-type', filter: { listName: 'food.type' } };
  assert.deepEqual(linkOf(act, { mode: 'row', action: 'rename', from: { key: '수면', cat: '생리' }, to: { key: '잠', cat: '생리' } }),
    { src: 'activity', from: '수면', to: '잠', fromCategory: '생리', toCategory: '생리' });
  assert.deepEqual(linkOf(act, { mode: 'category', from: '생리', to: '신체' }), { src: 'category', from: '생리', to: '신체' });
  assert.deepEqual(linkOf(ref, { mode: 'ref', listName: 'food.type', from: '아침', to: 'Breakfast' }), { src: 'ref:food.type', from: '아침', to: 'Breakfast' });
  assert.deepEqual(linkOf({ slug: 'bowel' } as any, { mode: 'item', slug: 'bowel', field: 'characteristics', from: { value: '편하게' }, to: { value: 'Easy' } }),
    { src: 'bowelCharacteristic', from: '편하게', to: 'Easy' });
  assert.deepEqual(linkOf({ slug: 'place-coord' } as any, { mode: 'row', place: true, from: { key: '회사' }, to: { key: 'Office' } }), { src: 'place', from: '회사', to: 'Office' });
  assert.equal(linkOf({ slug: 'cost' } as any, { mode: 'row', from: { key: 'a', cat: 'b' }, to: { key: 'c', cat: 'b' } }), null);
  assert.deepEqual(rowLink(ref, { value: '점심' }), { src: 'ref:food.type', value: '점심' });
  assert.deepEqual(rowLink(act, { name: '수면' }), { src: 'activity', value: '수면' });
});

test('the Calendar Hide list follows a rename (4 Dec)', async () => {
  const { hidesAfter } = await import('@/lib/admin/rename');
  const hides = [
    { category: '생리', name: '수면', scope: 'plans', on: true },
    { category: '생리', name: null, scope: 'both', on: true },
    { category: '운동', name: '정식 운동', scope: 'records', on: true },
  ];
  const ren: any = { mode: 'row', action: 'rename', from: { key: '수면', cat: '생리' }, to: { key: '잠', cat: '생리' } };
  assert.deepEqual(hidesAfter(hides, ren)[0], { category: '생리', name: '잠', scope: 'plans', on: true });
  const merge: any = { ...ren, action: 'merge' };
  assert.equal(hidesAfter(hides, merge).length, 2);                        // the merged-away entry goes
  const cat: any = { mode: 'category', action: 'rename', from: '생리', to: '신체' };
  assert.deepEqual(hidesAfter(hides, cat).map(h => h.category), ['신체', '신체', '운동']);
  const catMerge: any = { ...cat, action: 'merge' };
  assert.deepEqual(hidesAfter(hides, catMerge).map(h => `${h.category}/${h.name}`), ['신체/수면', '운동/정식 운동']);
});
