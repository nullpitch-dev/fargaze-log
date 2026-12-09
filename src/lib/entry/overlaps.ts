// Overlap questions and choices on the server (Hyoje, 5 Dec; Design §15.17). Server only.
//
// checkOverlaps   what the form asks for a record's span:
//                 (a) its own start — the top layer running then;
//                 (b) every record that started while it ran — that record's top layer, choice.
// setOverlaps     saves choices on other records (the form's (b), the "Share instead" toast).
// defaultOverlap  a one-tap start (Start now, Started / Done as planned): 'interrupt' when
//                 something was running at its start — the toast offers "Share instead".
// standingOf      Today's In progress: paused / shared with, and "End when paused".
//
// Which records stand in layers: the ones Time Use counts — not the left-out ones (타인, 기록 /
// 기념, (기간), Hidden activities, quiet drink rows), not background work (평일 업무 / 휴일
// 근무). A record still going (no end) runs on until now (or, for a span in the past, is taken
// as running through it).

import Log from '../../models/Log';
import CalendarSettings from '../../models/CalendarSettings';
import { loadNames } from '@/lib/names/names-db';
import type { Names } from '@/lib/names/names';
import { isExcluded } from '@/lib/insights/time-use';
import { instantOf } from './time';
import { Layers, isOverlap, layerEvents, layersAt, startsOf, type Overlap, type Span } from './layers';

const DAY = 86_400_000;
const FAR = 8.64e15;   // "still going": runs past anything asked about

/** A record as the layers see it, with what the form shows. */
interface Rec extends Span { id: string; name: string; title: string; date: string; hour: string; timezone: string }

const pad = (x: unknown) => String(x ?? '').padStart(2, '0');
const dateOf = (p: any) => (p?.year ? `${p.year}-${pad(p.month)}-${pad(p.day)}` : '');

/** Who stands in layers: the records Time Use counts, minus background work. */
async function lens(userId: string): Promise<{ names: Names; counts: (doc: any) => boolean; background: (doc: any) => boolean }> {
  const [names, settings] = await Promise.all([
    loadNames(userId),
    CalendarSettings.findOne({ userId }, { hiddenNames: 1 }).lean() as any,
  ]);
  const hidden = new Set<string>(settings?.hiddenNames ?? names.hiddenByDefault);
  return {
    names,
    counts: (doc: any) => !isExcluded(doc, names, hidden),
    background: (doc: any) => names.backgroundWork.includes(String(doc?.activity?.name ?? '').trim()),
  };
}

/** The record as a span; null when it has no start. An open record runs to `openUntil`. */
function toRec(doc: any, openUntil: number, background: boolean): Rec | null {
  const s = instantOf(doc?.start);
  if (s == null) return null;
  const ended = !!(doc?.end?.datetime || doc?.end?.year);
  const e = ended ? instantOf(doc.end) : null;
  if (ended && (e == null || e <= s)) return null;   // zero length: in no layer (Time Use: adds nothing)
  return {
    id: String(doc._id ?? ''), name: String(doc?.activity?.name ?? ''), title: String(doc?.activity?.title ?? ''),
    date: dateOf(doc?.start), hour: String(doc?.start?.hour ?? ''), timezone: String(doc?.start?.timezone ?? ''),
    s, e: e != null ? e : Math.max(openUntil, s + 1),
    overlap: isOverlap(doc?.overlap) ? doc.overlap : null,
    background,
  };
}

const FIELDS = {
  'activity.category': 1, 'activity.name': 1, 'activity.title': 1, 'activity.relationship': 1, 'activity.crossActivity': 1,
  'location.activity': 1, start: 1, end: 1, overlap: 1, createdAt: 1,
};

/** The records that may stand in layers around [from, to] (two days back for chains), in the
 *  order they were saved (ties at the same start). */
async function around(userId: string, from: number, to: number, openUntil: number, l: Awaited<ReturnType<typeof lens>>, skipId?: string) {
  // (9 Dec, speed) Two parts, each served by { userId, end.datetime }: records ending after
  // `from − 2 days`, and records with no end. As one query with "started before `to`" outside
  // the $or, the start index matched every record ever and each one's end was then checked.
  const before = { $lt: new Date(to + DAY) };
  const docs = await Log.find({
    $or: [
      { userId, 'end.datetime': { $gt: new Date(from - 2 * DAY) }, 'start.datetime': before },
      { userId, 'end.datetime': null, 'start.datetime': before },
    ],
  }, FIELDS).sort({ 'start.datetime': 1, _id: 1 }).lean() as any[];
  return docs
    .filter(d => String(d._id) !== skipId && l.counts(d))
    .map(d => toRec(d, openUntil, l.background(d)))
    .filter((r): r is Rec => r !== null);
}

const show = (recs: Rec[], ids: number[]) => ids.map(i => ({ id: recs[i].id, name: recs[i].name, title: recs[i].title }));

export interface OverlapCheck {
  /** false: this record doesn't stand in layers (left out of Time Use, background work, no time) */
  applies: boolean;
  /** (a) the top layer running at its start; empty = nothing ran */
  atStart: { top: { id: string; name: string; title: string }[]; inferred: Overlap | null };
  /** (b) records that started while it ran */
  during: { id: string; name: string; title: string; date: string; hour: string; timezone: string;
    top: { id: string; name: string; title: string }[]; stored: Overlap | null; inferred: Overlap }[];
}

/** The form's questions for `doc` (built from the form; `selfId` when editing). */
export async function checkOverlaps(userId: string, doc: any, selfId?: string, now = Date.now()): Promise<OverlapCheck> {
  const none: OverlapCheck = { applies: false, atStart: { top: [], inferred: null }, during: [] };
  const l = await lens(userId);
  if (!l.counts(doc) || l.background(doc)) return none;
  const me = toRec({ ...doc, _id: selfId ?? 'self' }, now, false);
  if (!me) return none;
  // Others still going run on past anything asked; this record, if still going, runs to now.
  const others = await around(userId, me.s, me.e, FAR, l, selfId);
  // In saved order; a new record goes last (after any record starting at the same moment).
  const recs = [...others];
  const mine = selfId ? others.findIndex(r => r.s > me.s) : -1;
  const at = mine < 0 ? recs.length : mine;
  recs.splice(at, 0, me);

  // (a): the stack just before its start, then what it would infer with no choice of its own.
  const asked = { ...me, overlap: null };
  const recsA = recs.map((r, i) => (i === at ? asked : r));
  const starts = startsOf(recsA);
  const a = starts[at];

  // (b): records starting while it runs — replay with its real choice, note each start.
  const during: OverlapCheck['during'] = [];
  const L = new Layers(recs);
  const inStack = () => L.layerOf(at) >= 0;
  for (const ev of layerEvents(recs)) {
    if (ev.d === -1) { L.end(ev.i); continue; }
    const running = ev.i !== at && inStack();
    const r = recs[ev.i];
    if (running && !r.background) {
      const inferred = new Layers(recs.map((x, i) => (i === ev.i ? { ...x, overlap: null } : x)));
      // The inferred choice needs the stack as it is now: copy it.
      inferred.stack = L.stack.map(x => [...x]);
      const guess = inferred.choiceOf(ev.i);
      const top = L.top();
      during.push({ id: r.id, name: r.name, title: r.title, date: r.date, hour: r.hour, timezone: r.timezone,
        top: show(recs, top), stored: isOverlap(r.overlap) ? r.overlap : null, inferred: guess });
    }
    L.start(ev.i);
  }
  return { applies: true, atStart: { top: show(recsA, a.top), inferred: a.choice }, during };
}

/** Every record's start against the layers, over a whole list (the export, the script): id →
 *  the choice in effect ('interrupt' | 'share' | 'background'), whether it was stored, and the names of the top
 *  layer it met. Records that met nothing, or stand in no layer, are not in the map. */
export function overlapStarts(docs: any[], names: Names, hidden: Set<string>):
  Map<string, { choice: Overlap; stored: boolean; with: string[] }> {
  const counts = (d: any) => !isExcluded(d, names, hidden);
  const background = (d: any) => names.backgroundWork.includes(String(d?.activity?.name ?? '').trim());
  const recs = docs.filter(counts).map(d => toRec(d, FAR, background(d))).filter((r): r is Rec => r !== null)
    .sort((a, b) => a.s - b.s);   // stable: the caller's order breaks ties
  const out = new Map<string, { choice: Overlap; stored: boolean; with: string[] }>();
  startsOf(recs).forEach((x, i) => {
    if (x.choice && x.top.length) out.set(recs[i].id, { choice: x.choice, stored: isOverlap(recs[i].overlap), with: x.top.map(j => recs[j].name) });
  });
  return out;
}

/** (5 Dec) The detail pane's Split row: this record's time in Time Use's Split (switches on)
 *  against its length, and how it met the layers at its start. Its whole span is counted (no
 *  period cut). null: no such record, or not ended. */
export async function splitOf(userId: string, id: string): Promise<null | {
  counted: boolean; seconds: number; split: number;
  overlap: { choice: Overlap; stored: boolean; with: string[] } | null;
  /** (5 Dec) records that interrupted it while it took the time, in order: name, start hour */
  interruptedBy: { name: string; hour: string }[];
  /** (5 Dec) records that joined its layer by sharing while it took the time */
  sharedBy: { name: string; hour: string }[];
}> {
  // (6 Dec) the record and the settings side by side: one round trip less for the pane.
  const [doc, l] = await Promise.all([Log.findOne({ _id: id, userId }, FIELDS).lean() as any, lens(userId)]);
  if (!doc?.start?.datetime || !doc?.end?.datetime) return null;
  const sWall = new Date(doc.start.datetime).getTime(), eWall = new Date(doc.end.datetime).getTime();
  const seconds = Math.max(0, (instantOf(doc.end)! - instantOf(doc.start)!) / 1000);
  if (!l.counts(doc)) return { counted: false, seconds, split: 0, overlap: null, interruptedBy: [], sharedBy: [] };
  const docs = await Log.find({
    userId,
    'start.datetime': { $lt: new Date(eWall + 2 * DAY) },
    'end.datetime': { $gt: new Date(sWall - 2 * DAY) },
  }, FIELDS).sort({ 'start.datetime': 1, _id: 1 }).lean() as any[];
  const { computeTimeUse, toRecord } = await import('@/lib/insights/time-use');
  const recs = docs.filter(d => l.counts(d)).map(d => toRecord(d, l.names)).filter((r): r is NonNullable<typeof r> => r !== null);
  let ms = 0;
  computeTimeUse(recs, sWall - DAY, eWall + DAY, true, true, (i, x) => { if (recs[i].ref?.id === id) ms += x; });
  const counted = docs.filter(d => l.counts(d));
  const starts = overlapStarts(counted, l.names, new Set());   // already filtered: no more to hide
  // Who took time from it: a record whose start chose 'interrupt' or 'share' while this one was in
  // the top layer (a share into a layer above it, while it was paused, took nothing from it).
  const spans = counted.map(d => toRec(d, FAR, l.background(d))).filter((r): r is Rec => r !== null).sort((a, b) => a.s - b.s);
  const me = spans.findIndex(r => r.id === id);
  const interruptedBy: { name: string; hour: string }[] = [], sharedBy: { name: string; hour: string }[] = [];
  if (me >= 0) {
    const L = new Layers(spans);
    for (const ev of layerEvents(spans)) {
      if (ev.d === -1) { L.end(ev.i); continue; }
      const met = L.start(ev.i);
      if (ev.i === me || !met.top.includes(me)) continue;
      if (met.choice === 'interrupt') interruptedBy.push({ name: spans[ev.i].name, hour: spans[ev.i].hour });
      else if (met.choice === 'share') sharedBy.push({ name: spans[ev.i].name, hour: spans[ev.i].hour });
    }
  }
  return { counted: true, seconds, split: ms / 1000, overlap: starts.get(id) ?? null, interruptedBy, sharedBy };
}

/** Saves choices on records ('' or null = back to inferred). Returns how many changed. */
export async function setOverlaps(userId: string, set: { id: string; overlap: unknown }[]): Promise<number> {
  let changed = 0;
  for (const x of set) {
    if (!x?.id) continue;
    const v = isOverlap(x.overlap) ? x.overlap : null;
    const r = await Log.updateOne({ _id: x.id, userId, overlap: { $ne: v } }, { $set: { overlap: v } });
    changed += r.modifiedCount;
  }
  return changed;
}

/** One-tap start: 'interrupt' when something ran at its start and it has no choice yet.
 *  Returns the top layer it interrupted (for the toast), or []. */
export async function defaultOverlap(userId: string, recordId: string, now = Date.now()): Promise<{ id: string; name: string; title: string }[]> {
  const doc = await Log.findOne({ _id: recordId, userId }, FIELDS).lean() as any;
  if (!doc || isOverlap(doc.overlap)) return [];
  const check = await checkOverlaps(userId, doc, recordId, now);
  if (!check.applies || !check.atStart.top.length) return [];
  await Log.updateOne({ _id: recordId, userId }, { $set: { overlap: 'interrupt' } });
  return check.atStart.top;
}

export type Standing =
  /** a layer above it: `by` paused it at its start — `at` is that start ("End when paused") */
  | { state: 'paused'; by: string; at: { date: string; hour: string; timezone: string } }
  | { state: 'shared'; with: string[] }
  /** (5 Dec) running in the background: takes no time while `behind` runs */
  | { state: 'background'; behind: string[] };

/** Today's In progress: how each open record stands now (none = takes the time alone). */
export async function standingOf(userId: string, ids: string[], now = Date.now()): Promise<Record<string, Standing>> {
  if (!ids.length) return {};
  const l = await lens(userId);
  const recs = await around(userId, now - DAY, now, FAR, l);
  const L = layersAt(recs, now);
  const out: Record<string, any> = {};
  recs.forEach((r, i) => {
    if (!ids.includes(r.id)) return;
    if (L.bg.has(i)) { out[r.id] = { state: 'background', behind: L.top().map(j => recs[j].name) }; return; }
    const k = L.layerOf(i);
    if (k < 0) return;
    if (k < L.stack.length - 1) {
      const by = recs[L.pausedBy.get(i) ?? L.stack[k + 1][0]];
      out[r.id] = { state: 'paused', by: by.name, at: { date: by.date, hour: by.hour, timezone: by.timezone } };
    }
    else if (L.stack[k].length > 1) out[r.id] = { state: 'shared', with: L.stack[k].filter(j => j !== i).map(j => recs[j].name) };
  });
  return out;
}

