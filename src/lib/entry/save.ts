// New records and plans from the entry app (#71, Design §15.7). Server only.
//
// Agreed with Hyoje on 8 Nov 2026:
//   - one form for everything (the #70 form, form.ts); a start still to come makes a
//     PLAN (log_plan), anything else a RECORD (log). Insights only ever read records.
//   - a plan whose start has passed waits in To confirm until Hyoje acts:
//       Started / Done as planned → a record with the plan's times (a plan still under way
//                                    keeps its planned end; a meeting that runs over is edited)
//       Adjust → the form; a start still to come keeps it a plan, else it becomes a record
//       Delete → gone from every list, with Undo
//   - the phone makes each new record's ID, so an upload that is retried never makes a
//     record twice (the offline queue, step 3)
//   - new records make no change-list entry: until cutover the app writes only to the
//     test database (the trial run), and after cutover the sheet follows by the nightly
//     export (#72)
// The checks are the edit feature's: master lists, ingredients, the same record twice;
// plus the activity's required field groups (groups.ts).

import { mergeEdit, nothingChanged } from '@/lib/records/mergeEdit';
import { cleanNotify, nextAlertAt, type NotifyKey } from '../notify/alerts';
import { defaultOverlap } from './overlaps';
import mongoose from 'mongoose';
import Log from '../../models/Log';
import LogTrash from '../../models/LogTrash';
import LogPlan from '../../models/LogPlan';
import ActivityMaster from '../../models/ActivityMaster';
import { loadMasterChecks, unknownValues } from '../migration/checkRecords';
import { recordKey, existingQuery, KEY_FIELDS } from '../migration/staging';
import { missingIngredients, describeMissing } from '../records/ingredients';
import { loadFormContext } from '../records/edit';
import { buildRecord, fromRecord, type RecordForm } from '../records/form';
import { isOpen, missingRequired } from './groups';
import { allowUnfinished, endAheadToPlanned, relaxOpen, tightenOnEnd, TO_FINISH } from './drafts';
import { instantOf, addMinutes, daysBetween } from './time';

type Fail = { ok: false; status: number; error: string; problems?: string[] };
const fail = (status: number, error: string, problems?: string[]): Fail => ({ ok: false, status, error, ...(problems ? { problems } : {}) });
const iso = (d: unknown) => (d instanceof Date ? d.toISOString() : d ? new Date(d as any).toISOString() : '');

export type EntryKind = 'record' | 'plan';

/**
 * A record still to come is a plan. (v4.50, Hyoje 6 Dec) An all-day start means "sometime that
 * day": a plan until its day, in its own zone, is over — so an all-day entry for today is a plan.
 */
export function kindOf(doc: any, now = Date.now()): EntryKind {
  const t = instantOf(doc?.start);
  if (t == null) return 'record';
  const allDay = !String(doc?.start?.hour ?? '').trim();
  return (allDay ? t + 86_400_000 : t) > now ? 'plan' : 'record';
}

/** A form with no times: an all-day entry. */
const allDayForm = (f: any) => !String(f?.start?.hour ?? '').trim() && !String(f?.end?.hour ?? '').trim();

/** Whether a start has come at all (an all-day one from 00:00 on its day). */
const begun = (doc: any, now = Date.now()) => (instantOf(doc?.start) ?? 0) <= now;

export { blankForm, mergeForm } from './forms';
import { mergeForm } from './forms';
import { doneAsPlannedProblem } from './allday';

// ── Check ────────────────────────────────────────────────────────────────────

export interface Checked { doc: any; kind: EntryKind; problems: string[]; warnings: string[] }

/**
 * Builds and checks a new entry. `base` is a plan being turned into a record or
 * adjusted (its unchanged times are kept exactly); `selfId` is left out of the
 * same-record check.
 */
export async function checkEntry(userId: string, form: RecordForm, opts: { base?: any; selfId?: string; now?: number; kind?: EntryKind } = {}): Promise<Checked> {
  const ctx = await loadFormContext(userId);
  const built = buildRecord(form, opts.base ?? null, ctx);
  const doc = { ...built.doc, userId };
  const problems = [...built.problems];
  const warnings = [...built.warnings];
  // A plan or a record: `kind` when the caller knows (a plan being made a record; v4.50 an
  // all-day plan edited, which stays a plan).
  const kind = opts.kind ?? kindOf(doc, opts.now);
  // An End still to come is the planned end (Hyoje, 10 Nov; drafts.ts); a plan has none.
  endAheadToPlanned(doc, warnings, opts.now, kind === 'plan');

  const checks = (await loadMasterChecks(userId)).filter(c => doc.activity?.category || c.def.slug !== 'activity');
  problems.push(...unknownValues(doc, checks));
  for (const m of missingIngredients(doc)) problems.push(`${describeMissing(m)} has no ingredients — choose at least one`);

  // The activity's required groups (대변 → Bowel): needed once the record has an end; an
  // open record may wait for them (Hyoje, 8 Nov), and End now refuses until they are there.
  if (doc.activity?.name) {
    const acts = await ActivityMaster.find({ userId }).select('name category groups').lean() as any[];
    for (const label of missingRequired(doc, acts)) problems.push(`${label} is required for ${doc.activity.name}`);
  }

  // The same record twice (activity + title + start + end): among records, and among open plans.
  const model: any = kind === 'plan' ? LogPlan : Log;
  const q: any = { ...existingQuery(userId, [doc]) };
  if (kind === 'plan') q['plan.state'] = 'open';
  if (opts.selfId && mongoose.isValidObjectId(opts.selfId)) q._id = { $ne: new mongoose.Types.ObjectId(opts.selfId) };
  const others = await model.find(q).select(KEY_FIELDS).lean() as any[];
  if (others.some(o => recordKey(o) === recordKey(doc))) {
    problems.push(kind === 'plan' ? 'Another plan has the same activity, title, start and end' : 'Another record has the same activity, title, start and end');
  }
  // An open record may wait for what it lacks (drafts.ts); ending it needs everything.
  const tight = tightenOnEnd(opts.base, doc, [...new Set(problems)], warnings);
  const relaxed = relaxOpen(doc, tight.problems, tight.warnings, kind === 'plan');
  const done = allowUnfinished(opts.base ?? null, doc, relaxed.problems, relaxed.warnings, kind === 'plan');
  return { doc, kind, problems: done.problems, warnings: done.warnings };
}

// ── Notifications (§15.23) ───────────────────────────────────────────────────

/** A plan's notification fields from the form's value (undefined: a form from before the
 *  chip, or the outbox's — the plan keeps its own). Only a start with a time of day has
 *  alerts; the sent keys of an older start are dropped, so a moved plan notifies again. */
export function notifyFields(formNotify: unknown, doc: any, prev: any | null, now = Date.now()) {
  const notify: NotifyKey = formNotify === undefined ? cleanNotify(prev?.notify) : cleanNotify(formNotify);
  const startMs = doc?.start?.datetime ? instantOf(doc.start) : null;
  const sent = ((prev?.sent ?? []) as string[]).filter(k => startMs != null && k.endsWith(`@${startMs}`));
  return { notify, sent, alertAt: nextAlertAt(notify, startMs, sent, now) };
}

/** A plan's form as the editor opens it: the record's fields + the plan's 🔔. */
const planForm = (p: any) => ({ ...fromRecord(p), notify: cleanNotify(p?.plan?.notify) });

// ── New ──────────────────────────────────────────────────────────────────────

/** The form's check as you type. `planId`: the plan being edited — it is not its own twin
 *  (Hyoje, 17 Nov: editing a plan said "Another plan has the same …"). */
export async function previewNew(userId: string, form: RecordForm, planId?: string) {
  if (!form || typeof form !== 'object') return fail(400, 'Send { form }.');
  const base = planId ? await loadPlan(userId, planId) : null;
  const c = await checkEntry(userId, form, base ? { base, selfId: String(base._id), ...(allDayForm(form) ? { kind: 'plan' as const } : {}) } : {});
  return { ok: true as const, kind: c.kind, problems: c.problems, warnings: c.warnings };
}

/** Saves a new record or plan under the phone's ID; the same ID again returns what is there. */
export async function createEntry(userId: string, id: string | null | undefined, form: RecordForm) {
  if (!form || typeof form !== 'object') return fail(400, 'Send { id, form }.');
  if (id != null && !mongoose.isValidObjectId(id)) return fail(400, 'id must be a 24-character hex ID.');
  const _id = id ? new mongoose.Types.ObjectId(id) : new mongoose.Types.ObjectId();

  const there = async () => {
    const r = await Log.findOne({ _id, userId }).select('_id').lean();
    if (r) return 'record' as const;
    const p = await LogPlan.findOne({ _id, userId }).select('_id').lean();
    return p ? ('plan' as const) : null;
  };
  const known = await there();
  if (known) return { ok: true as const, id: String(_id), kind: known, already: true };

  const c = await checkEntry(userId, form);
  if (c.problems.length) return fail(422, 'Not saved.', c.problems);
  const now = new Date();
  const doc = { ...c.doc, _id, origin: 'app', createdAt: now, updatedAt: now };
  try {
    if (c.kind === 'plan') await LogPlan.create([{ ...doc, plan: { state: 'open', ...notifyFields((form as any).notify, c.doc, null) } }]);
    else await Log.create([doc]);
  } catch (e: any) {
    if (e?.code === 11000) return { ok: true as const, id: String(_id), kind: (await there()) ?? c.kind, already: true };
    throw e;
  }
  return { ok: true as const, id: String(_id), kind: c.kind, already: false, warnings: c.warnings };
}

// ── Plans ────────────────────────────────────────────────────────────────────

async function loadPlan(userId: string, id: string) {
  if (!mongoose.isValidObjectId(id)) return null;
  return await LogPlan.findOne({ _id: id, userId }).lean() as any;
}

export async function getPlan(userId: string, id: string) {
  const p = await loadPlan(userId, id);
  if (!p) return fail(404, 'This plan no longer exists.');
  return planView(p);
}

/** GET /api/entry/plans/<id>'s answer for a plan already read (also the offline pack, §15.21). */
export function planView(p: any) {
  return {
    ok: true as const, id: String(p._id), form: planForm(p), updatedAt: iso(p.updatedAt),
    state: p.plan?.state ?? 'open', repeatId: p.plan?.repeatId ? String(p.plan.repeatId) : null,
    recordId: p.plan?.recordId ? String(p.plan.recordId) : null,
  };
}

/** A plan's record fields, ready for `log`. */
function asRecord(doc: any, recordId: mongoose.Types.ObjectId, now: Date) {
  const { plan: _p, _id: _i, __v: _v, ...rest } = doc;
  return { ...rest, _id: recordId, origin: 'app', createdAt: now, updatedAt: now };
}

/** Writes the record and marks the plan done, in one transaction. */
async function happen(userId: string, plan: any, doc: any, doneBy: 'confirmed' | 'auto', session?: mongoose.ClientSession, givenId?: string) {
  const now = new Date();
  // Offline (#71 step 3): the phone names the record, so it can end it before it is sent.
  const recordId = givenId ? new mongoose.Types.ObjectId(givenId) : new mongoose.Types.ObjectId();
  const run = async (s: mongoose.ClientSession) => {
    const res = await LogPlan.updateOne(
      { _id: plan._id, userId, 'plan.state': 'open', updatedAt: plan.updatedAt },
      { $set: { 'plan.state': 'done', 'plan.recordId': recordId, 'plan.doneBy': doneBy, 'plan.doneAt': now, 'plan.alertAt': null } },
      { session: s },
    );
    if (!res.matchedCount) throw Object.assign(new Error('changed'), { conflict: true });
    await Log.create([asRecord(doc, recordId, now)], { session: s });
  };
  if (session) await run(session);
  else {
    const s = await mongoose.startSession();
    try { await s.withTransaction(() => run(s)); } finally { await s.endSession(); }
  }
  return recordId;
}

/** "09:30" → 570; '' → 0. */
const minutesOfHour = (h: string) => { const m = /^(\d{1,2}):(\d{2})/.exec(h || ''); return m ? Number(m[1]) * 60 + Number(m[2]) : 0; };

const CHANGED = 'This plan was changed since you opened it. Reload and try again.';

/**
 * A plan happens (Hyoje, 9 Nov):
 *   'now'    Start now — a record starting now, open (End now later); its planned end is
 *            kept on the plan, so In progress can show "planned until …"
 *   'onTime' Started on time — the same, starting at the planned start
 *   'done'   Done as planned — a record with the plan's own times (refused before its end, v4.91)
 *   'allDay' Start (all day) — v4.91, §15.28: an all-day record starting on now.date, no End
 *   'nowDone' Done now — starts and ends now, for things with no length (paying a bill;
 *            Hyoje, 10 Nov: a long press on Start now)
 */
export async function confirmPlan(userId: string, id: string, updatedAt: string, how: 'now' | 'onTime' | 'done' | 'nowDone' | 'allDay' = 'done', now?: { date: string; hour: string; timezone: string }, recordId?: string) {
  if (recordId != null && !mongoose.isValidObjectId(recordId)) return fail(400, 'recordId must be a 24-character hex ID.');
  const p = await loadPlan(userId, id);
  if (!p) return fail(404, 'This plan no longer exists.');
  // Sent again from the phone's outbox: already done with this very record → fine.
  if (recordId && p.plan?.state === 'done' && String(p.plan?.recordId) === recordId) return { ok: true as const, recordId, already: true };
  if (p.plan?.state !== 'open') return fail(409, p.plan?.state === 'done' ? 'This plan is already a record.' : 'This plan was deleted.');
  // From the outbox the plan's version may be older than the server's; the plan being still
  // open is the check that matters there (the phone's action is the user's latest word).
  if (iso(p.updatedAt) !== updatedAt && !recordId) return fail(409, CHANGED);
  const form = fromRecord(p);
  // A plan saved before planned ends existed (10 Nov) has its plan in End.
  if (!form.plannedEnd.date && !form.plannedEnd.hour && (form.end.date || form.end.hour)) form.plannedEnd = { ...form.end };
  // Start (all day): today's date (the phone's), no time; the plan's planned end stays.
  if (how === 'allDay') {
    if (!now?.date) return fail(400, 'Send now: { date, timezone }.');
    form.start = { date: now.date, hour: '', timezone: now.timezone || form.start.timezone };
    if (form.plannedEnd.hour || (form.plannedEnd.date && form.plannedEnd.date <= now.date)) form.plannedEnd = { date: '', hour: '', timezone: '' };
  }
  const atNow = how === 'now' || how === 'nowDone' || how === 'allDay';
  if (atNow && how !== 'allDay') {
    if (!now?.date || !now?.hour) return fail(400, 'Send now: { date, hour, timezone }.');
    form.start = { date: now.date, hour: now.hour, timezone: now.timezone || form.start.timezone };
  }
  // A planned end already behind the new start (an overdue plan started or done now) would
  // be refused as "Planned end is before start" (Hyoje, 22 Nov: it should simply work):
  // Done now drops it — the record ends now; Start now keeps the planned length from now.
  if (atNow && how !== 'allDay' && (form.plannedEnd.date || form.plannedEnd.hour)) {
    const at = (x: { date: string; hour: string }) => daysBetween('2000-01-01', x.date) * 1440 + minutesOfHour(x.hour);
    const planned = fromRecord(p);
    const pe = { date: form.plannedEnd.date || planned.start.date, hour: form.plannedEnd.hour };
    if (pe.date && at(pe) < at(form.start)) {
      if (how === 'nowDone' || !planned.start.date) form.plannedEnd = { date: '', hour: '', timezone: '' };
      else {
        const e = addMinutes(form.start.date, form.start.hour, Math.max(0, at(pe) - at(planned.start)));
        form.plannedEnd = { ...e, timezone: form.start.timezone };
      }
    }
  }
  // (v5.00) A timed plan with a date-only planned end: Done as planned would never close.
  if (how === 'done') { const why = doneAsPlannedProblem(form); if (why) return fail(409, why); }
  if (how === 'nowDone') form.end = { ...form.start };
  // Done as planned: it ended when planned. With no planned end it ends at its start — for an
  // all-day plan (Hyoje, 29 Nov: "Done" on Today) an all-day record on that day.
  else if (how === 'done') form.end = form.plannedEnd.date || form.plannedEnd.hour ? { ...form.plannedEnd } : { ...form.start };
  else form.end = { date: '', hour: '', timezone: '' };            // started: the planned end stays on the record
  if (!atNow && !begun(p)) return fail(409, 'This plan has not started yet: use Start now.');
  // The lists may have changed since it was planned (a rename, a merge): check again.
  const c = await checkEntry(userId, form, { base: p, selfId: String(p._id), now: atNow ? Number.MAX_SAFE_INTEGER : undefined, kind: 'record' });
  if (c.problems.length) return fail(422, 'Not saved: adjust it first.', c.problems);
  // (v4.91, §15.28) Done before its planned end: its End would be in the future (Hyoje, 18 Dec:
  // the winter break done on its first day). The End moves to the planned end, so: no End.
  // All-day plans only (v4.99, audit 18 Dec): for a timed plan the form's Done as planned keeps
  // what it did before v4.91 — a planned end still to come makes a record still going.
  if (how === 'done' && !form.start.hour && !c.doc.end?.year) return fail(409, `It ends on ${form.plannedEnd.date || form.end.date}: use Start (all day) until then.`);
  try {
    const made = await happen(userId, p, c.doc, 'confirmed', undefined, recordId);
    // §15.17: a one-tap start interrupts what was running; the phone's toast offers Share.
    const interrupted = await defaultOverlap(userId, String(made));
    return { ok: true as const, recordId: String(made), interrupted };
  } catch (e: any) {
    if (e?.conflict) return fail(409, CHANGED);
    throw e;
  }
}

/** Adjust: a start still to come keeps it a plan; otherwise it becomes a record. */
export async function adjustPlan(userId: string, id: string, form: RecordForm, updatedAt: string) {
  const p = await loadPlan(userId, id);
  if (!p) return fail(404, 'This plan no longer exists.');
  if (p.plan?.state !== 'open') return fail(409, p.plan?.state === 'done' ? 'This plan is already a record: edit the record instead.' : 'This plan was deleted.');
  if (iso(p.updatedAt) !== updatedAt) return fail(409, CHANGED);
  // (v4.50) An all-day plan stays a plan whatever its date: only Done / Done now / Start now
  // make it a record. A time added to it follows the usual rule.
  const c = await checkEntry(userId, form, { base: p, selfId: String(p._id), ...(allDayForm(form) ? { kind: 'plan' as const } : {}) });
  if (c.problems.length) return fail(422, 'Not saved.', c.problems);
  if (c.kind === 'plan') {
    const now = new Date();
    const { _id: _i, createdAt: _c, ...fields } = c.doc;
    const res = await LogPlan.replaceOne(
      { _id: p._id, userId, updatedAt: p.updatedAt },
      { ...fields, _id: p._id, createdAt: p.createdAt, updatedAt: now, plan: { ...p.plan, edited: true, ...notifyFields((form as any).notify, c.doc, p.plan, now.getTime()) } },
      { timestamps: false } as any,
    );
    if (!res.matchedCount) return fail(409, CHANGED);
    return { ok: true as const, kind: 'plan' as const, id: String(p._id), updatedAt: now.toISOString() };
  }
  try {
    const recordId = await happen(userId, p, c.doc, 'confirmed');
    return { ok: true as const, kind: 'record' as const, id: String(recordId) };
  } catch (e: any) {
    if (e?.conflict) return fail(409, CHANGED);
    throw e;
  }
}

/** A plan edit saved on the phone with no signal, sent later (11 Dec, Design §15.20): merged
 *  into the plan as it is now. If the plan became a record meanwhile (Start now sent first from
 *  the outbox), the edit goes to that record, merged the same way. */
export async function adjustQueuedPlan(userId: string, id: string, base: RecordForm, edited: RecordForm) {
  const p = await loadPlan(userId, id);
  if (!p) return fail(404, 'This plan no longer exists.');
  if (p.plan?.state === 'done' && p.plan?.recordId) {
    const { saveQueuedEdit } = await import('@/lib/records/edit');
    return saveQueuedEdit(userId, String(p.plan.recordId), base, edited);
  }
  if (p.plan?.state !== 'open') return fail(409, 'This plan was deleted.');
  if (nothingChanged(base as any, edited as any)) return { ok: true as const, kind: 'plan' as const, id: String(p._id), updatedAt: iso(p.updatedAt) };
  return adjustPlan(userId, id, mergeEdit(planForm(p) as any, base as any, edited as any) as RecordForm, iso(p.updatedAt));
}

export async function deletePlan(userId: string, id: string, updatedAt: string) {
  const p = await loadPlan(userId, id);
  if (!p) return fail(404, 'This plan no longer exists.');
  if (p.plan?.state !== 'open') return fail(409, p.plan?.state === 'done' ? 'This plan is already a record: delete the record instead.' : 'This plan was deleted already.');
  if (iso(p.updatedAt) !== updatedAt) return fail(409, CHANGED);
  const now = new Date();
  const res = await LogPlan.updateOne({ _id: p._id, userId, updatedAt: p.updatedAt }, { $set: { 'plan.state': 'deleted', 'plan.deletedAt': now, 'plan.alertAt': null, updatedAt: now } }, { timestamps: false } as any);
  if (!res.matchedCount) return fail(409, CHANGED);
  return { ok: true as const, updatedAt: now.toISOString() };
}

/** Undo of Delete. */
export async function restorePlan(userId: string, id: string) {
  const p = await loadPlan(userId, id);
  if (!p) return fail(404, 'This plan no longer exists.');
  if (p.plan?.state !== 'deleted') return fail(409, 'This plan is not deleted.');
  const now = new Date();
  const alertAt = notifyFields(undefined, p, p.plan, now.getTime()).alertAt;
  await LogPlan.updateOne({ _id: p._id, userId }, { $set: { 'plan.state': 'open', 'plan.deletedAt': null, 'plan.alertAt': alertAt, updatedAt: now } }, { timestamps: false } as any);
  return { ok: true as const, updatedAt: now.toISOString() };
}

/** For repeats.ts: a "count as done" occurrence whose end has passed. */
export async function settleOne(userId: string, plan: any, now = Date.now()): Promise<boolean> {
  const form = fromRecord(plan);
  if (form.plannedEnd.date || form.plannedEnd.hour) form.end = { ...form.plannedEnd };   // it ended as planned
  const c = await checkEntry(userId, form, { base: plan, selfId: String(plan._id), now, kind: 'record' });
  if (c.problems.length) return false;         // left in To confirm, where Hyoje sees why
  try { await happen(userId, plan, c.doc, 'auto'); return true; } catch (e: any) { if (e?.conflict) return false; throw e; }
}

// ── Records made here ────────────────────────────────────────────────────────

/** End now (Open on the home screen): sets the end of a record with none. */
export async function endRecord(userId: string, id: string, end: { date: string; hour: string; timezone: string }, updatedAt: string) {
  if (!mongoose.isValidObjectId(id)) return fail(404, 'Unknown record.');
  const base = await Log.findOne({ _id: id, userId }).lean() as any;
  if (!base) return fail(404, 'This record no longer exists.');
  // Offline (#71 step 3): sent from the outbox (updatedAt '' = made on the phone, unknown):
  // ended already at this very time → fine; the version check is skipped.
  const fromPhone = updatedAt === '' || updatedAt === 'phone';
  const sameEnd = base.end?.year && String(base.end?.hour ?? '') === String(end?.hour ?? '') &&
    `${base.end.year}-${String(base.end.month).padStart(2, '0')}-${String(base.end.day).padStart(2, '0')}` === end?.date;
  if (fromPhone && sameEnd) return { ok: true as const, updatedAt: iso(base.updatedAt), already: true };
  if (!fromPhone && iso(base.updatedAt) !== updatedAt) return fail(409, 'This record was changed since. Reload and try again.');
  if (!isOpen(base) && base.end?.year) return fail(409, 'This record has an end already.');
  const form = fromRecord(base);
  form.end = { date: end?.date ?? '', hour: end?.hour ?? '', timezone: end?.timezone ?? '' };
  const c = await checkEntry(userId, form, { base, selfId: String(base._id), now: Number.MAX_SAFE_INTEGER });
  if (c.problems.length) return fail(422, 'Can’t end it yet: open the record and fill this in.', c.problems);
  const now = new Date();
  // Keep origin (Hyoje, 10 Nov: an ended app record asked for sheet steps on its next edit).
  const { _id: _i, createdAt: _c, ...fields } = c.doc;
  const res = await Log.replaceOne({ _id: base._id, userId, updatedAt: base.updatedAt }, { ...fields, _id: base._id, ...(base.origin ? { origin: base.origin } : {}), createdAt: base.createdAt, updatedAt: now }, { timestamps: false } as any);
  if (!res.matchedCount) return fail(409, 'This record was changed since. Reload and try again.');
  return { ok: true as const, updatedAt: now.toISOString(), ...(c.doc.needsDetails ? { needsDetails: true, missing: c.warnings.filter(w => w.endsWith(TO_FINISH)) } : {}) };
}

const UNDO_MINUTES = 15;

/** Undo on the toast after saving: a record or plan made here in the last few minutes. */
export async function discardNew(userId: string, id: string) {
  if (!mongoose.isValidObjectId(id)) return fail(404, 'Unknown entry.');
  const since = new Date(Date.now() - UNDO_MINUTES * 60_000);
  const plan = await LogPlan.findOne({ _id: id, userId }).lean() as any;
  if (plan) {
    if (plan.plan?.state !== 'open' || plan.plan?.repeatId || new Date(plan.createdAt) < since) return fail(409, 'Too late to undo here: delete the plan instead.');
    await LogPlan.deleteOne({ _id: plan._id, userId });
    return { ok: true as const, kind: 'plan' as const };
  }
  const rec = await Log.findOne({ _id: id, userId }).lean() as any;
  if (!rec) return fail(404, 'Already gone.');
  if (new Date(rec.createdAt) < since || iso(rec.updatedAt) !== iso(rec.createdAt)) return fail(409, 'Too late to undo here: open the record and delete it.');
  await LogTrash.create([{ userId, record: rec, deletedAt: new Date(), changeId: null }]);
  await Log.deleteOne({ _id: rec._id, userId });
  return { ok: true as const, kind: 'record' as const };
}
