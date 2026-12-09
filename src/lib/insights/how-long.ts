// src/lib/insights/how-long.ts
//
// How Long (9 Dec 2026, Hyoje): how long something usually takes (정원 물주기, 손톱 깎기,
// 목욕, 부모님 영상 통화 …). How Often's sister widget, in Time & Habits.
//
// - Items: the same as How Often (an activity, a title, or the titles containing a
//   keyword; one shared Add picker). Kept in insight_settings.howLong; they follow
//   activity renames and moves (src/lib/admin/cardFollow.ts).
// - Counted per RECORD (Hyoje: a 1-hour and a 2-hour 목욕 on one day average 1.5 hours,
//   not 3). Only records with a start time and an end time, ending after they start;
//   all-day records and records still going are left out. Each record counts its whole
//   real length (each point's own offset), not Time Use's split of overlaps. Records
//   whose Relationship is 타인 count, as in How Often.
// - A record falls in a window by its END day. Windows end today (the viewer's date):
//   5y, 3y, 1y, 6m, 3m, 1m, as How Often, with How Often's cut: windows reaching back
//   before the item's first record are n/a, except the shortest, which is cut (*).
// - Per window: the average and the number of records (the median was shown on 9 Dec
//   and taken away the same day); then Last = the most recent record's own length.
// - The global period / cross filters are not used, as in How Often.
//
// Pure (the widget imports it); the database part is how-long-db.ts.

import { isoDate, windowPlan, type HowOftenItem } from './how-often';

/** One record as the widget needs it. */
export interface LengthRow {
  /** The record's end day (YYYY-MM-DD, its own local date). */
  day: string;
  /** Its real length in seconds (> 0). */
  seconds: number;
  /** Its end as a true instant (ms), to find the latest. */
  endMs: number;
}

export interface LengthWindow {
  key: string;
  label: string;
  /** Records in the window. */
  n: number;
  /** Average length in seconds; null when n = 0 or n/a. */
  average: number | null;
  /** Cut at the item's first record / reaching back before it (windowPlan). */
  cut: boolean;
  na: boolean;
}

export interface HowLongCard {
  item: HowOftenItem;
  /** The most recent record: its end day and length; null when there is none. */
  last: { day: string; seconds: number } | null;
  /** All records counted, ever. */
  total: number;
  windows: LengthWindow[];
}

/** Pure: one card from an item's records. Rows ending after today are left out. */
export function computeHowLong(item: HowOftenItem, rows: LengthRow[], today: string): HowLongCard {
  const ok = rows.filter(r => r.day <= today && Number.isFinite(r.seconds) && r.seconds > 0);
  const latest = ok.reduce<LengthRow | null>((a, r) => (!a || r.endMs > a.endMs ? r : a), null);
  const first = ok.reduce<string | null>((a, r) => (!a || r.day < a ? r.day : a), null);
  const windows: LengthWindow[] = windowPlan(today, first).map(w => {
    const s = w.na ? [] : ok.filter(r => r.day > w.from).map(r => r.seconds);
    return {
      key: w.key, label: w.label, n: s.length, cut: w.cut, na: w.na,
      average: s.length ? s.reduce((a, b) => a + b, 0) / s.length : null,
    };
  });
  return { item, last: latest ? { day: latest.day, seconds: latest.seconds } : null, total: ok.length, windows };
}

/** The bars' short length: minutes under 100, then hours, then days, one decimal below ten. */
export function shortLength(seconds: number): string {
  const m = seconds / 60;
  if (m < 99.5) return `${Math.max(0, Math.round(m))}m`;
  const one = (v: number) => (v < 9.95 ? (Math.round(v * 10) / 10).toFixed(1) : String(Math.round(v)));
  const h = m / 60;
  return h < 23.95 ? `${one(h)}h` : `${one(h / 24)}d`;
}

const HOUR_MS = 3_600_000;

/** A record as How Long counts it, or null when it has no real length. Each point's true
 *  instant = its wall clock (datetime, naive local) minus its own offset. */
export function rowOf(doc: any): LengthRow | null {
  const s = doc?.start?.datetime, e = doc?.end?.datetime;
  if (!s || !e || !doc?.end?.year) return null;
  const sMs = new Date(s).getTime() - (Number(doc.start.timezoneOffset) || 0) * HOUR_MS;
  const eMs = new Date(e).getTime() - (Number(doc.end.timezoneOffset) || 0) * HOUR_MS;
  if (!Number.isFinite(sMs) || !Number.isFinite(eMs) || eMs <= sMs) return null;
  return { day: isoDate(doc.end.year, doc.end.month, doc.end.day), seconds: (eMs - sMs) / 1000, endMs: eMs };
}

/** The small count under a bar (How Often's days done, How Long's records): 1,000 and
 *  more as "1.2k" / "12k", so it fits a 344 px column. */
export function countText(n: number): string {
  if (n < 1000) return String(n);
  const k = n / 1000;
  return k < 9.95 ? `${(Math.round(k * 10) / 10).toFixed(1)}k` : `${Math.round(k)}k`;
}
