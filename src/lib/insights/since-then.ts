// src/lib/insights/since-then.ts
//
// Since Then (28 Nov 2026, Hyoje): how long since something started or last happened
// ("8 years, x months and xx days since I started taking avodart"; 금주 = since the
// last 음주; 조윤석 통화, 스크린, 라운드, 정원 물주기 …).
//
// - An item is the same as How Often's (activity, or category › activity › title),
//   plus `from`: 'first' = the START day of the earliest record; 'last' = the day the
//   latest record counts on — its END day, or its start day when it has no end (the
//   How Often rule). One item may be added twice, once each way.
// - Counted up to today (the viewer's local date); the global filters aren't used.
//   타인 records count.
// - A quiet note when a round number is near (within NOTE_DAYS): every 100 days below
//   1,000, every 1,000 above; and each whole year.
// Pure (the widget imports it); the database part is since-then-db.ts.

import { daysBetween, parseItems, sameItem, type HowOftenItem } from './how-often';

export type SinceFrom = 'first' | 'last';
export type SinceItem = HowOftenItem & { from: SinceFrom };

export interface SinceCard {
  item: SinceItem;
  /** The day counted from (YYYY-MM-DD); null = no record. */
  date: string | null;
  days: number | null;
  /** Calendar years / months / days from date to today. */
  ymd: { y: number; m: number; d: number } | null;
  /** "1,000 days in 4 days", "9 years today" … or null. */
  note: string | null;
}

export const NOTE_DAYS = 7;

export const sameSince = (a: SinceItem, b: SinceItem) => a.from === b.from && sameItem(a, b);

/** Checks a list sent to the server; null when it isn't one. */
export function parseSinceItems(v: unknown): SinceItem[] | null {
  if (!Array.isArray(v) || v.length > 100) return null;
  const froms = v.map((x: any) => x?.from);
  if (froms.some(f => f !== 'first' && f !== 'last')) return null;
  const out: SinceItem[] = [];
  for (let i = 0; i < v.length; i++) {
    const one = parseItems([v[i]]);
    if (!one || one.length !== 1) return null;
    const it = { ...one[0], from: froms[i] as SinceFrom };
    if (!out.some(o => sameSince(o, it))) out.push(it);
  }
  return out;
}

/** Reading a saved list: a card that doesn't parse is left out, the rest kept. */
export const readSinceItems = (v: unknown): SinceItem[] =>
  Array.isArray(v) ? parseSinceItems(v.flatMap(x => parseSinceItems([x]) ?? [])) ?? [] : [];

const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate(); // m = 1..12

/** The same calendar day N months later; a missing day becomes the month's last (31 Jan + 1 → 28 Feb). */
function monthsLater(iso: string, n: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const t = y * 12 + (m - 1) + n, yy = Math.floor(t / 12), mm = (t % 12) + 1;
  return `${yy}-${String(mm).padStart(2, '0')}-${String(Math.min(d, daysIn(yy, mm))).padStart(2, '0')}`;
}

/**
 * Whole years, months and days from `from` to `to` (YYYY-MM-DD, from ≤ to): the most
 * whole months that fit, then the days left (31 Jan → 1 Mar = 1m 1d).
 */
export function ymdBetween(from: string, to: string): { y: number; m: number; d: number } {
  const [fy, fm] = from.split('-').map(Number);
  const [ty, tm] = to.split('-').map(Number);
  let k = (ty - fy) * 12 + (tm - fm);
  while (k > 0 && monthsLater(from, k) > to) k--;
  return { y: Math.floor(k / 12), m: k % 12, d: daysBetween(monthsLater(from, k), to) };
}

/** The same calendar day N years later (29 Feb → 28 Feb). */
const yearsLater = (iso: string, n: number) => monthsLater(iso, n * 12);

const fmtN = (n: number) => n.toLocaleString('en-GB');

/** The note for a round number in the next NOTE_DAYS days (today included), or null. */
export function noteFor(date: string, today: string): string | null {
  const days = daysBetween(date, today);
  if (days < 0) return null;
  const hits: { inDays: number; text: string }[] = [];
  // Round day counts.
  const step = days + NOTE_DAYS >= 1000 ? 1000 : 100;
  const next = Math.max(step, Math.ceil(days / step) * step);
  if (next - days <= NOTE_DAYS) hits.push({ inDays: next - days, text: `${fmtN(next)} days` });
  // Whole years.
  const { y } = ymdBetween(date, today);
  for (const n of [y, y + 1]) {
    if (n < 1) continue;
    const gap = daysBetween(today, yearsLater(date, n));
    if (gap >= 0 && gap <= NOTE_DAYS) hits.push({ inDays: gap, text: `${n} ${n === 1 ? 'year' : 'years'}` });
  }
  if (!hits.length) return null;
  hits.sort((a, b) => a.inDays - b.inDays);
  const h = hits[0];
  return h.inDays === 0 ? `${h.text} today` : `${h.text} in ${h.inDays} ${h.inDays === 1 ? 'day' : 'days'}`;
}

/** Pure: one card from the day counted from. */
export function computeSinceCard(item: SinceItem, date: string | null, today: string): SinceCard {
  if (!date || date > today) return { item, date: null, days: null, ymd: null, note: null };
  return { item, date, days: daysBetween(date, today), ymd: ymdBetween(date, today), note: noteFor(date, today) };
}
