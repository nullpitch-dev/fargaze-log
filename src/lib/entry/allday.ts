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

export type PlanAction = 'startAllDay' | 'startedAllDay' | 'startNow' | 'doneAllDay' | 'doneNow' | 'startedAsPlanned';
export type RecordAction = 'endAllDay' | 'endedAsPlanned' | 'endedAtStart' | 'endNow';

/** A plan on Now: its main button and its long-press menu (in menu order), on `today`. */
export function planActions(it: { start: AnyPoint; plannedEnd?: AnyPoint }, today: string): { main: PlanAction; menu: PlanAction[] } {
  if (hasHour(it.start)) return { main: 'startNow', menu: ['doneNow', 'startedAsPlanned', 'startNow'] };
  if (!multiDayAllDay(it)) return { main: 'doneAllDay', menu: ['doneAllDay', 'doneNow', 'startNow'] };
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
  return { main: 'endNow', menu: [...(hasHour(pe) ? ['endedAsPlanned' as const] : []), 'endedAtStart', 'endNow'] };
}
