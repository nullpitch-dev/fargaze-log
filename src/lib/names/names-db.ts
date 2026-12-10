// Loads a user's names (src/lib/names/names.ts) from name_settings. Server only.
// Kept a minute in this server instance: nearly every Insights call reads them, and they
// change only on the Names page (and by a rename), which call forgetNames.

import NameSettings from '@/models/NameSettings';
import { loadFormOptions } from '@/lib/records/formOptions';
import {
  DEFAULT_NAMES, ROLES, mergeNames, renamedValue, roleValues, sourceMatches,
  type Names, type NameSource, type RoleDef,
} from './names';

const KEEP_MS = 60_000;
const kept = new Map<string, { at: number; names: Names }>();

export async function loadNames(userId: string): Promise<Names> {
  const k = kept.get(userId);
  if (k && Date.now() - k.at < KEEP_MS) return k.names;
  const doc: any = await NameSettings.findOne({ userId }).select('values').lean();
  const names = mergeNames(doc?.values);
  kept.set(userId, { at: Date.now(), names });
  return names;
}

export function forgetNames(userId: string) {
  kept.delete(userId);
}

/** The keys saved (the rest are defaults). */
export async function savedKeys(userId: string): Promise<string[]> {
  const doc: any = await NameSettings.findOne({ userId }).select('values').lean();
  return Object.keys(doc?.values ?? {});
}

// ── Lists the values come from ───────────────────────────────────────────────

/** Sources whose list is complete (a master list): a value not in it is refused. The rest
 *  come from the records (recent use first) and may miss an old value: only a warning. */
const STRICT = (s: NameSource) => !['place', 'person', 'setStyle', 'foodUnit', 'sleepQuality', 'free'].includes(s) || false;

export type NameOptions = Record<string, string[]>;

/** Every source's values, for the Names page and the save check. */
export async function nameOptions(userId: string): Promise<NameOptions> {
  const [o, names] = await Promise.all([loadFormOptions(userId), loadNames(userId)]);
  const uniq = (xs: string[]) => [...new Set(xs.filter(Boolean))];
  const out: NameOptions = {
    activity: uniq(o.activities.map(a => a.name)),
    category: uniq(o.activities.map(a => a.category)),
    place: o.used.places,
    person: o.used.people,
    // The base currency isn't in the Exchange rates list (rates are per unit of it).
    currency: uniq([names.baseCurrency, 'KRW', ...o.currencies]),
    ingredient: uniq(o.ingredients.map(i => i.level2)),
    foodUnit: o.used.foodUnits,
    setStyle: o.used.setStyles,
    sleepQuality: o.used.sleep,
    bowelQuality: o.bowel.quality,
    bowelCharacteristic: o.bowel.characteristics,
  };
  out.activityOrCategory = uniq([...out.category, ...out.activity]);
  out.bowelAny = uniq([...out.bowelQuality, ...out.bowelCharacteristic]);
  for (const [k, v] of Object.entries(o.ref)) out[`ref:${k}`] = v;
  return out;
}

/** The activity → category map (a pair role's category comes from its activity). */
async function categoryOf(userId: string): Promise<Map<string, string>> {
  const o = await loadFormOptions(userId);
  return new Map(o.activities.map(a => [a.name, a.category]));
}

// ── Saving one role ──────────────────────────────────────────────────────────

export type SaveResult = { ok: true; names: Names; warnings: string[] } | { ok: false; status: number; error: string };

/** Save a role's value (null = back to the default). The shape is checked against the
 *  default's; values from a master list must be in it; record values only warn. */
export async function saveName(userId: string, key: string, value: unknown): Promise<SaveResult> {
  const def = ROLES.find(r => r.key === key);
  if (!def) return { ok: false, status: 400, error: `Unknown name: ${key}` };
  const doc: any = await NameSettings.findOne({ userId }).lean();
  const values: Record<string, unknown> = { ...(doc?.values ?? {}) };
  const warnings: string[] = [];

  if (value === null) delete values[key];
  else {
    let v = value;
    // A pair role (sleep, bowel) is chosen by its activity; the category comes from the list.
    if (def.key === 'sleep' || def.key === 'bowel') {
      const name = String((value as any)?.name ?? value ?? '').trim();
      const cat = (await categoryOf(userId)).get(name);
      if (!cat) return { ok: false, status: 400, error: `${def.label}: “${name}” is not in your activities` };
      v = { category: cat, name };
    }
    // The shape must be the default's (mergeNames would drop anything else).
    const merged: any = mergeNames({ [key]: v });
    const shapeOk = JSON.stringify(merged[key]) !== JSON.stringify((DEFAULT_NAMES as any)[key])
      || JSON.stringify(v) === JSON.stringify((DEFAULT_NAMES as any)[key]);
    if (!shapeOk) return { ok: false, status: 400, error: `${def.label}: not a valid value` };
    v = merged[key];
    const vals = roleValues(def, v).filter(Boolean);
    if (!vals.length && typeof (DEFAULT_NAMES as any)[key] !== 'object') return { ok: false, status: 400, error: `${def.label} can’t be empty` };
    if (def.source !== 'free') {
      const opts = new Set((await nameOptions(userId))[def.source] ?? []);
      const missing = vals.filter(x => !opts.has(x));
      if (missing.length && STRICT(def.source)) return { ok: false, status: 400, error: `${def.label}: not in your lists — ${missing.join(', ')}` };
      if (missing.length) warnings.push(`${def.label}: not found in your recent records — ${missing.join(', ')}`);
    }
    // Saving the default itself = back to the default (keeps the store small).
    if (JSON.stringify(v) === JSON.stringify((DEFAULT_NAMES as any)[key])) delete values[key];
    else values[key] = v;
  }
  await NameSettings.updateOne({ userId }, { $set: { values } }, { upsert: true });
  forgetNames(userId);
  return { ok: true, names: await loadNames(userId), warnings };
}

// ── The rename link ──────────────────────────────────────────────────────────

/** The roles holding `value` from list `src` (their labels), e.g. for a delete. */
export async function rolesUsing(userId: string, src: NameSource, value: string): Promise<string[]> {
  const names = await loadNames(userId);
  return ROLES.filter(r => {
    if (src === 'category' && (r.key === 'sleep' || r.key === 'bowel')) return (names as any)[r.key].category === value;
    return sourceMatches(r.source, src) && roleValues(r, (names as any)[r.key]).includes(value);
  }).map(r => r.label);
}

/** A rename (or merge) of `from` → `to` in list `src`: every role holding `from` follows,
 *  saved at once. A pair role follows a rename of its activity, and of its category.
 *  Returns the labels of the roles that moved. Undo calls it again the other way round. */
export async function followRename(
  userId: string, src: NameSource, from: string, to: string,
  opts: { toCategory?: string; onlyKeys?: string[] } = {},
): Promise<{ keys: string[]; labels: string[]; before: Record<string, unknown>; after: Record<string, unknown> }> {
  const none = { keys: [], labels: [], before: {}, after: {} };
  if (!from || !to || (from === to && !opts.toCategory)) return none;
  // Read fresh (not the minute's copy): another server may have saved since.
  const doc: any = await NameSettings.findOne({ userId }).lean();
  const names = mergeNames(doc?.values);
  const values: Record<string, unknown> = { ...(doc?.values ?? {}) };
  const moved: RoleDef[] = [];
  const before: Record<string, unknown> = {}, after: Record<string, unknown> = {};
  for (const r of ROLES) {
    if (opts.onlyKeys && !opts.onlyKeys.includes(r.key)) continue;
    const cur = (names as any)[r.key];
    let next: unknown | null = null;
    if ((r.key === 'sleep' || r.key === 'bowel') && src === 'category') {
      next = cur.category === from ? { ...cur, category: to } : null;
    } else if ((r.key === 'sleep' || r.key === 'bowel') && src === 'activity') {
      // an activity renamed or moved to another category
      next = cur.name === from && (from !== to || cur.category !== opts.toCategory)
        ? { category: opts.toCategory ?? cur.category, name: to } : null;
    } else if (sourceMatches(r.source, src) && from !== to) {
      next = renamedValue(r, cur, from, to);
    }
    if (next == null) continue;
    moved.push(r);
    before[r.key] = cur; after[r.key] = next;
    if (JSON.stringify(next) === JSON.stringify((DEFAULT_NAMES as any)[r.key])) delete values[r.key];
    else values[r.key] = next;
  }
  if (!moved.length) return none;
  await NameSettings.updateOne({ userId }, { $set: { values } }, { upsert: true });
  forgetNames(userId);
  return { keys: moved.map(r => r.key), labels: moved.map(r => r.label), before, after };
}

/** An undo: each name a change moved goes back to its value before the change — only if it
 *  still has the value the change gave it (changed by hand since → left alone). */
export async function restoreNames(userId: string, before: Record<string, unknown>, after: Record<string, unknown>): Promise<string[]> {
  const doc: any = await NameSettings.findOne({ userId }).lean();
  const names = mergeNames(doc?.values);
  const values: Record<string, unknown> = { ...(doc?.values ?? {}) };
  const back: string[] = [];
  for (const [k, was] of Object.entries(before)) {
    if (JSON.stringify((names as any)[k]) !== JSON.stringify(after[k])) continue;
    back.push(k);
    if (JSON.stringify(was) === JSON.stringify((DEFAULT_NAMES as any)[k])) delete values[k];
    else values[k] = was;
  }
  if (!back.length) return [];
  await NameSettings.updateOne({ userId }, { $set: { values } }, { upsert: true });
  forgetNames(userId);
  return back;
}

/** The preview line for a rename / merge, or null when no name holds the value. */
export async function followNote(userId: string, src: NameSource, from: string, to: string, merge: boolean): Promise<string | null> {
  const labels = await rolesUsing(userId, src, from);
  if (!labels.length) return null;
  return merge
    ? `Names: ${labels.join(', ')} ${labels.length === 1 ? 'uses' : 'use'} “${from}” — after the merge ${labels.length === 1 ? 'it points' : 'they point'} to “${to}” (/admin/names).`
    : `Names: ${labels.join(', ')} will follow the rename to “${to}” (/admin/names).`;
}
