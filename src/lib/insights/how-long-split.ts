// src/lib/insights/how-long-split.ts — How Long's Split (Design §15.30, Hyoje 18 Dec).
//
// Sum (as before): each record's whole length. Split: each record's share of its time, by Time
// Use's Split rules (§15.12, §15.17: Interrupt / Share / In the background) — computeTimeUse
// itself, not a copy. The card's own records always count (How Long counts 타인 records too);
// the records around them follow Time Use's leaving-out rules (기간, 타인, hidden activities,
// quiet drinks). A record left with nothing (interrupted the whole time) is dropped, as Time
// Use counts zero-length records as nothing.
//
// No database here (tests/how-long-split.test.ts); the reads are in how-long-db.ts.

import { computeTimeUse, isExcluded, toRecord, type TimeUseRecord } from './time-use';
import type { Names } from '@/lib/names/names';

/** Each card record's Split seconds, by its id. `others` may hold the card's own records too. */
export function splitLengths(own: any[], others: any[], names: Names, hidden: Set<string>): Map<string, number> {
  const ownIds = new Set(own.map(d => String(d._id)));
  const docs = [...own, ...others.filter(d => !ownIds.has(String(d._id)) && !isExcluded(d, names, hidden))];
  // Time Use's order: start time, then the saved order (§15.17 breaks start-time ties by it).
  docs.sort((a, b) => (new Date(a.start?.datetime).getTime() - new Date(b.start?.datetime).getTime())
    || String(a._id).localeCompare(String(b._id)));
  const recs: TimeUseRecord[] = [], idOf: (string | null)[] = [];
  for (const d of docs) {
    const r = toRecord(d, names);
    if (!r) continue;
    recs.push(r);
    idOf.push(ownIds.has(String(d._id)) ? String(d._id) : null);
  }
  const out = new Map<string, number>();
  if (!recs.length) return out;
  const from = Math.min(...recs.map(r => r.startWall)), to = Math.max(...recs.map(r => r.endWall)) + 1;
  computeTimeUse(recs, from, to, true, true, (i, ms) => {
    const id = idOf[i];
    if (id) out.set(id, (out.get(id) ?? 0) + ms / 1000);
  });
  return out;
}

/** Wall-clock windows (ms) around the card's records, a day either side for zones (as Time
 *  Use's own read), joined where they touch: what the read for the records around them needs. */
export function aroundWindows(own: any[], pad = 86_400_000): [number, number][] {
  const spans = own.map(d => [new Date(d.start?.datetime).getTime() - pad, new Date(d.end?.datetime).getTime() + pad] as [number, number])
    .filter(([s, e]) => Number.isFinite(s) && Number.isFinite(e)).sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [];
  for (const [s, e] of spans) {
    const last = out[out.length - 1];
    if (last && s <= last[1]) last[1] = Math.max(last[1], e); else out.push([s, e]);
  }
  return out;
}
