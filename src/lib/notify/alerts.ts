// Plan notifications (Design §15.23, Hyoje 14 Dec 2026). Pure: no database.
//
// Set per plan on the form's 🔔 chip: "At the start" and / or "10 minutes before"; Off by
// default (Sleep and anything else left Off never notifies). A repeat carries its setting to
// the plans it makes (it is part of the rule's form).
//
// The server never scans plans for what is coming: each plan with a tick holds `plan.alertAt`,
// the moment its next notification is due, and the per-minute check asks only "anything with
// alertAt ≤ now?" on a small index. After one is sent, alertAt moves to the next (the start),
// then is cleared. `plan.sent` keeps what was sent, keyed by the start it was for, so moving
// a plan to a new time notifies again for the new time.
//
// Late rules: a start alert more than START_GRACE late is skipped, and a reminder is
// skipped once the start has passed — a notification never arrives long after it was useful.

export const BEFORE_MIN = 10;
export const START_GRACE_MS = 15 * 60_000;

export type NotifyKey = '' | 'start' | 'before' | 'both';
export type AlertKind = 'before' | 'start';

/** The form's value ('' | 'start' | 'before' | 'both'); anything else is ''. */
export function cleanNotify(v: unknown): NotifyKey {
  return v === 'start' || v === 'before' || v === 'both' ? v : '';
}

export const wants = (n: NotifyKey, k: AlertKind) => n === 'both' || n === k;

/** The chip's text. */
export function notifyLabel(n: NotifyKey): string {
  return n === 'both' ? 'Start · 10 min' : n === 'start' ? 'Start' : n === 'before' ? '10 min' : 'Off';
}

/** Two ticks → the stored value. */
export function notifyOf(start: boolean, before: boolean): NotifyKey {
  return start && before ? 'both' : start ? 'start' : before ? 'before' : '';
}

/** What was sent for this alert of this start: the key kept in plan.sent. */
export const sentKey = (k: AlertKind, startMs: number) => `${k}@${startMs}`;

export interface Due { kind: AlertKind; at: number }

/** A plan's alerts for one start, in time order (none without a time of day). */
export function alertsFor(notify: NotifyKey, startMs: number | null): Due[] {
  if (startMs == null || !notify) return [];
  const out: Due[] = [];
  if (wants(notify, 'before')) out.push({ kind: 'before', at: startMs - BEFORE_MIN * 60_000 });
  if (wants(notify, 'start')) out.push({ kind: 'start', at: startMs });
  return out;
}

/** Whether an alert can still be sent at `now` (the late rules above). */
export function stillUseful(a: Due, startMs: number, now: number): boolean {
  return a.kind === 'before' ? now < startMs : now - startMs <= START_GRACE_MS;
}

/** The next alertAt: the earliest alert not yet sent that is still useful; null = none. */
export function nextAlertAt(notify: NotifyKey, startMs: number | null, sent: string[], now: number): Date | null {
  if (startMs == null) return null;
  for (const a of alertsFor(notify, startMs)) {
    if (sent.includes(sentKey(a.kind, startMs))) continue;
    if (!stillUseful(a, startMs, now)) continue;
    return new Date(Math.max(a.at, 0));
  }
  return null;
}

/** What the per-minute check sends now for one plan, and the plan's new alertAt / sent. */
export function dueNow(notify: NotifyKey, startMs: number | null, sent: string[], now: number):
  { send: Due[]; sent: string[]; alertAt: Date | null } {
  if (startMs == null) return { send: [], sent, alertAt: null };
  const send: Due[] = [];
  const done = [...sent];
  for (const a of alertsFor(notify, startMs)) {
    const key = sentKey(a.kind, startMs);
    if (done.includes(key) || a.at > now) continue;
    done.push(key);                                   // sent, or skipped for good when late
    if (stillUseful(a, startMs, now)) send.push(a);
  }
  // Two due at once (the server missed the reminder until the start): only the start goes.
  const last = send.length > 1 ? [send[send.length - 1]] : send;
  // Only this start's keys are kept: an older time's keys mean nothing now.
  const kept = done.filter(k => k.endsWith(`@${startMs}`));
  return { send: last, sent: kept, alertAt: nextAlertAt(notify, startMs, kept, now) };
}

/** "07:00" from 'H:mm'. */
const hhmm = (h: string) => { const m = /^(\d{1,2}):(\d{2})/.exec(h || ''); return m ? `${m[1].padStart(2, '0')}:${m[2]}` : ''; };

/** The notification's words: title = the plan's name; "In 10 min · 07:00" / "Now · 07:00". */
export function alertText(kind: AlertKind, name: string, hour: string, startMs: number, now: number): { title: string; body: string } {
  const at = hhmm(hour);
  if (kind === 'start') return { title: name, body: at ? `Now · ${at}` : 'Now' };
  const mins = Math.max(1, Math.round((startMs - now) / 60_000));
  return { title: name, body: `In ${mins} min${at ? ` · ${at}` : ''}` };
}
