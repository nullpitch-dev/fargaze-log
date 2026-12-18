// Multi-day all-day plans and records (Design §15.28, Hyoje 18 Dec). Pure: Now, the server and
// the tests use it. Works on both shapes: a form / Now item ({ date, hour }) and a stored
// document ({ year, month, day, hour }).
//
//   multi-day all-day   no start time, and a planned end on a later day than its start
//   running all day     such a record with no End: In progress on its start day, Ongoing after
//
// A plan gets Start (all day); a running one gets End (all day). A record stays all-day at
// both ends or timed at both ends, so an all-day start has no End now / Ended at start, and a
// timed start has Ended as planned only for a planned end with a time.

type AnyPoint = { date?: string; hour?: string | null; year?: number | null; month?: number | null; day?: number | null } | null | undefined;

const pad = (x: unknown) => String(x ?? '').padStart(2, '0');
const hasHour = (p: AnyPoint) => !!String(p?.hour ?? '').trim();

/** 'YYYY-MM-DD' of either shape, or ''. */
export function dayOf(p: AnyPoint): string {
  if (!p) return '';
  if (p.date) return p.date;
  return p.year && p.month && p.day ? `${p.year}-${pad(p.month)}-${pad(p.day)}` : '';
}

/** No start time, and a planned end on a later day than the start. */
export function multiDayAllDay(x: { start?: AnyPoint; plannedEnd?: AnyPoint }): boolean {
  if (hasHour(x.start)) return false;
  const s = dayOf(x.start), pe = dayOf(x.plannedEnd);
  return !!s && !!pe && pe > s;
}

/** A record started all day that is still going: multi-day all-day with no End. */
export function runningAllDay(x: { start?: AnyPoint; end?: AnyPoint; plannedEnd?: AnyPoint }): boolean {
  return multiDayAllDay(x) && !dayOf(x.end);
}

export type PlanAction = 'startAllDay' | 'startedAllDay' | 'startNow' | 'doneAllDay' | 'doneNow' | 'startedAsPlanned' | 'startedAt' | 'doneAt' | 'doneAsPlanned';
export type RecordAction = 'endAllDay' | 'endedAsPlanned' | 'endedAtStart' | 'endNow' | 'endedAt';

/** A plan on Now: its main button and its long-press menu (in menu order), on `today`. */
export function planActions(it: { start: AnyPoint; plannedEnd?: AnyPoint }, today: string, over = false): { main: PlanAction; menu: PlanAction[] } {
  // (v4.93, §15.29) Started at… / Done at… / Ended at…: a time (and day) picked in a small box.
  // (v4.97) Done as planned, first, once its planned end has passed (`over`, plannedOver).
  if (hasHour(it.start)) return { main: 'startNow', menu: [...(over ? ['doneAsPlanned' as const] : []), 'doneNow', 'doneAt', 'startedAsPlanned', 'startedAt', 'startNow'] };
  if (!multiDayAllDay(it)) return { main: 'doneAllDay', menu: ['doneAllDay', 'doneNow', 'doneAt', 'startNow'] };
  const start = dayOf(it.start), end = dayOf(it.plannedEnd);
  // From its planned end day: Done (all day) — a Start (all day) then would be a one-day record.
  if (today >= end) return { main: 'doneAllDay', menu: ['doneAllDay', 'startedAllDay', 'startNow'] };
  return { main: 'startAllDay', menu: [...(today > start ? ['startedAllDay' as const] : []), 'startAllDay', 'startNow'] };
}

/** A running record on Now: its main button and its long-press menu, on `today`.
 *  (End when paused is the page's own: it depends on the overlaps.) */
export function recordActions(it: { start: AnyPoint; plannedEnd?: AnyPoint | null }, today: string): { main: RecordAction; menu: RecordAction[] } {
  const pe = it.plannedEnd;
  if (!hasHour(it.start)) {
    // All day at both ends: as planned only once its day has come (not an End in the future).
    const due = !!dayOf(pe) && !hasHour(pe) && today >= dayOf(pe);
    return { main: 'endAllDay', menu: [...(due ? ['endedAsPlanned' as const] : []), 'endAllDay'] };
  }
  return { main: 'endNow', menu: [...(hasHour(pe) ? ['endedAsPlanned' as const] : []), 'endedAtStart', 'endedAt', 'endNow'] };
}

// ── Started at… / Done at… / Ended at… (v4.93, §15.29, Hyoje 18 Dec) ─────────────────────────
// A plan started late, or a bill paid at 11:10 recorded at 12:00: one long press, change the
// time (and the day if needed), Save. The box is filled in with the planned time — the real
// one is usually near it — unless that is still to come or there is none: then now. All in
// the viewer's clock (Now's `here` points).

/** (v4.97, Hyoje 18 Dec: he meant Done as planned, tapped Started as planned) A timed plan's
 *  planned end (or its start, with none) has passed by `now`: Done as planned can be offered. */
export function plannedOver(it: { start: AnyPoint; plannedEnd?: AnyPoint | null }, now: DayTime): boolean {
  if (!hasHour(it.start)) return false;
  // (v4.99, audit) Not with a date-only planned end: Done would make a timed start with a
  // date-only end, which reads as still going.
  if (dayOf(it.plannedEnd) && !hasHour(it.plannedEnd)) return false;
  const key = (p: DayTime) => `${p.date} ${p.hour.padStart(5, '0')}`;
  const start = { date: dayOf(it.start), hour: String(it.start!.hour) };
  const end = hasHour(it.plannedEnd) ? { date: dayOf(it.plannedEnd) || start.date, hour: String(it.plannedEnd!.hour) } : start;
  // Both passed: also its start (a planned end before the start would offer it too early).
  return !!start.date && key(start) <= key(now) && key(end) <= key(now);
}

/** (v5.00, Hyoje 18 Dec) Why Done as planned can't save this plan, or null: a timed start
 *  with a date-only planned end would make a record that never closes (a timed start and a
 *  date-only end read as still going). The form's button and the server use it. */
export function doneAsPlannedProblem(it: { start: AnyPoint; plannedEnd?: AnyPoint | null }): string | null {
  return hasHour(it.start) && dayOf(it.plannedEnd) && !hasHour(it.plannedEnd)
    ? 'Its planned end has no time: add one, or use Done at… / Done now.'
    : null;
}

export type AtAction = 'startedAt' | 'doneAt' | 'endedAt';
export interface DayTime { date: string; hour: string }

const at = (p: DayTime) => `${p.date} ${p.hour.padStart(5, '0')}`;

/** The day and time the box starts with. */
export function suggestAt(action: AtAction, it: { start: AnyPoint; plannedEnd?: AnyPoint | null }, now: DayTime): DayTime {
  const planned: DayTime | null = action === 'endedAt'
    ? (hasHour(it.plannedEnd) ? { date: dayOf(it.plannedEnd) || dayOf(it.start), hour: String(it.plannedEnd!.hour) } : null)
    : (hasHour(it.start) ? { date: dayOf(it.start), hour: String(it.start!.hour) } : null);
  return planned && planned.date && at(planned) <= at(now) ? planned : { ...now };
}

/** The days the box offers: Ended at… from the start day; all up to today. */
export function atDays(action: AtAction, it: { start: AnyPoint }, today: string): { min?: string; max: string } {
  return action === 'endedAt' && dayOf(it.start) ? { min: dayOf(it.start), max: today } : { max: today };
}

/** Why a picked day and time can't be saved, or null. */
export function atProblem(action: AtAction, it: { start: AnyPoint }, picked: DayTime, now: DayTime): string | null {
  if (!picked.date || !/^\d{1,2}:\d{2}$/.test(picked.hour)) return 'Pick a day and a time';
  if (at(picked) > at(now)) return 'That time hasn’t come yet';
  if (action === 'endedAt' && hasHour(it.start) && at(picked) < at({ date: dayOf(it.start), hour: String(it.start!.hour) })) return `That’s before it started (${it.start!.hour})`;
  return null;
}

/** 'H:MM' (the app's) ⇄ 'HH:MM' (a time input's). */
export const toInputTime = (h: string) => (h ? h.padStart(5, '0') : '');
export const fromInputTime = (v: string) => v.replace(/^0(\d):/, '$1:');
