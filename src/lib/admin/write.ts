// Add, edit and delete for the generic admin editor (#67 step 2).
//
// Every write: values are checked on the server, the user comes from the session
// (passed in by the route), and the change is logged in master_change as
// "to repeat" in the sheet, with the sheet step spelled out.
//
// Rules (Hyoje, 24 Oct 2026):
//   - On a row that records use, the columns records point to are locked
//     (renaming / merging comes in step 3); every other column is free.
//   - Only a row no record uses can be deleted. Lists without a record count
//     (favourite places, place points) can be deleted after a warning in the page.
//   - A new value in a "pick existing" column (category, group, label …) needs
//     confirmNew, so a typo doesn't create a category by accident.

import { computeUsage } from './usage';
import type { Types } from 'mongoose';
import Log from '@/models/Log';
import MasterChange from '@/models/MasterChange';
import TimezoneMaster from '@/models/TimezoneMaster';
import FavoritePlace from '@/models/FavoritePlace';
import { type ListDef, type CellValue, toRow, lockedColumns } from './lists';
import { ENTRY_GROUPS } from '@/lib/entry/groups';

import { rowLink } from './nameLink';
import { rolesUsing } from '@/lib/names/names-db';
export type WriteResult =
  | { ok: true; id: string; sheetNeeded: boolean }
	| { ok: false; status: number; error: string; needsConfirm?: { column: string; label: string; value: string }; needsRename?: boolean };

type Values = Record<string, CellValue>;

const fail = (status: number, error: string): WriteResult => ({ ok: false, status, error });

/** Since the freeze (14 Nov 2026) nothing is repeated in the sheet: every change is logged as
 *  done, with no steps (MasterChange's hook does the same for every writer). */
function logged(_def: ListDef, _steps: string[]): { sheetSteps: string[]; sheetDone: boolean; sheetDoneAt: Date } {
  return { sheetSteps: [], sheetDone: true, sheetDoneAt: new Date() };
}
const records = (n: number) => `${n.toLocaleString()} record${n === 1 ? '' : 's'} use${n === 1 ? 's' : ''}`;

// ── Parsing what the page sends ──────────────────────────────────────────────

const LOCAL_RE = /^(\d{4})-(\d{1,2})-(\d{1,2})[ T](\d{1,2}):(\d{2})$/;
const pad = (n: number) => String(n).padStart(2, '0');

export function parseCoordsText(text: string): { lat: number; lng: number } | null {
  const m = text.trim().match(/^(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)$/);
  if (!m) return null;
  const lat = Number(m[1]), lng = Number(m[2]);
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}

interface Parsed { values: Values; fields: Record<string, unknown>; errors: string[] }

/** Turns the page's input into the row's values (for logging) and the document's fields. */
export async function parseInput(def: ListDef, userId: string, raw: Record<string, unknown>): Promise<Parsed> {
  const values: Values = {};
  const fields: Record<string, unknown> = {};
  const errors: string[] = [];
  let offsets: Map<string, number> | null = null;

  for (const c of def.columns) {
    const v = raw[c.key];
    if (c.type === 'text') {
      const t = typeof v === 'string' ? v.trim() : v == null ? '' : String(v).trim();
      if (!t && c.required) errors.push(`${c.label} is required.`);
      values[c.key] = t || null;
      fields[c.key] = t;
    } else if (c.type === 'number') {
      const t = typeof v === 'number' ? String(v) : typeof v === 'string' ? v.replace(/,/g, '').trim() : '';
      const n = t === '' ? NaN : Number(t);
      if (t === '' && !c.required) { values[c.key] = null; fields[c.key] = null; continue; }
      if (!Number.isFinite(n)) { errors.push(`${c.label} must be a number.`); continue; }
      values[c.key] = n;
      fields[c.key] = n;
    } else if (c.type === 'groups') {
      // "bowel, place" (or an array) → known keys in the form's order; stored in groups.<key>.
      const given = (Array.isArray(v) ? v : typeof v === 'string' ? v.split(',') : []).map(x => String(x).trim()).filter(Boolean);
      const unknown = given.filter(k => !ENTRY_GROUPS.some(g => g.key === k));
      if (unknown.length) { errors.push(`${c.label}: unknown group ${unknown.join(', ')}.`); continue; }
      const keys = ENTRY_GROUPS.map(g => g.key).filter(k => given.includes(k));
      values[c.key] = keys.length ? keys.join(', ') : null;
      fields.groups = { ...((fields.groups as object) ?? {}), [c.key]: keys };
    } else if (c.type === 'coords') {
      const p = typeof v === 'string' ? parseCoordsText(v) : null;
      if (!p) { errors.push(`${c.label}: write it as "latitude, longitude", e.g. 51.37, -0.45.`); continue; }
      values[c.key] = p;
      fields.lat = p.lat;
      fields.lng = p.lng;
    } else if (c.type === 'zoneTime') {
      const o = (v && typeof v === 'object' ? v : {}) as { timezone?: string; local?: string };
      const tz = (o.timezone ?? '').trim();
      const local = (o.local ?? '').trim();
      if (!tz && !local) {
        if (c.required) errors.push(`${c.label} is required.`);
        values[c.key] = null; fields[c.key] = null; continue;
      }
      if (!tz || !local) { errors.push(`${c.label}: fill both the time zone and the time, or neither.`); continue; }
      if (!offsets) {
        const zones = await TimezoneMaster.find({ userId }).select('code offsetUTC').lean() as any[];
        offsets = new Map(zones.map(z => [z.code, z.offsetUTC]));
      }
      const off = offsets.get(tz);
      if (off === undefined) { errors.push(`${c.label}: time zone "${tz}" is not in the time zone list.`); continue; }
      const m = local.match(LOCAL_RE);
      const [y, mo, d, h, mi] = m ? m.slice(1).map(Number) : [];
      const naive = m ? Date.UTC(y, mo - 1, d, h, mi) : NaN;
      const chk = new Date(naive);
      if (!m || chk.getUTCMonth() !== mo - 1 || chk.getUTCDate() !== d || h > 23 || mi > 59) {
        errors.push(`${c.label}: write the time as YYYY-MM-DD HH:mm.`); continue;
      }
      const norm = `${y}-${pad(mo)}-${pad(d)} ${pad(h)}:${pad(mi)}`;
      values[c.key] = { timezone: tz, local: norm };
      fields[c.key] = { timezone: tz, local: norm, at: new Date(naive - off * 3600_000) };
    }
  }
  return { values, fields, errors };
}

// ── How many records use a row ───────────────────────────────────────────────

export async function rowUsage(def: ListDef, userId: string, values: Record<string, unknown>): Promise<number | null> {
  if (!def.usage?.length) return null;
  const or: Record<string, unknown>[] = [];
  for (const spec of def.usage) {
    if (spec.when && !Object.entries(spec.when).every(([k, v]) => values[k] === v)) continue;
    const cols = Object.keys(spec.key);
    if (cols.some(c => values[c] == null || values[c] === '')) continue;
    if (spec.unwind?.length && cols.length > 1) {
      const base = spec.unwind[0];
      or.push({ [base]: { $elemMatch: Object.fromEntries(cols.map(c => [spec.key[c].slice(base.length + 1), values[c]])) } });
    } else {
      or.push(Object.fromEntries(cols.map(c => [spec.key[c], values[c]])));
    }
  }
  if (!or.length) return 0;
  return Log.countDocuments({ userId, $or: or });
}

// ── Sheet steps ──────────────────────────────────────────────────────────────

function cellsText(def: ListDef, v: Values | Record<string, unknown>): string {
  return def.sheet.order.map(k => {
    const x = v[k] as CellValue;
    if (x == null || x === '') return '(empty)';
    if (typeof x === 'object' && 'local' in x) { const [d, t] = x.local.split(' '); return `${x.timezone} | ${d} | ${t}`; }
    if (typeof x === 'object' && 'lat' in x) return `${x.lat}, ${x.lng}`;
    return String(x);
  }).join(' | ');
}

export function sheetSteps(def: ListDef, kind: 'add' | 'edit' | 'delete', before: Values | null, after: Values | null): string[] {
  const any = (after ?? before)!;
  const where = typeof def.sheet.where === 'function' ? def.sheet.where(any) : def.sheet.where;
  const steps: string[] = [];
  if (def.sheet.column) {
    if (kind === 'add') steps.push(`${where}: add ${after!.value}.`);
    if (kind === 'edit') steps.push(`${where}: change ${before!.value} to ${after!.value}.`);
    if (kind === 'delete') steps.push(`${where}: remove ${before!.value} and move the values below it up.`);
    if (kind === 'add' && def.sheet.dropdown) steps.push(`Check the dropdown in ${def.sheet.dropdown} still covers the whole column.`);
  } else {
    if (kind === 'add') steps.push(`${where}: add a row ${cellsText(def, after!)}.`);
    if (kind === 'edit') steps.push(`${where}: change the row ${cellsText(def, before!)} to ${cellsText(def, after!)}.`);
    if (kind === 'delete') steps.push(`${where}: delete the row ${cellsText(def, before!)}.`);
  }
  return steps;
}

// ── Checks shared by add and edit ────────────────────────────────────────────

async function checkRow(def: ListDef, userId: string, p: Parsed, selfId: Types.ObjectId | string | null, confirmNew: boolean): Promise<WriteResult | null> {
  const model = def.model();
  const scope = { userId, ...(def.filter ?? {}) };
  const notSelf = selfId ? { _id: { $ne: selfId } } : {};

  // New value in a "pick existing" column
  if (!confirmNew) {
    for (const c of def.columns.filter(c => c.pickExisting)) {
      const val = p.fields[c.key];
      if (!val) continue;
      const exists = await model.exists({ ...scope, [c.key]: val });
      if (!exists) return { ok: false, status: 409, error: `"${val}" is a new ${c.label.toLowerCase()}.`, needsConfirm: { column: c.key, label: c.label, value: String(val) } };
    }
  }

  // Duplicates (favourite places are checked by period instead)
  if (def.slug !== 'favorite-place') {
    const dup = await model.findOne({ ...scope, ...notSelf, ...Object.fromEntries(def.unique.map(k => [k, p.fields[k]])) }).lean() as any;
    if (dup) {
      const what = def.unique.map(k => p.fields[k]).join(' / ');
      const extra = def.slug === 'activity' && dup.category !== p.fields.category ? ` (in ${dup.category})` : '';
      return fail(409, `${what} is already in this list${extra}.`);
    }
  }

  // Favourite places: from before to, no overlap with the same label
  if (def.slug === 'favorite-place') {
    const from = p.fields.from as { at: Date } | null;
    const to = p.fields.to as { at: Date } | null;
    if (from && to && from.at >= to.at) return fail(400, 'From must be before To.');
    const others = await model.find({ ...scope, ...notSelf, label: p.fields.label }).lean() as any[];
    const s1 = from?.at.getTime() ?? -Infinity, e1 = to?.at.getTime() ?? Infinity;
    for (const o of others) {
      const s2 = o.from?.at ? new Date(o.from.at).getTime() : -Infinity;
      const e2 = o.to?.at ? new Date(o.to.at).getTime() : Infinity;
      if (s1 <= e2 && s2 <= e1) return fail(409, `This period overlaps "${o.name}" for ${p.fields.label}.`);
    }
  }
  return null;
}

// ── Add / edit / delete ──────────────────────────────────────────────────────

export async function addRow(def: ListDef, userId: string, raw: Record<string, unknown>, confirmNew: boolean): Promise<WriteResult> {
  const p = await parseInput(def, userId, raw);
  if (p.errors.length) return fail(400, p.errors.join(' '));
  const bad = await checkRow(def, userId, p, null, confirmNew);
  if (bad) return bad;

  const model = def.model();
  const doc: Record<string, unknown> = { userId, ...(def.filter ?? {}), ...p.fields };
  if (def.filter?.listName) {
    const last = await model.findOne({ userId, ...def.filter }).sort({ order: -1 }).lean() as any;
    doc.order = (last?.order ?? 0) + 1;
  }
  const created = await model.create(doc);
  await MasterChange.create({
    userId, list: def.slug, kind: 'add', rowId: String(created._id),
    after: p.values, ...logged(def, sheetSteps(def, 'add', null, p.values)),
  });
  return { ok: true, id: String(created._id), sheetNeeded: !def.sheet.tabUnused };
}

export async function editRow(def: ListDef, userId: string, id: string, raw: Record<string, unknown>, confirmNew: boolean): Promise<WriteResult> {
  const model = def.model();
  const existing = await model.findOne({ _id: id, userId, ...(def.filter ?? {}) }).lean() as any;
  if (!existing) return fail(404, 'This row no longer exists. Reload the page.');
  const before = toRow(def, existing).values;

  const p = await parseInput(def, userId, raw);
  if (p.errors.length) return fail(400, p.errors.join(' '));

  const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
  if (def.columns.every(c => same(before[c.key], p.values[c.key]))) return fail(400, 'Nothing changed.');

  const changedFixed = (def.fixedOnEdit ?? []).filter(k => !same(before[k], p.values[k]));
  if (changedFixed.length) {
    const labels = changedFixed.map(k => def.columns.find(c => c.key === k)?.label ?? k).join(', ');
    return fail(409, def.fixedWhy ? `${def.fixedWhy}.` : `${labels} can't change here: records refer to it by name, and renaming comes later.`);
  }

	const changedLocked = lockedColumns(def).filter(k => !same(before[k], p.values[k]));
  // Activities and cost categories: a new name or category is a rename, move or
  // merge, used or not (open and planned records in the sheet may use it), so it
  // goes through the preview in rename.ts (#67 step 3).
  if (changedLocked.length && def.recordsFollow) {
    // The rename preview changes the name and category only: the groups would be lost.
    if (def.columns.some(c => c.type === 'groups' && !same(before[c.key], p.values[c.key]))) {
      return fail(409, 'Change the groups and the name in two steps: save the groups first, then rename.');
    }
    return { ok: false, status: 409, error: 'This is a rename, move or merge: preview it first.', needsRename: true };
  }
  if (changedLocked.length) {
    const used = await rowUsage(def, userId, before as Record<string, unknown>);
    if (used) {
      const labels = changedLocked.map(k => def.columns.find(c => c.key === k)?.label ?? k).join(', ');
      return fail(409, `${labels} can't change: ${records(used)} this row. Renaming and merging come later.`);
    }
  }

  const bad = await checkRow(def, userId, p, existing._id, confirmNew);
  if (bad) return bad;

  await model.updateOne({ _id: existing._id }, { $set: p.fields });
  await MasterChange.create({
    userId, list: def.slug, kind: 'edit', rowId: id,
    before, after: p.values, ...logged(def, sheetSteps(def, 'edit', before, p.values)),
  });
  return { ok: true, id, sheetNeeded: !def.sheet.tabUnused };
}

export async function deleteRow(def: ListDef, userId: string, id: string): Promise<WriteResult> {
  const model = def.model();
  const existing = await model.findOne({ _id: id, userId, ...(def.filter ?? {}) }).lean() as any;
  if (!existing) return fail(404, 'This row no longer exists. Reload the page.');
  const before = toRow(def, existing).values;

  // Place points count as the list does (8 Nov): a record whose name only reaches this
  // point through a favourite label (Morrisons → Morrisons Weybridge in its period) or
  // whose "A - B" uses another point doesn't need it. Other lists: the plain count.
  let used: number | null;
  if (def.placeDetails) {
    const all = (await model.find({ userId, ...(def.filter ?? {}) }).lean() as any[]).map(d => toRow(def, d));
    used = (await computeUsage(def, userId, all)).used[String(existing._id)] ?? 0;
  } else {
    used = await rowUsage(def, userId, before as Record<string, unknown>);
  }
  if (used) return fail(409, `Can't delete: ${records(used)} this row.`);
  // (4 Dec) A value one of the names holds (/admin/names): the name would point at nothing.
  const link = rowLink(def, existing);
  if (link?.value) {
    const roles = await rolesUsing(userId, link.src, link.value);
    if (roles.length) return fail(409, `Can't delete: ${link.value} is used in Names (${roles.join(', ')}). Change it on /admin/names first.`);
  }
  // Place points: 집 / 회사 … resolve to it in a favourite-place period, with or
  // without records yet; deleting it would leave that period without a point.
  if (def.viaFavorites) {
    const fav = await FavoritePlace.find({ userId, name: before.name }).select('label').lean() as any[];
    if (fav.length) return fail(409, `Can't delete: it is the place for ${[...new Set(fav.map(f => f.label))].join(', ')} in ${fav.length === 1 ? 'a favourite-place period' : `${fav.length} favourite-place periods`}. Change those periods first.`);
  }

  await model.deleteOne({ _id: existing._id });
  await MasterChange.create({
    userId, list: def.slug, kind: 'delete', rowId: id,
    before, ...logged(def, sheetSteps(def, 'delete', before, null)),
  });
  return { ok: true, id, sheetNeeded: !def.sheet.tabUnused };
}
