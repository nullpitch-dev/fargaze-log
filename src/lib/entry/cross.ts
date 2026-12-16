// The cross activity a new record starts with (Hyoje, 16 Dec; Design §15.25). Server only.
//
// Loose on purpose (Hyoje: a perfect rule — 업무 from leaving for work until home, or until
// arriving at the restaurant — would be a hard-coded one):
//   1. a period record running at the start whose name, without the period suffix, is one of the
//      cross activity values: 여행(기간) → 여행, 출장(기간) → 출장;
//   2. otherwise the record just before carries over (its cross activity);
//   3. otherwise the user's default (평시).
// Read with the overlap check the form already sends (no extra request): two small indexed reads.

import Log from '../../models/Log';
import ReferenceList from '../../models/ReferenceList';
import type { Names } from '@/lib/names/names';
import { instantOf } from './time';

const HOUR = 3_600_000;
const LONG_S = 20 * 3600;   // a period: longer than this, or not ended yet

export interface CrossSuggestion { value: string; from: 'period' | 'previous' | 'default'; period?: string }

/** Pure: which period names stand for a cross activity, and what each gives. */
export function periodNames(activities: Iterable<string>, crossValues: string[], suffix: string): Map<string, string> {
  const out = new Map<string, string>();
  if (!suffix) return out;
  const values = new Set(crossValues);
  for (const a of activities) {
    if (!a.endsWith(suffix)) continue;
    const base = a.slice(0, -suffix.length).trim();
    if (values.has(base)) out.set(a, base);
  }
  return out;
}

/** Pure: whether a record covers the moment t (an all-day end lasts its whole day; no end = still going). */
export function covers(d: any, t: number): boolean {
  const s = instantOf(d.start);
  if (s == null || s > t) return false;
  if (!d.end?.year) return true;
  const e = instantOf(d.end);
  if (e == null) return true;
  return (d.end?.datetime ? e : e + 86_400_000) >= t;
}

/** Pure: the suggestion from what was read. */
export function pickCross(t: number, periods: any[], map: Map<string, string>, before: any[], names: Pick<Names, 'defaultCross' | 'periodSuffix'>, selfId?: string): CrossSuggestion {
  const running = periods
    .filter(p => String(p._id) !== selfId && map.has(p.activity?.name) && covers(p, t))
    .sort((a, b) => (instantOf(b.start) ?? 0) - (instantOf(a.start) ?? 0))[0];
  if (running) return { value: map.get(running.activity.name)!, from: 'period', period: running.activity.name };
  const prev = before
    .filter(d => String(d._id) !== selfId && !String(d.activity?.name ?? '').endsWith(names.periodSuffix || '\u0000')
      && String(d.activity?.crossActivity ?? '').trim() && (instantOf(d.start) ?? Infinity) < t)
    .sort((a, b) => (instantOf(b.start) ?? 0) - (instantOf(a.start) ?? 0))[0];
  if (prev) return { value: String(prev.activity.crossActivity).trim(), from: 'previous' };
  return { value: names.defaultCross, from: 'default' };
}

/** For a record starting at doc.start (the form as built). */
export async function suggestCross(userId: string, doc: any, activities: Iterable<string>, names: Names, selfId?: string): Promise<CrossSuggestion | null> {
  const t = instantOf(doc?.start);
  if (t == null) return null;
  const crossValues = (await ReferenceList.find({ userId, listName: 'activity.crossActivity' }).select('value').lean() as any[]).map(r => r.value);
  const map = periodNames(activities, crossValues, names.periodSuffix);
  const bound = new Date((doc.start?.datetime ? new Date(doc.start.datetime).getTime() : t) + 15 * HOUR);
  const [periods, before] = await Promise.all([
    map.size
      ? Log.find({ userId, 'activity.name': { $in: [...map.keys()] },   // an all-day period has no start.datetime
          $or: [{ 'duration.totalSeconds': { $gte: LONG_S } }, { 'end.year': null }] })
          .select('activity.name start end').lean()
      : Promise.resolve([]),
    // Naive local times are within ±14 h of the true moment: a few around, decided exactly.
    Log.find({ userId, 'start.datetime': { $lte: bound } }).sort({ 'start.datetime': -1 }).limit(12)
      .select('activity.name activity.crossActivity start').lean(),
  ]);
  return pickCross(t, periods as any[], map, before as any[], names, selfId);
}
