// The rename link (step 4 of the names, 4 Dec 2026): what a master-list change renamed, in
// the terms of the names (src/lib/names/names.ts NameSource), so the names holding the old
// value follow it — and an undo takes back exactly those. Also: a value a name uses can't
// be deleted (the name would point at nothing).
import type { ListDef } from './lists';
import type { NameSource } from '@/lib/names/names';

export interface Link { src: NameSource; from: string; to: string; fromCategory?: string; toCategory?: string }

const refListOf = (def: ListDef) => (def.slug.startsWith('ref-') && typeof def.filter?.listName === 'string' ? String(def.filter.listName) : null);

/** A change's plan (rename.ts, renameRef, renameItem, renamePlace) → what it renamed, or null. */
export function linkOf(def: ListDef, plan: any): Link | null {
  if (!plan) return null;
  if (plan.mode === 'ref') return { src: `ref:${plan.listName}`, from: plan.from, to: plan.to };
  if (plan.mode === 'item') {
    if (plan.slug === 'bowel' && plan.field === 'quality') return { src: 'bowelQuality', from: plan.from.value, to: plan.to.value };
    if (plan.slug === 'bowel' && plan.field === 'characteristics') return { src: 'bowelCharacteristic', from: plan.from.value, to: plan.to.value };
    if (plan.slug === 'ingredient') return { src: 'ingredient', from: plan.from.level2, to: plan.to.level2 };
    return null;
  }
  if (plan.place || plan.mode === 'name') return { src: 'place', from: plan.from.key, to: plan.to.key };
  if (def.slug !== 'activity') return null;
  if (plan.mode === 'category') return { src: 'category', from: plan.from, to: plan.to };
  return { src: 'activity', from: plan.from.key, to: plan.to.key, fromCategory: plan.from.cat, toCategory: plan.to.cat };
}

/** A row about to be deleted → the value a name could hold, or null. */
export function rowLink(def: ListDef, row: Record<string, any>): { src: NameSource; value: string } | null {
  const list = refListOf(def);
  if (list) return { src: `ref:${list}`, value: String(row.value ?? '') };
  if (def.slug === 'activity') return { src: 'activity', value: String(row.name ?? '') };
  if (def.slug === 'bowel') return row.field === 'quality' ? { src: 'bowelQuality', value: String(row.value) }
    : row.field === 'characteristics' ? { src: 'bowelCharacteristic', value: String(row.value) } : null;
  if (def.slug === 'ingredient') return { src: 'ingredient', value: String(row.level2 ?? '') };
  return null;
}
