// Editing and deleting one record (#70, Design §15.6). Server only.
//
// Agreed with Hyoje on 26–27 Oct:
//   - the form edits the record's own shape (form.ts); the checks run on the record
//     itself: master lists, ingredients, the same record twice, the sheet's separators
//   - each save is ONE change-list entry (master_change, list 'records') with one line
//     per changed cell (sheetCells.ts) and one Mark repeated tick; while it is
//     unticked, the migrations stop, as they do for list changes
//   - a record whose start year moves to another tab: delete the row there, add it here
//   - a deleted record moves whole to log_trash; Undo puts it back
//   - test database first, then production (Design §15.2)
// Undo works until a migration rebuilds the record's year (its _id is then gone);
// after the tick, the undo is its own entry with the sheet steps to reverse it.
// #71 (8 Nov): a record made in the entry app (origin 'app') is not in the sheet, so its
// edits and deletes are logged as already done (extra.noSheet) and show no sheet steps;
// a record ended here must then have its activity's required groups (groups.ts).


import { mergeEdit, nothingChanged } from './mergeEdit';
import mongoose from 'mongoose';
import Log from '../../models/Log';
import LogTrash from '../../models/LogTrash';
import MasterChange from '../../models/MasterChange';
import ActivityMaster from '../../models/ActivityMaster';
import TimezoneMaster from '../../models/TimezoneMaster';
import LogPlan from '../../models/LogPlan';
import { instantOf } from '../entry/time';
import { loadMasterChecks, unknownValues } from '../migration/checkRecords';
import { recordKey, existingQuery, yearTabFor, KEY_FIELDS } from '../migration/staging';
import { missingIngredients, describeMissing } from './ingredients';
import { getArchiveUntil } from '../archiveYear';
import { buildRecord, calendarChanged, fromRecord, overlapChanged, wholeMealChanged, type FormContext, type RecordForm } from './form';
import { sheetChange, deleteRowLines, addRowLines, findRowText, type ChangeLine, type PlainChange } from './sheetCells';
import { isOpen, missingRequired } from '../entry/groups';
import { allowUnfinished, endAheadToPlanned, plannedEndChanged, relaxOpen, tightenOnEnd, NO_END_NOTE } from '../entry/drafts';

import { loadNames } from '@/lib/names/names-db';
const APP_ONLY = ['Nothing to do in the sheet.'];
/** No sheet step: made in the app, or any record once the sheet is frozen. */
const appMade = (doc: any) => !SHEET_IS_TRUTH || doc?.origin === 'app';

export const RECORDS_LIST = 'records';

/** Until the freeze the sheet was the truth: list values couldn't hold its separators, and every
 *  edit of a sheet record had steps to repeat in the sheet. The 2026 tab was frozen at midnight
 *  13/14 Nov 2026 (#74): since then no record change has a sheet step, and lists may hold
 *  , + | (the export file separates with • and ‖). */
export const SHEET_IS_TRUTH = false;

type Fail = { ok: false; status: number; error: string; problems?: string[] };
const fail = (status: number, error: string, problems?: string[]): Fail => ({ ok: false, status, error, ...(problems ? { problems } : {}) });

export async function loadFormContext(userId: string): Promise<FormContext> {
  const [acts, zones] = await Promise.all([
    ActivityMaster.find({ userId }).select('name category').lean(),
    TimezoneMaster.find({ userId }).select('code offsetUTC ianaTimezone').lean(),
  ]);
  return {
    activityCategory: new Map((acts as any[]).map(a => [a.name, a.category])),
    zones: new Map((zones as any[]).map(z => [z.code, { offset: z.offsetUTC, iana: z.ianaTimezone || undefined }])),
    sheetIsTruth: SHEET_IS_TRUTH,
    names: await loadNames(userId),
  };
}

const iso = (d: unknown) => (d instanceof Date ? d.toISOString() : d ? new Date(d as any).toISOString() : '');
const toText = (tab: string, findRow: string, lines: ChangeLine[]) =>
  lines.map(l => `${tab} · ${findRow} · ${l.column}: ${l.what}${l.before || l.after ? ` (${l.before || '(empty)'} → ${l.after || '(empty)'})` : ''}`);

// ── Read ─────────────────────────────────────────────────────────────────────

export async function getForEdit(userId: string, id: string) {
  if (!mongoose.isValidObjectId(id)) return fail(404, 'Unknown record.');
  const doc = await Log.findOne({ _id: id, userId }).lean() as any;
  if (!doc) return fail(404, 'This record no longer exists (deleted, or rebuilt by a migration). Open it again from the Calendar or Search.');
  return editView(doc, await getArchiveUntil(userId));
}

/** GET /api/records/<id>'s answer for a record already read (also the offline pack, §15.21). */
export function editView(doc: any, archiveUntil: Awaited<ReturnType<typeof getArchiveUntil>>) {
  return {
    ok: true as const,
    id: String(doc._id),
    form: fromRecord(doc),
    updatedAt: iso(doc.updatedAt),
    category: doc.activity?.category ?? null,
    tab: yearTabFor(doc, archiveUntil),
    findRow: findRowText(doc),
    noSheet: appMade(doc),
    // (14 Dec) The form shows the activity's required groups whenever saving will insist on
    // them (an open record, one being ended, or one flagged as needing details — check below).
    needsDetails: !!doc.needsDetails,
  };
}

// ── Check ────────────────────────────────────────────────────────────────────

interface Prepared {
  base: any;
  doc: any;
  problems: string[];
  warnings: string[];
  title: string;
  change: ReturnType<typeof sheetChange>;
  /** Still going and its start moved to the future: back to Coming up (17 Nov). */
  toPlan: boolean;
}

async function prepare(userId: string, id: string, form: RecordForm): Promise<{ ok: true; p: Prepared } | Fail> {
  if (!mongoose.isValidObjectId(id)) return fail(404, 'Unknown record.');
  if (!form || typeof form !== 'object') return fail(400, 'Send { form }.');
  const base = await Log.findOne({ _id: id, userId }).lean() as any;
  if (!base) return fail(404, 'This record no longer exists (deleted, or rebuilt by a migration).');

  const ctx = await loadFormContext(userId);
  const built = buildRecord(form, base, ctx);
  const doc = { ...built.doc, userId };
  const problems = [...built.problems];
  const warnings = [...built.warnings];
  // A record made in the app: an End still to come is its planned end (drafts.ts). A sheet
  // record keeps what was typed, as the sheet has no planned end.
  // A record still going whose start moves to the future goes back to Coming up as a plan
  // (Hyoje, 17 Nov), so its End, if any, is the planned end there too.
  // (v4.50, Hyoje 6 Dec) An all-day record moved to a later day goes back too: a day still to
  // come is a plan.
  const startAhead = (instantOf(doc.start) ?? 0) > Date.now();
  const allDay = !String(doc.start?.hour ?? '').trim() && !String(doc.end?.hour ?? '').trim();
  const goesBack = (isOpen(base) || allDay) && startAhead;
  if (base?.origin === 'app' || goesBack) endAheadToPlanned(doc, warnings, undefined, goesBack); // sheet records keep their End
  const toPlan = goesBack && !doc.end?.year;

  // Master lists. An unknown activity is already reported, so its pair is not.
  const checks = (await loadMasterChecks(userId)).filter(c => doc.activity.category || c.def.slug !== 'activity');
  problems.push(...unknownValues(doc, checks));

  // Ingredients: a food or drink the edit adds or changes must name them; one left
  // as it was may stay (older records were filled by scripts, a few still say Not Defined).
  const untouched = (kind: string, item: string) => {
    const list = kind === 'food' ? base?.food?.foods : base?.food?.drinks;
    return (Array.isArray(list) ? list : []).some((x: any) => x?.item === item && missingIngredients({ food: { [kind === 'food' ? 'foods' : 'drinks']: [x] } }).length);
  };
  for (const m of missingIngredients(doc)) {
    if (untouched(m.kind, m.item)) warnings.push(`${describeMissing(m)} still has no ingredients (as before)`);
    else problems.push(`${describeMissing(m)} has no ingredients — choose at least one`);
  }

  // The same record twice: activity + title + start + end (the Staging rule) — among open
  // plans when it is going back to Coming up.
  const others = toPlan
    ? await LogPlan.find({ ...existingQuery(userId, [doc]), 'plan.state': 'open', 'plan.recordId': { $ne: base._id } }).select(KEY_FIELDS).lean()
    : await Log.find({ ...existingQuery(userId, [doc]), _id: { $ne: base._id } }).select(KEY_FIELDS).lean();
  if ((others as any[]).some(o => recordKey(o) === recordKey(doc))) {
    problems.push(toPlan ? 'Another plan has the same activity, title, start and end' : 'Another record has the same activity, title, start and end');
  }

  // An open record, or one ended here: its activity's required groups (#71). While it
  // stays open they only warn (drafts.ts); ending it needs them.
  if ((isOpen(base) || isOpen(doc) || base?.needsDetails) && doc.activity?.name) {
    const acts = await ActivityMaster.find({ userId }).select('name category groups').lean() as any[];
    for (const label of missingRequired(doc, acts)) problems.push(`${label} is required for ${doc.activity.name}`);
  }

  const archiveUntil = await getArchiveUntil(userId);
  const change = sheetChange(base, doc, yearTabFor(base, archiveUntil), yearTabFor(doc, archiveUntil), ctx.names);
  // A record already dated ahead (made before v4.50) may be saved as it is: it goes back.
  if (!toPlan && !change.lines.length && !plannedEndChanged(base, doc) && !calendarChanged(base, doc) && !overlapChanged(base, doc) && !wholeMealChanged(base, doc)) problems.push('Nothing changed');
  const tight = tightenOnEnd(base, doc, [...new Set(problems)], warnings);
  let relaxed = relaxOpen(doc, tight.problems, tight.warnings);
  // Ended with details still to come (29 Nov): an open or already-marked record only.
  relaxed = allowUnfinished(base, doc, relaxed.problems, relaxed.warnings, !!toPlan);
  if (toPlan) {
    relaxed.warnings = relaxed.warnings.filter(w => !NO_END_NOTE.test(w));   // not an open record any more: a plan
    relaxed.warnings.unshift('The start is still to come: saving moves it back to Coming up as a plan.');
  }
  return { ok: true, p: { base, doc, problems: relaxed.problems, warnings: relaxed.warnings, title: `Edit: ${findRowText(base)}`, change, toPlan } };
}

export async function previewEdit(userId: string, id: string, form: RecordForm) {
  const r = await prepare(userId, id, form);
  if (!r.ok) return r;
  const { problems, warnings, title, change } = r.p;
  return { ok: true as const, problems, warnings, title, ...change, noSheet: appMade(r.p.base) || !change.lines.length, toPlan: r.p.toPlan };
}

// ── Save ─────────────────────────────────────────────────────────────────────

/** An edit saved on the phone with no signal, sent later (11 Dec, Design §15.20): only the
 *  fields changed on the phone are applied to the record as it is now (mergeEdit); the same
 *  field changed elsewhere meanwhile → the phone wins. Shows in Record changes like any edit. */
export async function saveQueuedEdit(userId: string, id: string, base: RecordForm, edited: RecordForm) {
  const cur = await getForEdit(userId, id);
  if (!cur.ok) return cur;
  if (nothingChanged(base as any, edited as any)) return { ok: true as const, nothing: true, updatedAt: cur.updatedAt };
  const form = mergeEdit(cur.form as any, base as any, edited as any) as RecordForm;
  const r = await saveEdit(userId, id, form, cur.updatedAt);
  // Changed again in the moment between reading and saving: once more.
  if (!r.ok && (r as any).status === 409) {
    const again = await getForEdit(userId, id);
    if (!again.ok) return again;
    return saveEdit(userId, id, mergeEdit(again.form as any, base as any, edited as any) as RecordForm, again.updatedAt);
  }
  return r;
}

export async function saveEdit(userId: string, id: string, form: RecordForm, updatedAt: string) {
  const r = await prepare(userId, id, form);
  if (!r.ok) return r;
  const { base, doc, problems, title, change } = r.p;
  if (!updatedAt || iso(base.updatedAt) !== updatedAt) {
    return fail(409, 'This record was changed since you opened it. Reload it and make the change again.');
  }
  if (problems.length) return fail(422, 'The record was not saved.', problems);
  if (r.p.toPlan) return moveToPlan(userId, base, doc);

  const now = new Date();
  const saved = { ...doc, _id: base._id, ...(base?.origin === 'app' ? { origin: 'app' } : {}), createdAt: base.createdAt, updatedAt: now };
  // A sheet record whose only change is its planned end: the sheet has no planned end,
  // so nothing to do there either (Hyoje, 10 Nov).
  const noSheet = appMade(base) || !change.lines.length;
  const session = await mongoose.startSession();
  let changeId = '';
  try {
    await session.withTransaction(async () => {
      const res = await Log.replaceOne({ _id: base._id, userId, updatedAt: base.updatedAt }, saved, { session, timestamps: false } as any);
      if (!res.matchedCount) throw Object.assign(new Error('changed'), { conflict: true });
      const [ch] = await MasterChange.create([{
        userId, list: RECORDS_LIST, kind: 'edit', rowId: String(base._id),
        before: base, after: saved, recordsChanged: 1, recordIds: [base._id],
        sheetSteps: noSheet ? APP_ONLY : toText(change.tab, change.findRow, change.lines),
        ...(noSheet ? { sheetDone: true, sheetDoneAt: now } : {}),
        extra: { title, ...change, afterUpdatedAt: now, noSheet },
      }], { session });
      changeId = String(ch._id);
    });
  } catch (e: any) {
    if (e?.conflict) return fail(409, 'This record was changed since you opened it. Reload it and make the change again.');
    throw e;
  } finally {
    await session.endSession();
  }
  return { ok: true as const, changeId, updatedAt: now.toISOString(), ...change, noSheet };
}

/**
 * A record still going whose start was moved to the future becomes a plan again (Hyoje,
 * 17 Nov): it leaves `log` and waits in Coming up. The plan it was started from (if any)
 * opens again with the new fields; otherwise a new plan under the record's ID. Like the
 * other plan steps it makes no change-list entry — the plan holds everything.
 */
async function moveToPlan(userId: string, base: any, doc: any) {
  const now = new Date();
  const { _id: _i, createdAt: _c, updatedAt: _u, origin: _o, __v: _v, ...fields } = doc;
  const from = await LogPlan.findOne({ userId, 'plan.recordId': base._id, 'plan.state': 'done' }).lean() as any;
  const planId = from?._id ?? ((await LogPlan.exists({ _id: base._id })) ? new mongoose.Types.ObjectId() : base._id);
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const res = await Log.deleteOne({ _id: base._id, userId, updatedAt: base.updatedAt }, { session });
      if (!res.deletedCount) throw Object.assign(new Error('changed'), { conflict: true });
      const plan = { ...(from?.plan ?? {}), state: 'open', recordId: null, doneBy: null, doneAt: null, edited: true };
      if (from) {
        await LogPlan.replaceOne({ _id: from._id, userId }, { ...fields, userId, _id: from._id, createdAt: from.createdAt, updatedAt: now, plan }, { session, timestamps: false } as any);
      } else {
        await LogPlan.create([{ ...fields, userId, _id: planId, createdAt: base.createdAt ?? now, updatedAt: now, plan }], { session });
      }
    });
  } catch (e: any) {
    if (e?.conflict) return fail(409, 'This record was changed since you opened it. Reload it and make the change again.');
    throw e;
  } finally {
    await session.endSession();
  }
  return { ok: true as const, toPlan: true, planId: String(planId), updatedAt: now.toISOString() };
}

// ── Delete ───────────────────────────────────────────────────────────────────

export async function deleteRecord(userId: string, id: string, updatedAt: string) {
  if (!mongoose.isValidObjectId(id)) return fail(404, 'Unknown record.');
  const base = await Log.findOne({ _id: id, userId }).lean() as any;
  if (!base) return fail(404, 'This record no longer exists.');
  if (!updatedAt || iso(base.updatedAt) !== updatedAt) {
    return fail(409, 'This record was changed since you opened it. Reload it first.');
  }
  const archiveUntil = await getArchiveUntil(userId);
  const tab = yearTabFor(base, archiveUntil) ?? '(no tab)';
  const lines = deleteRowLines(base, tab);
  const findRow = findRowText(base);
  const now = new Date();
  const noSheet = appMade(base);

  const session = await mongoose.startSession();
  let changeId = '';
  try {
    await session.withTransaction(async () => {
      const res = await Log.deleteOne({ _id: base._id, userId, updatedAt: base.updatedAt }, { session });
      if (!res.deletedCount) throw Object.assign(new Error('changed'), { conflict: true });
      const [ch] = await MasterChange.create([{
        userId, list: RECORDS_LIST, kind: 'delete', rowId: String(base._id),
        before: base, after: null, recordsChanged: 1, recordIds: [base._id],
        sheetSteps: noSheet ? APP_ONLY : toText(tab, findRow, lines),
        ...(noSheet ? { sheetDone: true, sheetDoneAt: now } : {}),
        extra: { title: `Delete: ${findRow}`, tab, findRow, moveTo: null, lines, noSheet },
      }], { session });
      changeId = String(ch._id);
      await LogTrash.create([{ userId, record: base, deletedAt: now, changeId: ch._id }], { session });
    });
  } catch (e: any) {
    if (e?.conflict) return fail(409, 'This record was changed since you opened it. Reload it first.');
    throw e;
  } finally {
    await session.endSession();
  }
  return { ok: true as const, changeId, tab, findRow, lines, noSheet };
}

// ── Undo ─────────────────────────────────────────────────────────────────────

/** Why a record change can't be undone, judged from the entry alone; null if it may be. */
export function recordUndoBlocked(ch: any): string | null {
  if (ch.undoneAt) return 'Already undone.';
  if (ch.undoOf) return 'This is an undo; make the change again instead.';
  if (ch.kind !== 'edit' && ch.kind !== 'delete' && ch.kind !== 'replace') return 'This change can’t be undone.';
  return null;
}

export async function undoRecordChange(userId: string, ch: any) {
  const blocked = recordUndoBlocked(ch);
  if (blocked) return fail(409, blocked);
  const archiveUntil = await getArchiveUntil(userId);
  const sheetNeeded: boolean = false; // the sheet is frozen (14 Nov 2026): an undo has nothing to repeat there
  const now = new Date();
  const nothing = ['Nothing to do in the sheet: this was undone before it was repeated there.'];

  let restore: any;
  let lines: ChangeLine[] = [];
  let changes: PlainChange[] = [];
  let tab = '', findRow = '', moveTo: string | null = null;
  let kind: 'edit' | 'add';
  let current: any = null;

  if (ch.kind === 'edit') {
    current = await Log.findOne({ _id: ch.rowId, userId }).lean() as any;
    if (!current) return fail(409, 'Undo is no longer possible: the record was deleted or rebuilt by a migration since. Edit it again instead.');
    if (iso(current.updatedAt) !== iso(ch.extra?.afterUpdatedAt)) return fail(409, 'Undo is no longer possible: the record was changed again since. Edit it again instead.');
    restore = { ...ch.before, updatedAt: now };
    const c = sheetChange(current, ch.before, yearTabFor(current, archiveUntil), yearTabFor(ch.before, archiveUntil), await loadNames(userId));
    ({ tab, findRow, moveTo, lines, changes } = c);
    kind = 'edit';
  } else {
    const trash = await LogTrash.findOne({ userId, 'record._id': ch.recordIds?.[0] ?? ch.rowId }).lean() as any;
    if (!trash) return fail(409, 'Undo is no longer possible: the deleted record is no longer in the trash.');
    // updatedAt now: the Google Calendar sync looks at records changed since its last run.
    restore = { ...trash.record, updatedAt: now };
    if (await Log.exists({ _id: restore._id })) return fail(409, 'Undo is no longer possible: the record is back already.');
    // A migration that rebuilt the record's year since the delete has re-created every
    // record of that year; putting this one back could then double it.
    const oldest = await Log.findOne({ userId, 'start.year': restore?.start?.year }).sort({ createdAt: 1 }).select('createdAt').lean() as any;
    if (oldest && new Date(oldest.createdAt) > new Date(ch.createdAt)) {
      return fail(409, `Undo is no longer possible: a migration has rebuilt ${restore?.start?.year} since the delete. If the row is still in the sheet, the record is back already.`);
    }
    const twins = await Log.find(existingQuery(userId, [restore])).select(KEY_FIELDS).lean();
    if ((twins as any[]).some(o => recordKey(o) === recordKey(restore))) return fail(409, 'Undo is no longer possible: another record has the same activity, title, start and end.');
    tab = yearTabFor(restore, archiveUntil) ?? '(no tab)';
    findRow = findRowText(restore);
    lines = addRowLines(restore, tab);
    kind = 'add';
  }

  const steps = sheetNeeded ? toText(tab, findRow, lines) : nothing;
  const session = await mongoose.startSession();
  let newId = '';
  try {
    await session.withTransaction(async () => {
      if (kind === 'edit') {
        const res = await Log.replaceOne({ _id: current._id, userId, updatedAt: current.updatedAt }, restore, { session, timestamps: false } as any);
        if (!res.matchedCount) throw Object.assign(new Error('changed'), { conflict: true });
      } else {
        await Log.create([restore], { session, timestamps: false } as any);
        await LogTrash.deleteOne({ userId, 'record._id': restore._id }, { session });
      }
      await MasterChange.updateOne({ _id: ch._id }, {
        $set: { undoneAt: now, ...(sheetNeeded ? {} : { sheetDone: true, sheetDoneAt: now }) },
      }, { session });
      const [u] = await MasterChange.create([{
        userId, list: RECORDS_LIST, kind, rowId: ch.rowId,
        before: kind === 'edit' ? current : null, after: restore,
        recordsChanged: 1, recordIds: ch.recordIds,
        sheetSteps: steps, sheetDone: !sheetNeeded, sheetDoneAt: sheetNeeded ? null : now,
        undoOf: ch._id,
        extra: { title: `Undo: ${ch.extra?.title ?? ''}`, tab, findRow, moveTo, lines: sheetNeeded ? lines : [], changes: sheetNeeded ? changes : [], afterUpdatedAt: kind === 'edit' ? now : null },
      }], { session });
      newId = String(u._id);
    });
  } catch (e: any) {
    if (e?.conflict) return fail(409, 'Undo is no longer possible: the record was changed again since.');
    throw e;
  } finally {
    await session.endSession();
  }
  // The lines go back to the edit page's result screen (#70 step 3).
  return { ok: true as const, changeId: newId, recordsChanged: 1, sheetNeeded, tab, findRow, moveTo, lines: sheetNeeded ? lines : [], changes: sheetNeeded ? changes : [] };
}

// ── The Record changes page ──────────────────────────────────────────────────

export async function listRecordChanges(userId: string, opts: { since?: Date | null; limit?: number }) {
  const limit = Math.min(Math.max(opts.limit ?? 100, 1), 500);
  // The changes since the date asked (the sheet is frozen: nothing waits, 14 Nov).
  const rows = await MasterChange.find({ userId, list: RECORDS_LIST, ...(opts.since ? { createdAt: { $gte: opts.since } } : {}) })
    .sort({ createdAt: -1 }).limit(limit)
    .select('kind rowId recordsChanged sheetDone sheetDoneAt undoneAt undoOf createdAt extra.title extra.tab extra.findRow extra.moveTo extra.lines extra.changes extra.steps extra.places').lean() as any[];
  return rows.map(r => ({
    id: String(r._id),
    kind: r.kind,
    recordId: r.rowId,
    title: r.extra?.title ?? '',
    tab: r.extra?.tab ?? '',
    findRow: r.extra?.findRow ?? '',
    moveTo: r.extra?.moveTo ?? null,
    /** One line per changed cell; a filtered replace adds tab and findRow to each line. */
    lines: (r.extra?.lines ?? []) as (ChangeLine & { tab?: string; findRow?: string })[],
    /** Plain lines (edits saved from 5 Nov on; older entries and the rest have none). */
    changes: (r.extra?.changes ?? []) as PlainChange[],
    /** Find & Replace steps (an unfiltered replace). */
    steps: (r.extra?.steps ?? []) as string[],
    records: r.recordsChanged ?? 1,
    createdAt: r.createdAt,
    sheetDone: !!r.sheetDone,
    sheetDoneAt: r.sheetDoneAt ?? null,
    undoneAt: r.undoneAt ?? null,
    undoOf: r.undoOf ? String(r.undoOf) : null,
    undoBlocked: recordUndoBlocked(r),
  }));
}
