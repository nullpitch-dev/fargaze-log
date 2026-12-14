// src/lib/insights/time-use.ts
//
// Time use (Hyoje, 27–28 Nov 2026; Design §15.12) — how the period's hours were
// spent: how many were recorded, and what the recorded hours went on.
//
// Rules (agreed 28 Nov):
//   • Left out: every activity whose name ends in "(기간)"; 음료 done 혼자 at
//     집 / 회사 / 사이트 / 2단지 (the Calendar's quiet-row rule, always applied,
//     whatever the Calendar switch says); records whose Relationship is 타인
//     (someone else's doing, not Hyoje's — 28 Nov); records with no end;
//     zero-length ones.
//   • Also left out (29 Nov): every record in the categories 기록 and 기념 — notes and
//     anniversaries, not time spent (Hyoje keeps doings out of 기록 from now on, e.g.
//     일식 관찰 under 야외에서 놀기, the old 기록 renamed 일식 발생).
//   • Also left out (28 Nov): the Hidden activities set in /admin → Calendar
//     settings (exact activity names; the Calendar's own default when unset).
//   • Switches (28 Nov): with 수면 off, the time any 수면 record covers is
//     taken out of the period as well — the figures are then of waking hours.
//     With 일상 업무 off, the time when only 평일 업무 / 휴일 근무 run is taken
//     out the same way (what you did during work still counts).
//   • Recorded = time covered by at least one record (overlaps not counted twice).
//   • Overlaps as LAYERS (Hyoje, 5 Dec; Design §15.17; src/lib/entry/layers.ts): a record that
//     starts while others run either interrupts them (a new layer on top; they pause) or
//     shares with them (it joins the top layer). At each moment the top layer's records take
//     the time, split evenly: 저녁 준비 18:00–19:00 shared by 공부 봐주기 18:30–19:15 → 45 min
//     and 30 min; 대변 interrupting 개발 → 대변 keeps all its minutes, 개발 pauses. The choice
//     is stored on the later record (log.overlap); with none (older records) it is read by the
//     29 Nov rule: wholly inside a running record → interrupt, otherwise share. The layers
//     follow the records' whole real times, not the pieces in the period. (Replaces the 29 Nov
//     "innermost wins" rule and the short-lived Parallel activities setting of 5 Dec.)
//   • Split | Sum (Hyoje, 5 Dec). Split (above) shares each moment, so it adds up to the clock.
//     Sum gives every record its whole length in the period, overlaps counted in each (이동
//     10–12 with 독서 10:30–11:30 → 이동 2h, 독서 1h): it can add up to more than the clock.
//     The exclusions and the meal split are the same; background work counts as itself (평일
//     업무 / 휴일 근무, not 일상 업무), and the switches leave out the 수면 records / the work
//     records themselves.
//   • 평일 업무 and 휴일 근무 are BACKGROUND: whenever anything else runs, the
//     others take that time in full (sharing evenly among themselves) and the
//     work record gets none. What is left of the work record is "일상 업무".
//   • 식사 / 음료 / 음주 / 간식 (29 Nov) are split by EVERY cross activity, no exceptions
//     ("식사 · 업무", "식사 · 평시", "식사 · 여행" … — Hyoje, 28 Nov).
//   • Times: each record is cut to the period by its own wall clock, then the
//     pieces are laid on real time (datetime − offset) so records logged in
//     different zones only overlap when they really did. The current period
//     stops at the viewer's "now" (sent by the page as local wall clock).

import { Layers, holdsSpan, isOverlap, layerEvents, type Overlap, type Span } from '@/lib/entry/layers';
import Log from '@/models/Log';
import CalendarSettings from '@/models/CalendarSettings';
import { placeOf } from '@/lib/calendar/quietRows';
import { buildBucketStarts, bucketLabel, type TrendGrain } from '@/lib/insights/trend-window';

import type { Names } from '@/lib/names/names';
import { loadNames } from '@/lib/names/names-db';
// The names it looks for are the user's (names.ts, 2 Dec): background work (평일 업무, 휴일 근무)
// and its routine-work line (일상 업무), the meal words split by cross activity (식사, 음료,
// 음주, 간식 — 간식 since 29 Nov), the categories that aren't time (기록, 기념, 29 Nov), sleep,
// the period suffix, someone else's doing (타인) and a drink alone at a quiet place.

export type TimeUseMode = 'split' | 'sum';
export interface TimeUseItem { name: string; seconds: number }
export interface TimeUseCategory { category: string; seconds: number; items: TimeUseItem[] }
export interface TimeUseSummary {
  from: string;            // YYYY-MM-DD
  to: string;              // last day counted (today when the period runs to now)
  totalSeconds: number;    // the period's length up to now
  recordedSeconds: number; // covered by at least one record
  sleepSeconds: number;    // 수면 time taken out (0 when 수면 is in)
  workSeconds: number;     // 일상 업무 time taken out (0 when it is in)
  days: number;            // totalSeconds / 86 400 (for "per day")
  records: number;         // records that added time
  /** (5 Dec) 'split' | 'sum' — which way `categories` were counted */
  mode: TimeUseMode;
  /** (5 Dec) the categories' total: = recordedSeconds in Split, more when records overlap in Sum */
  sumSeconds: number;
  categories: TimeUseCategory[];
  /** (29 Nov) seconds per category and per Activity-view line AS IF 수면 and 일상 업무 were both
   *  on — only to rank the colours, so they stay put when a switch is turned off (Hyoje). */
  colourSeconds: { categories: Record<string, number>; activities: Record<string, number> };
}

/** One record, already filtered, as the calculation needs it. */
export interface TimeUseRecord {
  category: string;
  name: string;
  /** (2 Dec) the line it gives time to: its name, or the routine-work name when background */
  line: string;
  background: boolean;
  sleep: boolean;
  /** (5 Dec, §15.17) the stored overlap choice; null = inferred */
  overlap?: Overlap | null;
  /** naive wall clock, ms (datetime as stored) */
  startWall: number;
  endWall: number;
  /** hours east of UTC at start / end */
  startOffset: number;
  endOffset: number;
  /** For the records pop-up (29 Nov): the record itself. */
  ref?: { id: string; title: string; place: string; start: { date: string; hour: string }; end: { date: string; hour: string } };
}

/** Real start / end (ms): wall clock − offset. */
const realSpan = (r: TimeUseRecord) => ({ s: r.startWall - r.startOffset * 3_600_000, e: r.endWall - r.endOffset * 3_600_000 });

/** `outer` holds `inner` wholly, and they are not the same span (the 29 Nov rule, now the
 *  inferred overlap choice — layers.ts). */
export function holds(outer: TimeUseRecord, inner: TimeUseRecord): boolean {
  return holdsSpan(realSpan(outer), realSpan(inner));
}
/** The record as a layer span (real time). */
const spanOf = (r: TimeUseRecord): Span => ({ ...realSpan(r), overlap: r.overlap ?? null, background: r.background });

// ── Labels and exclusions ───────────────────────────────────────────────────

export function isExcluded(doc: any, names: Names, hiddenNames: Set<string> = new Set()): boolean {
  const name = String(doc.activity?.name ?? '').trim();
  const relationship = String(doc.activity?.relationship ?? '').trim();
  if (hiddenNames.has(name)) return true;
  if (names.notTimeCategories.includes(String(doc.activity?.category ?? '').trim())) return true;
  if (names.periodSuffix && name.endsWith(names.periodSuffix)) return true;
  if (relationship === names.relationship.others) return true;
  if (name === names.quietDrink
    && relationship === names.relationship.alone
    && names.quietPlaces.includes(placeOf(doc.location?.activity))) return true;
  return false;
}

export function categoryLabel(doc: any, names: Names): string {
  const category = String(doc.activity?.category ?? '').trim() || names.other;
  const name = String(doc.activity?.name ?? '').trim();
  if (!names.mealWords.includes(category) && !names.mealWords.includes(name)) return category;
  const cross = String(doc.activity?.crossActivity ?? '').trim() || names.defaultCross;
  return `${category} · ${cross}`;
}

export function toRecord(doc: any, names: Names): TimeUseRecord | null {
  const s = doc.start?.datetime, e = doc.end?.datetime;
  if (!s || !e) return null;
  const startWall = new Date(s).getTime(), endWall = new Date(e).getTime();
  if (!Number.isFinite(startWall) || !Number.isFinite(endWall) || endWall <= startWall) return null;
  const name = String(doc.activity?.name ?? '').trim() || names.other;
  const pad = (x: unknown) => String(x ?? '').padStart(2, '0');
  const point = (p: any) => ({ date: p?.year ? `${p.year}-${pad(p.month)}-${pad(p.day)}` : '', hour: String(p?.hour ?? '') });
  return {
    ref: doc._id ? { id: String(doc._id), title: String(doc.activity?.title ?? '').trim(), place: String(doc.location?.activity ?? '').trim(), start: point(doc.start), end: point(doc.end) } : undefined,
    category: categoryLabel(doc, names),
    name,
    line: names.backgroundWork.includes(name) ? names.routineWork : name,
    background: names.backgroundWork.includes(name),
    overlap: isOverlap(doc.overlap) ? doc.overlap : null,
    // as before 2 Dec: the sleep NAME, as an activity or as a category
    sleep: name === names.sleep.name || String(doc.activity?.category ?? '').trim() === names.sleep.name,
    startWall, endWall,
    startOffset: Number(doc.start?.timezoneOffset) || 0,
    endOffset: Number(doc.end?.timezoneOffset ?? doc.start?.timezoneOffset) || 0,
  };
}

// ── The calculation (pure) ──────────────────────────────────────────────────

const H = 3_600_000;

/**
 * `fromWall` / `toWall`: the period as naive wall clock (ms), `toWall`
 * exclusive and already cut at now.
 */
export function computeTimeUse(
  records: TimeUseRecord[], fromWall: number, toWall: number, withSleep = true, withWork = true,
  /** Told each share as it is given (the records pop-up, 29 Nov) — the Split share. */
  onGive?: (record: number, ms: number) => void,
  /** (5 Dec) Sum instead of Split; `onGiveSum` is told each record's Sum time. */
  opts: { mode?: TimeUseMode; onGiveSum?: (record: number, ms: number) => void } = {},
): Omit<TimeUseSummary, 'from' | 'to'> {
  const mode: TimeUseMode = opts.mode === 'sum' ? 'sum' : 'split';
  const periodSeconds = Math.max(0, (toWall - fromWall) / 1000);
  let slept = 0, worked = 0;

  // Cut each record to the period by its own wall clock, then place it on
  // real time. The offset used at each cut edge is the one of the nearer end.
  interface Piece { r: number; s: number; e: number }
  const pieces: Piece[] = [];
  records.forEach((rec, r) => {
    const sw = Math.max(rec.startWall, fromWall), ew = Math.min(rec.endWall, toWall);
    if (ew <= sw) return;
    const s = sw - (sw === rec.startWall ? rec.startOffset : rec.endOffset) * H;
    const e = ew - (ew === rec.endWall ? rec.endOffset : rec.startOffset) * H;
    if (e > s) pieces.push({ r, s, e });
  });

  // Sweep: at every boundary the set of running records changes. Two kinds of event: a
  // piece starting / ending (what is counted in this period) and a record starting / ending
  // on its whole real span (the layers, §15.17 — a record that began before the period still
  // stands in its layer).
  const spans = records.map(spanOf);
  const layers = new Layers(spans);
  const events: { t: number; r: number; d: 1 | -1; layer?: true }[] = [];
  for (const p of pieces) { events.push({ t: p.s, r: p.r, d: 1 }, { t: p.e, r: p.r, d: -1 }); }
  for (const ev of layerEvents(spans)) events.push({ t: ev.t, r: ev.i, d: ev.d, layer: true });
  events.sort((a, b) => a.t - b.t || a.d - b.d || a.r - b.r);

  const share = new Map<string, Map<string, number>>();   // category → name → ms (Split)
  const sumShare = new Map<string, Map<string, number>>(); // the same for Sum (5 Dec)
  const giveTo = (to: Map<string, Map<string, number>>, cat: string, name: string, ms: number) => {
    let m = to.get(cat); if (!m) { m = new Map(); to.set(cat, m); }
    m.set(name, (m.get(name) ?? 0) + ms);
  };
  const give = (cat: string, name: string, ms: number) => giveTo(share, cat, name, ms);
  const sumUsed = new Set<number>();
  // Sum (5 Dec): every running record gets the whole slice — but not the 수면 records with 수면
  // off, nor the work records with 일상 업무 off; background work under its own name.
  const giveSum = (active: number[], len: number) => {
    for (const i of active) {
      const rec = records[i];
      if (!withSleep && rec.sleep) continue;
      if (!withWork && rec.background) continue;
      giveTo(sumShare, rec.category, rec.background ? rec.name : rec.line, len);
      opts.onGiveSum?.(i, len);
      sumUsed.add(i);
    }
  };
  // The same shares as if both switches were on (29 Nov): ranks the colours only.
  const colourCat: Record<string, number> = {}, colourAct: Record<string, number> = {};
  const running = new Map<number, number>();   // record → how many of its pieces run (1)
  let covered = 0;
  const used = new Set<number>();
  let prev = events.length ? events[0].t : 0;

  const step = (ev: { r: number; d: 1 | -1; layer?: true }) => {
    if (ev.layer) { if (ev.d === 1) layers.start(ev.r); else layers.end(ev.r); return; }
    const n = (running.get(ev.r) ?? 0) + ev.d;
    if (n > 0) running.set(ev.r, n); else running.delete(ev.r);
  };
  for (const ev of events) {
    const len = ev.t - prev;
    if (len > 0 && running.size) {
      const active = [...running.keys()];
      // Who takes the time (§15.17): the top layer's records that are counted now; with no
      // layer, background work (→ 일상 업무); else whatever runs.
      const front = active.filter(i => !records[i].background);
      const top = layers.takers(new Set(front));
      const takers = top.length ? top : front.length ? front : active;
      {
        giveSum(active, len);
        const takers0 = takers;
        for (const i of takers0) {
          const l = lineOf(records[i]), each = len / takers0.length / 1000;
          colourCat[l.category] = (colourCat[l.category] ?? 0) + each;
          colourAct[l.flat] = (colourAct[l.flat] ?? 0) + each;
        }
      }
      // 수면 off: the time is taken out of the period, whatever else ran then.
      if (!withSleep && active.some(i => records[i].sleep)) {
        slept += len;
        prev = ev.t;
        step(ev);
        continue;
      }
      // 일상 업무 off: only work running → taken out of the period.
      if (!withWork && !front.length) {
        worked += len;
        prev = ev.t;
        step(ev);
        continue;
      }
      covered += len;
      const each = len / takers.length;
      for (const i of takers) {
        const rec = records[i];
        give(rec.category, rec.line, each);
        onGive?.(i, each);
        used.add(i);
      }
    }
    prev = ev.t;
    step(ev);
  }

  const categories: TimeUseCategory[] = [...(mode === 'sum' ? sumShare : share).entries()].map(([category, m]) => {
    const items = [...m.entries()].map(([name, ms]) => ({ name, seconds: ms / 1000 }))
      .filter(i => i.seconds > 0).sort((a, b) => b.seconds - a.seconds);
    return { category, seconds: items.reduce((t, i) => t + i.seconds, 0), items };
  }).filter(c => c.seconds > 0).sort((a, b) => b.seconds - a.seconds);

  return {
    totalSeconds: Math.max(0, periodSeconds - (slept + worked) / 1000),
    recordedSeconds: covered / 1000,
    sleepSeconds: slept / 1000,
    workSeconds: worked / 1000,
    // Per day stays per CALENDAR day, so a day's figures add up to the day's
    // hours without sleep. A day still running counts as one whole day (14 Dec fix):
    // dividing by the part that had passed (0.36 of a day at 08:38) stretched this
    // morning's 5h 34m of sleep to "15h 28m per day". Today's point is what was
    // recorded so far. Periods start at midnight, so this is the number of days touched.
    days: Math.ceil(periodSeconds / 86_400 - 1e-9),
    records: mode === 'sum' ? sumUsed.size : used.size,
    mode,
    sumSeconds: categories.reduce((t, c) => t + c.seconds, 0),
    categories,
    colourSeconds: { categories: colourCat, activities: colourAct },
  };
}

// ── Fetch + period ──────────────────────────────────────────────────────────

const ymd = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Records touching [fromWall, toWall) by wall clock (a day either side for
 *  zones), with the exclusions applied. */
async function loadRecords(
  userId: string, fromWall: number, toWall: number, crossActivities: string[],
): Promise<TimeUseRecord[]> {
  // Records that touch the period by wall clock (a day either side for zones).
  const filter: Record<string, unknown> = {
    userId,
    'start.datetime': { $lt: new Date(toWall + 86_400_000) },
    'end.datetime':   { $gt: new Date(fromWall - 86_400_000) },
  };
  if (crossActivities.length) filter['activity.crossActivity'] = { $in: crossActivities };
  const docs = await Log.find(filter, {
    'activity.category': 1, 'activity.name': 1, 'activity.relationship': 1, 'activity.crossActivity': 1,
    'activity.title': 1, 'location.activity': 1,
    'start.datetime': 1, 'start.timezoneOffset': 1, 'end.datetime': 1, 'end.timezoneOffset': 1,
    'start.year': 1, 'start.month': 1, 'start.day': 1, 'start.hour': 1,
    'end.year': 1, 'end.month': 1, 'end.day': 1, 'end.hour': 1, overlap: 1,
  }).sort({ 'start.datetime': 1, _id: 1 }).lean();   // saved order breaks start-time ties (§15.17)

  // Hidden activities (/admin → Calendar settings). No saved settings → the
  // Calendar's own default (names.hiddenByDefault).
  const settings = await CalendarSettings.findOne({ userId }, { hiddenNames: 1 }).lean() as any;
  const names = await loadNames(userId);
  const hidden = new Set<string>(settings?.hiddenNames ?? names.hiddenByDefault);

  return (docs as any[]).filter(d => !isExcluded(d, names, hidden)).map(d => toRecord(d, names))
    .filter((r): r is TimeUseRecord => r !== null);
}

/**
 * `start` / `end`: the period from buildDateRange (naive, `end` = 23:59:59.999
 * of the last day). `nowWall`: the viewer's local wall clock as naive ms.
 */
export async function computeTimeUseSummary(
  userId: string, start: Date, end: Date, nowWall: number, crossActivities: string[],
  withSleep = true,
  withWork = true,
  mode: TimeUseMode = 'split',
): Promise<TimeUseSummary> {
  const fromWall = start.getTime();
  const toWall = Math.min(end.getTime() + 1, nowWall);
  if (toWall <= fromWall) {
    return { from: ymd(fromWall), to: ymd(fromWall), totalSeconds: 0, recordedSeconds: 0, sleepSeconds: 0, workSeconds: 0, days: 0, records: 0, mode, sumSeconds: 0, categories: [], colourSeconds: { categories: {}, activities: {} } };
  }

  const records = await loadRecords(userId, fromWall, toWall, crossActivities);
  const result = computeTimeUse(records, fromWall, toWall, withSleep, withWork, undefined, { mode });
  return { from: ymd(fromWall), to: ymd(toWall - 1), ...result };
}

// ── The records behind one line (29 Nov) ───────────────────────────────────
// A tap on an activity in the list (Hyoje: "a pop-up like Search results"): the records
// that gave it time in the period, with how much each gave (overlaps and nesting split it,
// so it can be less than the record's length) — the same calculation as the Summary.

/** The line a record lands on: in Category view `category` + `name`; in Activity view the
 *  name with a split category's cross activity passed on ("점심 · 업무"). */
export function lineOf(rec: TimeUseRecord, mode: TimeUseMode = 'split'): { category: string; name: string; flat: string } {
  const name = mode === 'sum' && rec.background ? rec.name : rec.line;   // Sum: work as itself (5 Dec)
  const cut = rec.category.indexOf(' · ');
  return { category: rec.category, name, flat: cut >= 0 ? `${name}${rec.category.slice(cut)}` : name };
}

export interface TimeUseRecordRow {
  id: string; title: string; place: string;
  start: { date: string; hour: string }; end: { date: string; hour: string };
  /** the record's own length, and what it gave this line in the period (in the mode asked) */
  seconds: number; counted: number;
  /** (5 Dec) what it gave in Split — shown in Sum when less ("45m in Split") */
  split: number;
}

export async function computeTimeUseRecords(
  userId: string, start: Date, end: Date, nowWall: number, crossActivities: string[],
  withSleep: boolean, withWork: boolean, line: { category?: string; name: string },
  mode: TimeUseMode = 'split',
): Promise<{ rows: TimeUseRecordRow[]; counted: number; more: number }> {
  const fromWall = start.getTime();
  const toWall = Math.min(end.getTime() + 1, nowWall);
  if (toWall <= fromWall) return { rows: [], counted: 0, more: 0 };
  const records = await loadRecords(userId, fromWall, toWall, crossActivities);
  const wanted = records.map(r => {
    const l = lineOf(r, mode);
    return line.category != null ? l.category === line.category && l.name === line.name : l.flat === line.name;
  });
  const got = new Map<number, number>(), split = new Map<number, number>();
  computeTimeUse(records, fromWall, toWall, withSleep, withWork, (i, ms) => {
    split.set(i, (split.get(i) ?? 0) + ms);
    if (mode === 'split' && wanted[i]) got.set(i, (got.get(i) ?? 0) + ms);
  }, { mode, onGiveSum: (i, ms) => { if (mode === 'sum' && wanted[i]) got.set(i, (got.get(i) ?? 0) + ms); } });
  const all = [...got.entries()].map(([i, ms]) => {
    const r = records[i];
    return {
      id: r.ref?.id ?? '', title: r.ref?.title ?? '', place: r.ref?.place ?? '',
      start: r.ref?.start ?? { date: '', hour: '' }, end: r.ref?.end ?? { date: '', hour: '' },
      seconds: Math.round((r.endWall - r.startWall - (r.endOffset - r.startOffset) * H) / 1000),
      counted: Math.round(ms / 1000),
      split: Math.round((split.get(i) ?? 0) / 1000),
    };
  }).filter(x => x.counted > 0)
    .sort((a, b) => `${b.start.date} ${b.start.hour.padStart(5, '0')}`.localeCompare(`${a.start.date} ${a.start.hour.padStart(5, '0')}`));
  const LIMIT = 500;
  return { rows: all.slice(0, LIMIT), counted: all.reduce((t, x) => t + x.counted, 0), more: Math.max(0, all.length - LIMIT) };
}

// ── Trend (28 Nov) ──────────────────────────────────────────────────────────
// The shared grain × count window (trend-window.ts), anchored at min(period
// end, today); the newest bucket stops at now. Each bucket is a Summary over
// its own dates — same rules and switches. The page turns hours into "per day"
// with each bucket's `days`, and picks the top categories / activities.

export interface TimeUseTrendBucket extends Omit<TimeUseSummary, 'records'> { label: string }
export interface TimeUseTrend { grain: TrendGrain; buckets: TimeUseTrendBucket[] }

export async function computeTimeUseTrend(
  userId: string, grain: TrendGrain, start: Date, end: Date, nowWall: number,
  crossActivities: string[], withSleep = true, withWork = true, mode: TimeUseMode = 'split',
): Promise<TimeUseTrend> {
  const windowTo = Math.min(end.getTime() + 86_400_000, nowWall);
  const records = await loadRecords(userId, start.getTime(), windowTo, crossActivities);
  const buckets: TimeUseTrendBucket[] = [];
  for (const b of buildBucketStarts(grain, start, end)) {
    const next = new Date(b);
    if (grain === 'day') next.setUTCDate(next.getUTCDate() + 1);
    else if (grain === 'week') next.setUTCDate(next.getUTCDate() + 7);
    else next.setUTCMonth(next.getUTCMonth() + 1);
    const fromWall = Math.max(b.getTime(), start.getTime());
    const toWall = Math.min(next.getTime(), windowTo);
    if (toWall <= fromWall) continue;
    const { records: _n, ...r } = computeTimeUse(records, fromWall, toWall, withSleep, withWork, undefined, { mode });
    buckets.push({ label: bucketLabel(grain, b), from: ymd(fromWall), to: ymd(toWall - 1), ...r });
  }
  return { grain, buckets };
}
