// src/lib/records/mergeEdit.ts — an edit made on the phone, merged into the record as it is now
// (11 Dec 2026, Hyoje: offline edits of what Now shows).
//
// A waiting edit carries the form as it was when opened (`base`) and as it was saved (`edited`).
// By the time it is sent, the record may have changed (End now sent first from the outbox, or
// an edit on another device). Only what the phone changed is applied:
//   - each top-level part (activity, start, end, location, food, people, cost …): unchanged on
//     the phone → the record's current value stays;
//   - a changed part that is an object on all three sides: field by field, one level down
//     (start.hour changed → only the hour; the date and zone stay as they are now);
//   - anything else changed (a list, a value): the phone's version.
// Where the same field changed in both places, the phone's edit wins (Hyoje, 11 Dec): it is the
// later intent, and it shows in Record changes, where it can be undone. Pure.

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

export function mergeEdit<T extends Record<string, any>>(current: T, base: Record<string, any>, edited: Record<string, any>): T {
  const out: Record<string, any> = { ...current };
  for (const k of Object.keys(edited)) {
    if (same(edited[k], base?.[k])) continue;
    if (isObj(edited[k]) && isObj(base?.[k]) && isObj(current[k])) {
      const part: Record<string, any> = { ...current[k] };
      for (const s of Object.keys(edited[k])) if (!same(edited[k][s], base[k][s])) part[s] = edited[k][s];
      out[k] = part;
    } else {
      out[k] = edited[k];
    }
  }
  return out as T;
}

/** True when the phone changed nothing (sending it would do nothing). */
export const nothingChanged = (base: Record<string, any>, edited: Record<string, any>) =>
  Object.keys(edited).every(k => same(edited[k], base?.[k]));
