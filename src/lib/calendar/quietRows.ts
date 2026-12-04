// Quiet rows (Hyoje, 17 Nov 2026): long records that say little and crowd the Day view,
// each with its own switch under the Calendar's Hide (beside Reading & study). Switched
// off = left out of every view, the Year counts included — but only when done alone
// (Relationship "alone"): a drink with someone at the office still shows (Hyoje, 17 Nov).
// (3 Dec) The names are the user's (names.ts: quietWork, quietDrink, quietPlaces,
// relationship.alone). The server marks each event with its row (CalendarEvent.quiet), so
// the page needs no names; the Hide panel gets the rows' labels with the settings.
import type { Names } from '@/lib/names/names';

/** The rows' keys, as saved in calendar_settings.hiddenRows. */
export const QUIET_KEYS = new Set(['workday', 'drinks']);

/** "회사 - 회의실 1" → "회사" (the place details rule, 67.8). */
export const placeOf = (place: string | null | undefined) => {
  const p = String(place ?? '').trim();
  const i = p.indexOf(' - ');
  return i < 0 ? p : p.slice(0, i).trim();
};

type QuietNames = Pick<Names, 'quietWork' | 'quietDrink' | 'quietPlaces' | 'relationship'>;

/** The rows with their labels, for the Hide panel. */
export function quietRowsOf(n: QuietNames): { key: string; label: string }[] {
  return [
    { key: 'workday', label: n.quietWork },
    { key: 'drinks', label: `${n.quietDrink} @ ${n.quietPlaces.join(', ')}` },
  ];
}

/** The quiet row a record falls in (its key), or null. Only records done alone are quiet. */
export function quietKeyOf(name: string | null | undefined, place: string | null | undefined, relationship: string | null | undefined, n: QuietNames): string | null {
  if (String(relationship ?? '').trim() !== n.relationship.alone) return null;
  const nm = String(name ?? '').trim();
  if (nm === n.quietWork) return 'workday';
  if (nm === n.quietDrink && n.quietPlaces.includes(placeOf(place))) return 'drinks';
  return null;
}
