// src/lib/records/portions.ts — Whole meal portions with pins (11 Dec 2026, Hyoje).
//
// Hyoje: "Sometimes I need to anchor one item's portion, and sometimes I need to evenly reduce
// the portions of existing items." One rule covers both:
//   1. Typing a % PINS that food (a pin by the box; tap it to release).
//   2. The total stays 100%: after a change, the UNPINNED foods share what's left, keeping
//      their ratios to each other.
//   3. A new food joins the unpinned ones: together they share what the pinned leave, the new one
//      an equal part of it (11 Dec: A pinned 50% + B, add C → B 25%, C 25%; was C 33.3%, B 16.7%).
//   4. Even: the unpinned foods get equal shares of what's left.
//   5. Pinned foods alone over 100% → nothing moves; Portions shows red.
// Portions and pins live on the page only (never saved): on reopening, portions come from the
// saved amounts and nothing is pinned. Pure.

export type Share = { portion?: number | string | null; pinned?: boolean };

const num = (p: unknown): number | null => (typeof p === 'number' && Number.isFinite(p) ? p : null);

/** The unpinned foods (other than those in `keep`) share 100% minus the rest, keeping their ratios;
 *  all zero or empty → equal. Nothing to share into, or the rest already over 100% → unchanged. */
export function rebalance<T extends Share>(foods: T[], keep: Set<number> = new Set()): T[] {
  const fixed = foods.map((x, i) => !!x.pinned || keep.has(i));
  const free = foods.map((_, i) => i).filter(i => !fixed[i]);
  if (!free.length) return foods;
  const target = 100 - foods.reduce((a, x, i) => a + (fixed[i] ? num(x.portion) ?? 0 : 0), 0);
  if (target < 0) return foods;
  const freeSum = free.reduce((a, i) => a + (num(foods[i].portion) ?? 0), 0);
  return foods.map((x, i) => (fixed[i] ? x
    : { ...x, portion: freeSum > 0 ? ((num(x.portion) ?? 0) * target) / freeSum : target / free.length }));
}

/** A % typed into food i: it pins, and the others move — but only once the box holds a number
 *  (an emptied box stays empty while typing; 11 Nov). */
export function typed<T extends Share>(foods: T[], i: number, value: number | string | null): T[] {
  const next = foods.map((x, k) => (k === i ? { ...x, portion: value, pinned: true } : x));
  return num(value) === null ? next : rebalance(next, new Set([i]));
}

/** Food i was just added (no portion yet): it joins the unpinned foods, and they share what the
 *  pinned ones leave — the new one an equal part (no pins: 100 ÷ foods, as before). Pinned at or
 *  over 100% → the new food starts at 0 and nothing else moves. */
export function added<T extends Share>(foods: T[], i: number): T[] {
  const pinnedSum = foods.reduce((a, x, k) => a + (k !== i && x.pinned ? num(x.portion) ?? 0 : 0), 0);
  const unpinned = foods.filter((x, k) => k !== i && !x.pinned).length;
  const share = Math.max(0, 100 - pinnedSum) / (unpinned + 1);
  const next = foods.map((x, k) => (k === i ? { ...x, portion: share, pinned: false } : x));
  return rebalance(next, new Set([i]));
}

/** After a food was removed: the unpinned ones fill the gap. */
export const removed = <T extends Share>(foods: T[]): T[] => rebalance(foods);

/** Even: the unpinned foods get equal shares of what the pinned ones leave. */
export function even<T extends Share>(foods: T[]): T[] {
  return rebalance(foods.map(x => (x.pinned ? x : { ...x, portion: 1 })));
}

/** Pin or release food i (its portion stays as it is). */
export const togglePin = <T extends Share>(foods: T[], i: number): T[] =>
  foods.map((x, k) => (k === i ? { ...x, pinned: !x.pinned } : x));
