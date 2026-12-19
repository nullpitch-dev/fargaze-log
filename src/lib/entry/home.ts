// The entry app's home screen (#71, Design §15.7; layout by Hyoje, 9 Nov 2026). Server only.
//   Coming up   plans starting today, or on an earlier day, not started yet — they stay
//               until Start now (or Done as planned / Delete on the plan's page)
//   In progress open records started today, and last night's 수면; past their planned end
//               they stay until End now (one made from a plan shows its planned end)
//   Done        records that ended today, whenever they started
//   Ongoing     open records started before today (books, trips …) — folded on the phone
//   Stamps      times saved with one tap, waiting to become records (stamps.ts)
//   Presets, Recent (Copy recent: the latest record of each activity + title + place among
//               the last 300 records, about two weeks; typing searches activity, title and
//               place over all years — searchRecent. Place since 12 Nov, Hyoje: 커피 음용 at
//               home and at The Drift, a round at The Drift and at Farleigh, are two each)
// Opening it first tops up the repeats and settles "count as done" plans (repeats.ts).
// Tomorrow onwards: the Calendar (Hyoje, 9 Nov).

import Log from '../../models/Log';
import LogPlan from '../../models/LogPlan';
import { refresh } from './repeats';
import { listPresets } from './presets';
import { listStamps } from './stamps';
import { addDays, dayHere, instantOf, localNow, offsetAt } from './time';
import { standingOf, type Standing } from './overlaps';

import { loadNames } from '@/lib/names/names-db';
const COMING_DAYS = 7;
const iso = (d: unknown) => (d instanceof Date ? d.toISOString() : d ? new Date(d as any).toISOString() : '');

/** (14 Dec, Hyoje: "Now should be shown the same way the Calendar does") A saved point as
 *  the viewer's clock shows it: date and time where the viewer is, and `own` = its own time
 *  and zone when that zone's clock differs ("18:00 KST" for 09:00 in London). A point with
 *  no time (all day) keeps its own date. */
export function herePoint(p: any, iana: string): { date: string; hour: string; own: string } | null {
  if (!p?.year) return null;
  const t = p.hour ? instantOf(p) : null;
  if (t == null) return { date: dateOf(p), hour: '', own: '' };
  const l = localNow(iana, t);
  const differs = typeof p.timezoneOffset === 'number' && Math.abs(p.timezoneOffset - offsetAt(iana, t)) > 1e-9;
  return { date: l.date, hour: l.hour, own: differs ? `${p.hour}${p.timezone ? ` ${p.timezone}` : ''}` : '' };
}

/** The short form the lists show; the full entry opens on a tap. Its own points stay as
 *  saved (the buttons write with them); `here` is what the lists show (with iana). */
function item(d: any, extra: Record<string, unknown> = {}, iana?: string) {
  return {
    ...(iana ? { here: { start: herePoint(d.start, iana), end: herePoint(d.end, iana), plannedEnd: herePoint(d.plannedEnd, iana) }, at: instantOf(d.start) } : {}),
    id: String(d._id),
    activity: d.activity?.name ?? '',
    category: d.activity?.category ?? '',
    title: d.activity?.title ?? '',
    start: { date: dateOf(d.start), hour: d.start?.hour ?? '', timezone: d.start?.timezone ?? '' },
    end: { date: dateOf(d.end), hour: d.end?.hour ?? '', timezone: d.end?.timezone ?? '' },
    place: d.location?.activity ?? '',
    cross: d.activity?.crossActivity ?? '',   // (§15.25) shown beside the place, to check at a glance
    seconds: typeof d.duration?.totalSeconds === 'number' ? d.duration.totalSeconds : null,
    plannedEnd: d.plannedEnd?.year ? { date: dateOf(d.plannedEnd), hour: d.plannedEnd.hour ?? '', timezone: d.plannedEnd.timezone ?? '' } : null,
    updatedAt: iso(d.updatedAt),
    ...extra,
  };
}
const pad = (x: unknown) => String(x ?? '').padStart(2, '0');
const dateOf = (p: any) => (p?.year && p?.month && p?.day ? `${p.year}-${pad(p.month)}-${pad(p.day)}` : '');

/** 'YYYY-MM-DD HH:mm' for ordering; an all-day point sorts at the start of its day. */
const key = (p: { date: string; hour: string }) => `${p.date} ${(p.hour || '0:00').padStart(5, '0')}`;
/** Newest first by the real moment (14 Dec: by own wall clock, 18:00 KST sat above 10:23 GMT). */
const newestFirst = (a: any, b: any) => ((b.at ?? 0) - (a.at ?? 0)) || key(b.start).localeCompare(key(a.start));
import { runningAllDay } from './allday';
const isOpenRec = (r: any) => !r?.end?.year || (!!r?.start?.hour && !r?.end?.hour);

/** Pure (v4.91): which of Now's lists a record with no End goes in, by its start day where the
 *  viewer is (`day`). An all-day one is going only when started all day with a later planned
 *  end (§15.28); others of its kind are done on their day (v4.50) and periods after it. */
export function openListOf(r: any, day: string, today: string, yesterday: string, sleep: string): 'inProgress' | 'ongoing' | null {
  if (!String(r.start?.hour ?? '').trim() && (day > today || (day === today && !runningAllDay(r)))) return null;
  if (day === today || (day === yesterday && r.activity?.name === sleep)) return 'inProgress';
  if (day < today) return 'ongoing';
  return 'inProgress';                  // started later today (a time set ahead by hand)
}

export async function home(userId: string, iana = 'Europe/London', now = Date.now()) {
  // Speed (25 Nov): the repeats first (they may make today's plans), then every other read at
  // once — they ran one after another. Timings go to the server log: "[timing] home …".
  const t0 = Date.now(), lap: string[] = [];
  const names = await loadNames(userId);
  const SLEEP = names.sleep.name;   // a sleep started yesterday stays In progress
  const refreshed = await refresh(userId, now);
  lap.push(`repeats ${Date.now() - t0}`);
  const today = localNow(iana, now).date;
  const yesterday = addDays(today, -1);
  const [y, m, d] = today.split('-').map(Number);

  const t1 = Date.now();
  const [plans, open, ended, latest, openPlanItems, stamps, presets, unfinished] = await Promise.all([
    // Coming up: open plans whose start day is today or earlier.
    LogPlan.find({
      userId, 'plan.state': 'open',
      // naive local times: the end of tomorrow covers every zone's today
      $or: [{ 'start.datetime': { $lte: new Date(Date.parse(addDays(today, 1) + 'T23:59:59Z')) } }, { 'start.datetime': null }],
    }).sort({ 'start.datetime': 1 }).lean() as Promise<any[]>,
    // Open: no end at all, or a start time without an end time (as the form says).
    Log.find({ userId, 'start.year': { $ne: null }, $or: [{ 'end.year': null }, { 'start.hour': { $nin: [null, ''] }, 'end.hour': { $in: [null, ''] } }] })
      .sort({ 'start.datetime': -1 }).limit(200).lean(),
    // Ended today WHERE THE VIEWER IS (14 Dec): a day either side of today in naive local
    // times covers every zone; the filter below keeps those whose end falls on today here.
    Log.find({ userId, $or: [
      { 'end.datetime': { $gte: new Date(Date.parse(addDays(today, -1) + 'T00:00:00Z')), $lte: new Date(Date.parse(addDays(today, 1) + 'T23:59:59Z')) } },
      { 'end.year': y, 'end.month': m, 'end.day': d },
    ] }).sort({ 'end.datetime': 1 }).lean(),
    Log.find({ userId, 'start.datetime': { $ne: null } }).sort({ 'start.datetime': -1 }).limit(300)
      .select('activity start end plannedEnd location duration updatedAt').lean(),
    openPlans(userId),
    listStamps(userId),
    listPresets(userId),
    // Ended but needing details (29 Nov): shown with the open ones.
    Log.find({ userId, needsDetails: true }).sort({ 'start.datetime': -1 }).limit(100).lean(),
  ]);
  lap.push(`reads ${Date.now() - t1}`);
  // (4 Dec) A plan's day is judged where the viewer is: 06:00 KST on 5 Dec is 21:00 on 4 Dec in
  // London, so it is in Coming up on the 4th there. An all-day plan keeps its own date.
  const comingUp = plans
    .filter(p => dateOf(p.start) && dayHere(p.start, iana) <= today)
    .map(p => item(p, { repeat: !!p.plan?.repeatId, repeatId: p.plan?.repeatId ? String(p.plan.repeatId) : null, occurrence: p.plan?.occurrence ?? null, started: (instantOf(p.start) ?? 0) <= now }, iana))
    .sort(newestFirst);

  // Planned ends of records started from a plan.
  const openIds = (open as any[]).map(r => r._id);
  const tP = Date.now();
  const fromPlans = openIds.length
    ? await LogPlan.find({ userId, 'plan.recordId': { $in: openIds } }).select('end plan.recordId').lean() as any[]
    : [];
  lap.push(`planned ends ${Date.now() - tP}`);
  const plannedEnd = new Map(fromPlans.map(p => [String(p.plan.recordId), p.end?.hour ? { date: dateOf(p.end), hour: p.end.hour, timezone: p.end.timezone ?? '' } : null]));
  const plannedHere = new Map(fromPlans.map(p => [String(p.plan.recordId), p.end?.hour ? herePoint(p.end, iana) : null]));

  const inProgress: any[] = [], ongoing: any[] = [];
  // The day where the viewer is (14 Dec; all-day records keep their own date).
  for (const r of open as any[]) {
    const day = dayHere(r.start, iana);
    // Its own planned end (10 Nov); one started from a plan before then: the plan's end.
    // (v4.50) An all-day record with no End is not "going" today or ahead: on its day it is
    // done (made before v4.50, from an all-day plan); a past one stays in Ongoing (periods).
    // (v4.91, §15.28) One started all day with a later planned end is going: In progress on
    // its day, Ongoing after (it had shown nowhere: the winter break, 18 Dec).
    const list = openListOf(r, day, today, yesterday, SLEEP);
    if (!list) continue;
    const it: any = item(r, r.plannedEnd?.year ? {} : { plannedEnd: plannedEnd.get(String(r._id)) ?? null }, iana);
    if (!r.plannedEnd?.year && it.here) it.here.plannedEnd = plannedHere.get(String(r._id)) ?? null;
    (list === 'inProgress' ? inProgress : ongoing).push(it);
  }
  for (const r of unfinished as any[]) {
    if ((open as any[]).some(o => String(o._id) === String(r._id))) continue;
    const day = dayHere(r.start, iana);
    const it = item(r, { needsDetails: true }, iana);
    if (day < today && !(day === yesterday && r.activity?.name === SLEEP)) ongoing.push(it); else inProgress.push(it);
  }
  // §15.17 (5 Dec): paused under an interruption, or sharing the time with others.
  const t2 = Date.now();
  const standing = await standingOf(userId, [...inProgress, ...ongoing].map(x => x.id), now).catch(() => ({} as Record<string, Standing>));
  lap.push(`overlaps ${Date.now() - t2}`);
  for (const x of [...inProgress, ...ongoing]) if (standing[x.id]) x.standing = standing[x.id];
  // Newest first in every list (Hyoje, 9 Nov): the older, the lower.
  inProgress.sort(newestFirst);
  ongoing.sort(newestFirst);

  // Done: ended today, whenever they started; newest START first, like the other lists
  // (Hyoje, 13 Nov; it was by end time).
  const done = (ended as any[]).filter(r => !isOpenRec(r) && !r.needsDetails && dayHere(r.end, iana) === today).map(r => item(r, {}, iana))
    .sort(newestFirst);

  // Copy recent: open plans first (soonest first, 13 Nov), then the latest record of each
  // activity + title + place, newest first.
  const recent = [...openPlanItems, ...variants(latest as any[]).slice(0, 40).map(r => item(r))];
  console.log(`[timing] home ${Date.now() - t0} ms: ${lap.join(', ')}`);

  return {
    ok: true as const,
    now: new Date(now).toISOString(),
    today,
    stamps,
    comingUp,
    inProgress,
    done,
    ongoing,
    recent,
    presets,
    crossColours: { green: names.crossGreen, amber: names.crossAmber, blue: names.crossBlue, plain: names.defaultCross },   // (17 Dec; plain 19 Dec)
    refreshed,
  };
}

/** One record per activity + title + place (the place without its " - detail"): the latest. */
function variants(rows: any[]): any[] {
  const seen = new Set<string>();
  return rows.filter(r => {
    const place = String(r.location?.activity ?? '').split(' - ')[0].trim();
    const k = `${r.activity?.name}\u0001${r.activity?.title ?? ''}\u0001${place}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** Open plans for Copy recent (13 Nov): one per activity + title + place, soonest first,
 *  marked plan (a copy reads it from log_plan: &from=plan). */
async function openPlans(userId: string, re?: RegExp) {
  const rows = await LogPlan.find({
    userId, 'plan.state': 'open',
    ...(re ? { $or: [{ 'activity.name': re }, { 'activity.title': re }, { 'location.activity': re }] } : {}),
  }).sort({ 'start.datetime': 1 }).limit(200).select('activity start end plannedEnd location duration updatedAt').lean() as any[];
  return variants(rows).slice(0, 20).map(r => item(r, { plan: true }));
}

/** Copy recent with a search: every record whose activity or title has the text, the
 *  latest of each activity + title, newest first (all years); open plans that match first. */
export async function searchRecent(userId: string, q: string) {
  const text = q.trim();
  // No text: the default list, as Today's (the Calendar's + New menu asks for it, 13 Nov).
  if (!text) {
    const latest = await Log.find({ userId, 'start.datetime': { $ne: null } }).sort({ 'start.datetime': -1 }).limit(300)
      .select('activity start end plannedEnd location duration updatedAt').lean() as any[];
    return { ok: true as const, recent: [...await openPlans(userId), ...variants(latest).slice(0, 40).map(r => item(r))] };
  }
  const re = new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const rows = await Log.find({ userId, $or: [{ 'activity.name': re }, { 'activity.title': re }, { 'location.activity': re }] })
    .sort({ 'start.datetime': -1 }).limit(500).select('activity start end location duration updatedAt').lean() as any[];
  const recent = [...await openPlans(userId, re), ...variants(rows).slice(0, 40).map(r => item(r))];
  return { ok: true as const, recent };
}
