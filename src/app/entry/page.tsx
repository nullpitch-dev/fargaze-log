'use client';

// /entry — the entry app's home and the site's landing page (#71 step 2, Design §15.7;
// layout by Hyoje, 9 Nov 2026).
//   Presets · + New · Copy recent · Stamp
//   Stamps       times saved with one tap (+ a short note), waiting to become records:
//                End now; a tap opens New with its times; long press → Edit note / Delete
//   Coming up    today's plans (and earlier ones) not started: Start now; a tap opens the plan
//   In progress  open records started today, and last night's 수면: End now
//   Done         records that ended today
//   Ongoing      open records started before today: End now (folded)
// Tomorrow onwards is on the Calendar. After a save or a delete, a toast with Undo.
// Long press (Hyoje, 10 Nov): on Start now → Done now (starts and ends now: paying a bill);
// on any title → Copy to new entry.

import type { CalendarEvent } from '@/lib/calendar/calendar';
import { SideCalendar } from './_components/SideCalendar';
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useKeptRev, useKeptSearchParams, useShown } from '@/lib/kept/hooks';
import { localNow, zoneCodeFor, type ZoneRow } from '@/lib/entry/time';
import { DetailPanel, formatDuration, type LogEntry } from '@/app/_components/LogDetailPanel';
import { ActionSheet, useLongPress, type SheetAction } from './_components/LongPress';
import { readWithin, dropOutbox, fetchWithin, flushOutbox, getOutbox, isNoSignal, keepRefused, retryOutbox, listOutbox, onOutbox, outboxOn, putOutbox, updateOutbox, type OutboxItem } from '@/lib/offline/outbox';
import { newEntryId } from '@/lib/entry/forms';
import { atDays, atProblem, multiDayAllDay, planActions, plannedOver, recordActions, suggestAt, type AtAction, type DayTime, type PlanAction, type RecordAction } from '@/lib/entry/allday';
import { AtBox } from './_components/AtBox';
import { packAfterNow, packFound } from '@/lib/offline/save-pack';

interface Point { date: string; hour: string; timezone: string }
interface HerePt { date: string; hour: string; own: string }
interface Item { needsDetails?: boolean; plan?: boolean; id: string; activity: string; category: string; title: string; start: Point; end: Point; place: string; cross?: string; updatedAt: string; seconds?: number | null; repeat?: boolean; repeatId?: string | null; occurrence?: string | null; started?: boolean; plannedEnd?: { date: string; hour: string; timezone?: string } | null;
  /** (14 Dec) The points as the viewer's clock shows them (home.ts herePoint); `own` = the
   *  record's own time and zone when they differ ("18:00 KST"). Absent on items made on the
   *  phone (the device's zone is the viewer's). */
  here?: { start: HerePt | null; end: HerePt | null; plannedEnd: HerePt | null };
  /** changed on the phone, not sent yet (offline slice 3) */ local?: boolean;
  /** pressed with a signal, being sent now (22 Nov) */ sending?: boolean;
  /** (11 Dec) an edit made on the phone, not sent yet: shown as edited, still opens */ edited?: boolean;
  /** (5 Dec, §15.17) paused under an interruption, or sharing the time */
  standing?: { state: 'paused'; by: string; at: Point } | { state: 'shared'; with: string[] } | { state: 'background'; behind: string[] } }
interface Preset { id: string; name: string; order: number; time: { kind: 'open' | 'moment' | 'length'; minutes: number | null } }
interface Stamp { id: string; note: string; start: Point; end: Point; updatedAt: string; /** saved on the phone, not sent yet (offline) */ local?: boolean }
type CrossColour = 'green' | 'amber' | 'blue';
interface Home { today: string; stamps: Stamp[]; comingUp: Item[]; inProgress: Item[]; done: Item[]; ongoing: Item[]; recent: Item[]; presets: Preset[]; /** (17 Dec) absent in a copy saved before */ crossColours?: Record<CrossColour, string[]> & { plain?: string } }
interface Toast { text: string; undo?: () => Promise<string | null>; /** the button's word (default Undo) and what it says after */ action?: string; doneText?: string }

const btn = 'px-3 py-1.5 rounded text-sm border disabled:opacity-40 disabled:cursor-not-allowed';
const primary = `${btn} border-stone-800 bg-stone-800 text-white hover:bg-stone-700 dark:border-zinc-200 dark:bg-zinc-200 dark:text-zinc-900 dark:hover:bg-white`;
const secondary = `${btn} border-stone-300 text-stone-700 hover:bg-stone-50 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-800`;
const small = 'px-2 py-1 rounded text-xs border border-stone-300 text-stone-700 hover:bg-stone-50 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-800 disabled:opacity-40';
// Titles and borders that stand out more (Hyoje, 12 Nov).
const heading = 'text-xs font-semibold uppercase tracking-widest text-stone-700 dark:text-zinc-200';
/** (17 Dec, Hyoje) Cross activities in soft colours (which: the Names settings), so a wrong one
 *  is seen at a glance; the usual one stays plain. */
const CROSS_TINT: Record<CrossColour, string> = {
  green: 'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300',
  amber: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  blue: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300',
};
/** (19 Dec, Hyoje) Any other cross activity but the default (평시): its own tint, so none passes unseen. */
const CROSS_OTHER = 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300';
const planTag = 'shrink-0 self-center text-[10px] px-1.5 py-0.5 rounded bg-stone-100 dark:bg-zinc-800 text-stone-500 dark:text-zinc-400';
const card = 'bg-white dark:bg-zinc-900 border-[1.5px] sm:border border-stone-400 dark:border-zinc-500 rounded-lg';   // outer line only (1.5 px on a phone, 1 px on a computer, 13 Nov); rows keep their thin lines
/** Changed or saved on the phone, not sent yet (offline): a badge that stands out (Hyoje, 12 Nov). */
/** Pressed with a signal, still on its way (22 Nov): quiet, it lands in a moment. */
/** (5 Dec, §15.17) paused under an interruption / sharing the time: a quiet tag. */
const standingTag = 'mr-1.5 inline-block align-[1px] rounded px-1 py-px text-[10px] bg-stone-100 text-stone-500 dark:bg-zinc-800 dark:text-zinc-400';
const sendingTag = 'ml-1.5 inline-block align-[1px] text-[10px] text-stone-400 dark:text-zinc-500';
const onPhone = 'ml-1.5 inline-block align-[1px] rounded px-1 py-px text-[10px] font-semibold uppercase tracking-wide bg-amber-200 text-amber-900 dark:bg-amber-500/25 dark:text-amber-200';

/** Open or folded, kept on this device under `key`; open until folded (8 Dec). */
function useFold(key: string): [boolean, (v: boolean) => void] {
  const [open, setOpen] = useState(true);
  useEffect(() => { try { if (localStorage.getItem(key) === '0') setOpen(false); } catch { /* none */ } }, [key]);
  return [open, (v: boolean) => { setOpen(v); try { localStorage.setItem(key, v ? '1' : '0'); } catch { /* none */ } }];
}

/** A Now-page list that folds, with its count: STAMPS (2), COMING UP (3), DONE (5) (8 Dec). */
function Fold({ title, count, open, onOpen, children }: { title: string; count: number; open: boolean; onOpen: (v: boolean) => void; children: ReactNode }) {
  return (
    <details className="group" open={open} onToggle={e => { const o = (e.currentTarget as HTMLDetailsElement).open; if (o !== open) onOpen(o); }}>
      <summary className={`${heading} cursor-pointer list-none flex items-center gap-1 select-none`}>
        <span className="inline-block transition-transform group-open:rotate-90">›</span> {title} <span className="normal-case tracking-normal font-normal">({count})</span>
      </summary>
      <div className="mt-2">{children}</div>
    </details>
  );
}

/** Presets are deferred (Hyoje, 10 Nov): Copy recent covers the need for now. */
const PRESETS_ON = false;

const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function dayLabel(date: string, today: string): string {
  if (!date) return '';
  if (date === today) return 'Today';
  const [y, m, d] = date.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  const [ty, tm, td] = today.split('-').map(Number);
  const diff = Math.round((t.getTime() - Date.UTC(ty, tm - 1, td)) / 86_400_000);
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  return `${WD[t.getUTCDay()]} ${d} ${MO[m - 1]}${y !== ty ? ` ${y}` : ''}`;
}
/** (14 Dec) An item's points where the viewer is (as the Calendar shows them), else its own. */
const hereOf = (it: Item) => ({
  start: it.here?.start ?? { ...it.start, own: '' },
  end: it.here?.end ?? { ...it.end, own: '' },
  plannedEnd: it.here?.plannedEnd ?? (it.plannedEnd ? { date: it.plannedEnd.date, hour: it.plannedEnd.hour, own: '' } : null),
});
/** The day an item starts on where the viewer is. */
const startDay = (it: Item) => hereOf(it).start.date;
function when(it: Item, today: string, withDay = true, planned = true): string {
  const h = hereOf(it);
  const st = h.start;
  const s = st.hour ? st.hour : 'All day';
  // A plan has only a planned end (10 Nov): Coming up shows it as its end.
  const end = !h.end.date && !h.end.hour && planned && h.plannedEnd ? h.plannedEnd : h.end;
  const moment = end.hour === st.hour && (!end.date || end.date === st.date);
  const e = end.hour && !moment ? `–${end.date && end.date !== st.date ? `${dayLabel(end.date, today)} ` : ''}${end.hour}` : '';
  // Its own time and zone when that zone's clock differs: "9:00 (18:00 KST)".
  // "(1:30–2:00 KST)": the zone once when both ends share it.
  const zoneOf = (x: string) => x.split(' ')[1] ?? '';
  const ownEnd = end.hour && !moment && end.own ? end.own : '';
  const ownStart = ownEnd && zoneOf(ownEnd) === zoneOf(st.own) ? st.own.split(' ')[0] : st.own;
  const own = st.own ? ` (${ownStart}${ownEnd ? `–${ownEnd}` : ''})` : '';
  return `${withDay ? `${dayLabel(st.date, today)} · ` : ''}${s}${e}${own}`;
}
/** " · until 12:00" for something still going with a planned end (the day when it isn't the start's). */
const until = (it: Item, today: string) => {
  // (v4.50) Nothing to say when the planned end is only the start's own day. (14 Dec) Where the viewer is.
  const h = hereOf(it), pe = h.plannedEnd, sd = h.start.date;
  return pe && (pe.hour || (pe.date && pe.date !== sd))
    ? ` · until ${pe.date && pe.date !== sd ? `${dayLabel(pe.date, today)}${pe.hour ? ' ' : ''}` : ''}${pe.hour}${pe.own ? ` (${pe.own})` : ''}`
    : '';
};
const name = (it: Item) => (it.title ? `${it.activity} · ${it.title}` : it.activity);

async function call(url: string, method: string, body?: unknown): Promise<{ ok: boolean; b: any }> {
  // A time limit (24 Nov): wifi that goes nowhere used to hold Stamp and the buttons for long.
  const r = await fetchWithin(url, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }, 8000);
  const b = await r.json().catch(() => ({}));
  return { ok: r.ok, b };
}


const NO_POINT: Point = { date: '', hour: '', timezone: '' };

/** Offline slice 3: Today as it will be once the buttons pressed with no signal are sent —
 *  a started plan is In progress, an ended record is Done. A refused one shows as it was. */
function withOutbox(h: Home, ob: OutboxItem[], sending: Set<string> = new Set()): Home {
  const acts = ob.filter(x => x.kind === 'action' && x.state === 'waiting' && x.meta);
  if (!acts.length) return h;
  let comingUp = [...h.comingUp], inProgress = [...h.inProgress], done = [...h.done], ongoing = [...h.ongoing];
  for (const a of acts) {
    const m = a.meta!;
    if (m.op === 'end') {
      const from = [...inProgress, ...ongoing].find(x => x.id === m.target) ?? m.item;
      inProgress = inProgress.filter(x => x.id !== m.target);
      ongoing = ongoing.filter(x => x.id !== m.target);
      done = done.filter(x => x.id !== m.target);
      if (from) done = [{ ...from, end: m.at, seconds: null, local: true, sending: sending.has(a.id) }, ...done];
      continue;
    }
    const plan: Item | undefined = comingUp.find(x => x.id === m.target) ?? m.item;
    comingUp = comingUp.filter(x => x.id !== m.target);
    if (!plan || !m.recordId || [...inProgress, ...done].some(x => x.id === m.recordId)) continue;
    const start = m.op === 'onTime' ? plan.start : m.at;
    // Done (an all-day plan, 29 Nov): ends at its planned end, else at its start.
    const finished = m.op === 'done'
      ? (plan.plannedEnd && (plan.plannedEnd.date || plan.plannedEnd.hour) ? { ...plan.plannedEnd, timezone: plan.plannedEnd.timezone ?? '' } : start)
      : m.op === 'nowDone' ? start : NO_POINT;
    // (14 Dec) The plan's points where the viewer is still hold for "on time" and Done; a time
    // taken now on the phone is already the viewer's clock.
    const ph = plan.here;
    const here = ph && (m.op === 'onTime' || m.op === 'done')
      ? { start: ph.start, end: m.op === 'done' ? (ph.plannedEnd ?? ph.start) : null, plannedEnd: ph.plannedEnd }
      : undefined;
    const rec: Item = { ...plan, here, id: m.recordId, start, end: finished, updatedAt: '', started: true, local: true, sending: sending.has(a.id) };
    if (m.op === 'nowDone' || m.op === 'done') done = [rec, ...done]; else inProgress = [rec, ...inProgress];
  }
  // Done by start time, newest first (13 Nov), the phone's rows included — by the viewer's
  // clock (14 Dec), which puts every zone on one scale.
  const k = (p: { date: string; hour: string }) => `${p.date} ${(p.hour || '0:00').padStart(5, '0')}`;
  done.sort((a, b) => k(hereOf(b).start).localeCompare(k(hereOf(a).start)));
  return { ...h, comingUp, inProgress, done, ongoing };
}

/** (11 Dec, §15.20) Now as it will be once the edits saved on the phone are sent: the row shows
 *  the new name, times and place with "On phone"; an end typed into a running record moves it
 *  to Done. A refused edit shows the item as it was (the reason is in Waiting to send). */
function withEdits(h: Home, ob: OutboxItem[]): Home {
  const edits = new Map(ob.filter(x => x.kind === 'edit' && x.state === 'waiting' && x.edit).map(x => [`${x.edit!.plan ? 'p' : 'r'}${x.edit!.target}`, x]));
  if (!edits.size) return h;
  const pt = (p: any): Point => ({ date: p?.date ?? '', hour: p?.hour ?? '', timezone: p?.timezone ?? '' });
  const patch = (it: Item, plan: boolean): Item => {
    const x = edits.get(`${plan ? 'p' : 'r'}${it.id}`);
    if (!x) return it;
    const f = x.body.form;
    // The edit's own times (the viewer's view of them comes with the next Now from the server).
    return { ...it, here: undefined, activity: f.activity?.name ?? it.activity, title: f.activity?.title ?? it.title, start: pt(f.start), end: pt(f.end),
      place: f.location?.activity ?? it.place, cross: f.activity?.crossActivity ?? it.cross, plannedEnd: f.plannedEnd ? pt(f.plannedEnd) : it.plannedEnd, seconds: null, edited: true };
  };
  const comingUp = h.comingUp.map(it => patch(it, true));
  const running = [...h.inProgress, ...h.ongoing].map(it => patch(it, false));
  const ended = running.filter(it => it.edited && it.end.hour);
  const gone = new Set(ended.map(x => x.id));
  return { ...h, comingUp, inProgress: h.inProgress.map(it => patch(it, false)).filter(x => !gone.has(x.id)),
    ongoing: h.ongoing.map(it => patch(it, false)).filter(x => !gone.has(x.id)), done: [...ended, ...h.done.map(it => patch(it, false))] };
}

/** A refused press that something else has settled since (Hyoje, 26 Nov: End now was refused
 *  — Foods missing — then the record was filled in and ended on its form, yet the refused
 *  press stayed in Waiting to send): an End for a record no longer open, a Start for a plan no
 *  longer in Coming up. Only refused ones, and only from a fresh Today (not the saved copy):
 *  a press still waiting to be sent is kept. */
function dropSettled(h: Home) {
  try {
    const open = new Set([...(h.inProgress ?? []), ...(h.ongoing ?? [])].map(x => x.id));
    const plans = new Set((h.comingUp ?? []).map(x => x.id));
    for (const x of listOutbox()) {
      if (x.kind !== 'action' || x.state !== 'refused' || !x.meta) continue;
      const settled = x.meta.op === 'end' ? !open.has(x.meta.target) : !plans.has(x.meta.target);
      if (settled) dropOutbox(x.id);
    }
  } catch { /* no storage: nothing kept */ }
}

/* Offline copies of what Now shows (§15.21, 11 Dec incident): ONE pack per Now that changed,
 * fetched and saved by the page (src/lib/offline/save-pack.ts). The per-item warm-ups through
 * the service worker (warmItems / warmChanged / warmFound, up to 3 requests per item) are gone. */

/** How long Start / End wait for an answer before the phone keeps them (22 Nov). */
const SEND_WAIT = 6000;

const NO_SIGNAL = 'No signal: this needs one — Start, End, + New, Copy and Stamp work without';

function EntryHome() {
  const router = useRouter();
  const params = useKeptSearchParams();   // held while hidden (kept pages, §15.24)
  const shown = useShown();
  const rev = useKeptRev();
  const shownRef = useRef(shown);
  useEffect(() => { shownRef.current = shown; }, [shown]);
  const [data, setData] = useState<Home | null>(null);
  const [zones, setZones] = useState<ZoneRow[] | null>(null);
  // (§15.21) Read inside load through a ref: with zones in load's dependencies, the zones
  // arriving made a new load and the effect below sent home a second time on every Now.
  const zonesRef = useRef<ZoneRow[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [copyOpen, setCopyOpen] = useState(false);
  const [copyQ, setCopyQ] = useState('');
  const [editPresets, setEditPresets] = useState(false);
  const [found, setFound] = useState<Item[] | null>(null);
  const [pane, setPane] = useState<LogEntry | null>(null);
  const [menu, setMenu] = useState<{ title: string; actions: SheetAction[] } | null>(null);
  const closeMenu = useCallback(() => setMenu(null), []);
  // (§15.29) Started at… / Done at… / Ended at…: the box for a picked day and time.
  const [atBox, setAtBox] = useState<{ action: AtAction; it: Item } | null>(null);
  const closeAtBox = useCallback(() => setAtBox(null), []);
  const press = useLongPress();
  // The note being typed on a stamp (a new stamp opens it at once; Hyoje 10 Nov).
  const [noteFor, setNoteFor] = useState<string | null>(null);
  const [noteText, setNoteText] = useState('');

  // The side calendar (22 Nov): open or not, remembered on this device; it covers Today on
  // a narrow screen (the Fold's outer screen) and sits beside it otherwise.
  const [side, setSide] = useState(false);
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    // Reopened by itself only where it doesn't cover Today.
    try { setSide(localStorage.getItem('fg-side-calendar') === '1' && !mq.matches); } catch { /* none */ }
    const on = () => setNarrow(mq.matches);
    on(); mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  // Stamps, Coming up and Done open or folded (8 Dec), each remembered on this device.
  const [doneOpen, setDoneOpen] = useFold('fg-done-open');
  const [comingOpen, setComingOpen] = useFold('fg-coming-open');
  const [stampsOpen, setStampsOpen] = useFold('fg-stamps-open');
  // A new stamp opens its note box: unfold Stamps so it can be seen.
  useEffect(() => { if (noteFor) setStampsOpen(true); }, [noteFor]);   // eslint-disable-line react-hooks/exhaustive-deps
  const showSide = (v: boolean) => { setSide(v); try { localStorage.setItem('fg-side-calendar', v ? '1' : '0'); } catch { /* none */ } };
  /** A record or plan on the side calendar: the same pane as Done's. */
  const openEvent = (e: CalendarEvent) => {
    fetch(`/api/calendar/record?id=${encodeURIComponent(e.id)}${e.plan ? '&plan=1' : ''}`)
      .then(r => r.json()).then(d => { if (!d.error) setPane(d); else setToast({ text: d.error }); })
      .catch(err => setToast({ text: isNoSignal(err) ? 'No signal: the record opens once there is one' : String(err?.message ?? err) }));
  };

  // The outbox (#71 step 3): entries and stamps saved on the phone with no signal.
  const [outbox, setOutbox] = useState<OutboxItem[]>([]);
  useEffect(() => { setOutbox(listOutbox()); return onOutbox(() => setOutbox(listOutbox())); }, []);

  /** Done: a tap opens the record pane (Edit is in it), like the Calendar (Hyoje, 10 Nov). */
  async function openPane(id: string) {
    try {
      const r = await readWithin(`/api/records/${id}?view=1`, 8000);   // never waits for good (11 Dec fix)
      const b = await r.json().catch(() => ({}));
      if (r.ok && b.entry) setPane(b.entry); else setToast({ text: b.error ?? 'Could not open the record' });
    } catch (e) {
      setToast({ text: isNoSignal(e) ? 'No signal: the record opens once there is one' : String((e as any)?.message ?? e) });
    }
  }
  const iana = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/London', []);

  /** When the Home shown was saved, if it came from the phone's copy (offline). */
  const [savedAt, setSavedAt] = useState<number | null>(null);
  // The saved copy is shown at once, and the network asked again straight away (24 Nov: at
  // home on strong wifi the banner said "no signal" — the server was only slow to wake). The
  // banner shows only once that second ask fails too; meanwhile a quiet "Updating…".
  const [checking, setChecking] = useState(false);
  const loadRef = useRef<((fresh?: boolean) => Promise<void>) | null>(null);
  // Sent, but the Home shown since is the phone's saved copy, from before (29 Nov: on a slow
  // signal End now went Done → In progress → Done: the send worked, then the reload took too
  // long and the service worker answered with the copy saved earlier, where the record was
  // still going). Kept over Home until a fresh one arrives.
  const lastSaved = useRef(false);
  const [sentWait, setSentWait] = useState<OutboxItem[]>([]);
  const load = useCallback(async (fresh = false) => {
    try {
      if (fresh) setChecking(true);
      const [h, z] = await Promise.all([
        fresh
          ? fetchWithin(`/api/entry/home?tz=${encodeURIComponent(iana)}`, { cache: 'no-store', headers: { 'X-FG-Fresh': '1' } }, 25000)
          : fetch(`/api/entry/home?tz=${encodeURIComponent(iana)}`, { cache: 'no-store' }),
        zonesRef.current ? Promise.resolve(null) : fetch('/api/entry/rules'),
      ]);
      const hb = await h.json().catch(() => ({}));
      if (!h.ok) throw new Error(hb.error ?? `HTTP ${h.status}`);
      if (z) { const zb = await z.json().catch(() => ({})); if (z.ok) { zonesRef.current = zb.zones ?? []; setZones(zonesRef.current); } }
      // Offline (#71 step 3): the service worker answered with the copy it saved last.
      const saved = h.headers.get('x-offline-from-cache') ? Number(h.headers.get('x-offline-saved')) : 0;
      setSavedAt(saved || null);
      lastSaved.current = !!saved;
      setData(hb); setError('');
      if (!saved) { packAfterNow(hb); dropSettled(hb); setChecking(false); setSentWait([]); }
      else if (!fresh && navigator.onLine !== false) void loadRef.current?.(true);
      else setChecking(false);
    } catch (e: any) {
      setChecking(false);
      if (fresh) return;   // the saved copy stays, now with the banner
      setError(navigator.onLine === false ? 'No signal, and Home hasn’t been saved on this phone yet.' : String(e.message ?? e));
    }
  }, [iana]);
  useEffect(() => { loadRef.current = load; }, [load]);
  useEffect(() => { load(); }, [load]);
  // Kept pages (§15.24): Now reloads every time it comes back on screen.
  useEffect(() => { if (rev) load(); }, [rev]);   // eslint-disable-line react-hooks/exhaustive-deps

  // Sent from the outbox: Home again, and a word on how it went.
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent).detail as { sent: number; refused: number };
      setToast({ text: [d.sent ? `${d.sent} sent` : '', d.refused ? `${d.refused} not saved — see Waiting to send` : ''].filter(Boolean).join(' · ') });
      if (shownRef.current) load();   // hidden: it reloads when it comes back
    };
    window.addEventListener('fg-outbox-sent', on);
    return () => window.removeEventListener('fg-outbox-sent', on);
  }, [load]);

  // Kept pages (§15.24): the Copy recent list is a one-off pick — closed and its search
  // cleared when Now is left (Hyoje, 16 Dec: after a copy it was still open on return).
  useEffect(() => { if (!shown) { setCopyOpen(false); setCopyQ(''); } }, [shown]);

  // Copy recent: typing searches every record (all years), not only the latest.
  useEffect(() => {
    const q = copyQ.trim();
    if (!q) { setFound(null); return; }
    let live = true;
    const t = setTimeout(async () => {
      const r = await fetch(`/api/entry/recent?q=${encodeURIComponent(q)}`, { cache: 'no-store' });
      const b = await r.json().catch(() => ({}));
      if (live && r.ok) { setFound(b.recent ?? []); packFound(b.recent ?? []); }
    }, 300);
    return () => { live = false; clearTimeout(t); };
  }, [copyQ]);

  // A toast for what the form just did (?saved=record|plan&id=…, ?deleted=<plan id>).
  // Shown once per address (Hyoje, 17 Dec: with kept pages, coming back to Now showed it again).
  const toastDone = useRef('');
  useEffect(() => {
    const saved = params.get('saved'), id = params.get('id'), deleted = params.get('deleted'), queued = params.get('queued');
    if (!saved && !deleted && !queued) return;
    if (toastDone.current === params.toString()) return;
    toastDone.current = params.toString();
    if (queued) {
      setToast({ text: 'Saved on the phone — it is sent once there is a signal' });
    } else if (deleted && params.get('from') === 'repeat') {
      setToast({ text: 'Repeating plans deleted' });     // no Undo for a repeat (24 Nov)
    } else if (deleted) {
      setToast({ text: 'Plan deleted', undo: async () => { const r = await call(`/api/entry/plans/${deleted}/restore`, 'POST'); return r.ok ? null : r.b.error ?? 'Undo failed'; } });
    } else if (id) {
      const from = params.get('from'), fromPlan = from === 'plan' || from === 'moved' || from === 'repeat' || from === 'repeatfail';
      setToast({
        text: from === 'repeat' ? 'Repeat saved — its plans are in Coming up'
          : from === 'repeatfail' ? `Saved — but not the repeat: ${params.get('why') ?? 'it failed'}. Try it again from one of the plans.`
          : from === 'moved' ? 'Moved back to Coming up' : saved === 'plan' ? (fromPlan ? 'Plan saved' : 'Saved as a plan') : 'Saved',
        undo: fromPlan ? undefined : async () => { const r = await call(`/api/entry/records/${id}`, 'DELETE'); return r.ok ? null : r.b.error ?? 'Undo failed'; },
      });
    }
    // Just tidy the address: a router call would ask the server again, and with no signal
    // that turns into a second full load (#71 step 3).
    window.history.replaceState(window.history.state, '', '/entry');
  }, [params]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 8000);
    return () => clearTimeout(t);
  }, [toast]);

  const nowPoint = (): Point => {
    const l = localNow(iana);
    return { ...l, timezone: (zones && zoneCodeFor(iana, l.date, l.hour, zones)) || '' };
  };

  /** A button's call; `offline` = what to do with no signal instead (slice 3: queue it). */
  async function act(key: string, fn: () => Promise<{ ok: boolean; b: any }>, done: Toast | ((b: any) => Toast), offline?: () => void) {
    if (offline && outboxOn() && navigator.onLine === false) { offline(); return; }
    setBusy(key);
    try {
      const r = await fn();
      if (!r.ok) {
        setToast({ text: [r.b.error ?? 'Failed', ...(r.b.problems ?? [])].join(' — ') });
        return;
      }
      setToast(typeof done === 'function' ? done(r.b) : done);
      await load();
    } catch (e) {
      if (offline && outboxOn() && isNoSignal(e)) { offline(); return; }
      setToast({ text: isNoSignal(e) ? NO_SIGNAL : String((e as any)?.message ?? e) });
    } finally {
      setBusy(null);
    }
  }

  /** Queue a button pressed with no signal (slice 3). The time is the press's, not the send's. */
  function queueAction(it: Item, op: 'start' | 'onTime' | 'nowDone' | 'done' | 'end', at: Point, url: string, body: any, label: string, recordId?: string) {
    putOutbox({
      id: newEntryId(), kind: 'action', url, method: 'POST', body,
      label: `${label} · ${name(it)}`, when: `${(at.date || it.start.date)} ${at.hour || it.start.hour}`.trim(),
      meta: { op, target: it.id, recordId, at, item: it },
    });
    setToast({ text: `${label} — saved on the phone, sent once there is a signal` });
  }
  // Start / End at once (Hyoje, 22 Nov: changing a status was too slow). The press shows
  // straight away — the same way as a press with no signal (withOutbox) — and is sent in
  // the background; Home reloads quietly after. No answer within SEND_WAIT → it goes to the
  // phone's queue under the same record ID (sending twice can't make two records).
  // A refusal puts it back and says why.
  const [pending, setPending] = useState<OutboxItem[]>([]);
  const inFlight = useRef(new Map<string, Promise<'sent' | 'queued' | 'failed'>>());   // by record ID
  async function fly(it: Item, op: 'start' | 'onTime' | 'nowDone' | 'done' | 'end', at: Point, url: string, body: any, label: string, done: Toast, recordId?: string): Promise<'sent' | 'queued' | 'failed'> {
    const item: OutboxItem = {
      id: newEntryId(), kind: 'action', url, method: 'POST', body, state: 'waiting', at: Date.now(),
      label: `${label} · ${name(it)}`, when: `${(at.date || it.start.date)} ${at.hour || it.start.hour}`.trim(),
      meta: { op, target: it.id, recordId, at, item: it },
    };
    const queue = () => { putOutbox(op === 'end' ? { ...item, body: { ...body, updatedAt: 'phone' } } : item); setToast({ text: `${label} — saved on the phone, sent once there is a signal` }); };
    if (outboxOn() && navigator.onLine === false) { queue(); return 'queued'; }
    setPending(xs => [...xs, item]);
    setToast(done);
    const drop = () => setPending(xs => xs.filter(x => x.id !== item.id));
    try {
      const r = await fetchWithin(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }, SEND_WAIT);
      const b = await r.json().catch(() => ({}));
      if (!r.ok) {
        drop();
        const why = [b.error ?? 'Failed', ...(b.problems ?? [])].join(' — ');
        // Kept with its time in Waiting to send (Hyoje, 22 Nov: pressed Start and drove home).
        if (outboxOn() && r.status < 500) { keepRefused(item, b.error ?? `HTTP ${r.status}`, b.problems ?? []); setToast({ text: `${label} not saved — kept in Waiting to send. ${why}` }); }
        else setToast({ text: why });
        load(); return 'failed';
      }
      // A one-tap start interrupts what was running (5 Dec, §15.17): Share instead, within the toast.
      if (Array.isArray(b.interrupted) && b.interrupted.length && b.recordId) {
        const rid = String(b.recordId);
        setToast({
          text: `${name(it)} — interrupting ${b.interrupted.map((w: any) => w.name).join(' + ')}`,
          action: 'Share instead', doneText: `${name(it)} shares the time`,
          undo: async () => { const x = await call('/api/entry/overlaps', 'PUT', { set: [{ id: rid, overlap: 'share' }] }); return x.ok ? null : x.b.error ?? 'Failed'; },
        });
      }
      // Ended, but details are still to come (29 Nov): it stays in In progress to be filled in.
      if (b.needsDetails) setToast({ text: `${label} — ${name(it)} needs details: tap it to fill them in` });
      // The new Home first, then the stand-in goes — unless that Home was the saved copy.
      load().finally(() => { if (lastSaved.current) setSentWait(xs => [...xs, item]); drop(); });
      return 'sent';
    } catch (e) {
      drop();
      if (outboxOn() && isNoSignal(e)) { queue(); return 'queued'; }
      setToast({ text: isNoSignal(e) ? NO_SIGNAL : String((e as any)?.message ?? e) });
      return 'failed';
    }
  }
  /** A plan happens. The phone names the record, so End now can follow before it is sent. */
  function confirm(it: Item, how: 'now' | 'onTime' | 'nowDone' | 'done' | 'allDay', label: string, done: Toast, picked?: Point) {
    // Start (all day), §15.28: today's date where the viewer is, no time. `picked` (§15.29):
    // Started at… / Done at… send a picked time the way Start now / Done now send now.
    const at = how === 'onTime' || how === 'done' ? it.start : how === 'allDay' ? { ...nowPoint(), hour: '' } : picked ?? nowPoint();
    const op = how === 'now' || how === 'allDay' ? 'start' : how;
    const recordId = newEntryId();
    const body = { updatedAt: it.updatedAt, how, ...(how === 'onTime' || how === 'done' ? {} : { now: at }), recordId };
    const p = fly(it, op, at, `/api/entry/plans/${it.id}/confirm`, body, label, done, recordId);
    inFlight.current.set(recordId, p);
    p.finally(() => inFlight.current.delete(recordId));
  }
  /** End a record; one started on the phone (not sent yet) always waits behind its start. */
  function end(it: Item, at: Point, label: string, done: Toast) {
    const url = `/api/entry/records/${it.id}/end`;
    const body = { end: at, updatedAt: it.local ? '' : it.updatedAt };
    if (it.local) {
      const start = inFlight.current.get(it.id);
      // Its start is still being sent: end it after that (queued too if the start was).
      if (start) {
        // Shown as ended at once; sent (or queued) once its start is settled.
        const wait: OutboxItem = { id: newEntryId(), kind: 'action', url, method: 'POST', body, state: 'waiting', at: Date.now(), label, when: '', meta: { op: 'end', target: it.id, at, item: it } };
        setPending(xs => [...xs, wait]);
        void start.then(how => {
          setPending(xs => xs.filter(x => x.id !== wait.id));
          if (how === 'sent') void fly({ ...it, local: false }, 'end', at, url, { ...body, updatedAt: 'phone' }, label, done);
          else if (how === 'queued' && outboxOn()) queueAction(it, 'end', at, url, body, label);
        });
        return;
      }
      if (outboxOn()) queueAction(it, 'end', at, url, body, label);
      return;
    }
    void fly(it, 'end', at, url, body, label, done);
  }

  // The waiting list says only Started or Ended (Hyoje, 12 Nov); the kind still travels.
  const startNow = (it: Item) => confirm(it, 'now', 'Started', { text: `${it.activity} started` });
  /** §15.29: Started at… / Done at… / Ended at… — the picked day and time in the viewer's zone,
   *  sent as Start now / Done now / End now send now (same requests, queued the same way). */
  function saveAt(action: AtAction, it: Item, p: DayTime) {
    const today = localNow(iana).date;
    const pt: Point = { ...p, timezone: (zones && zoneCodeFor(iana, p.date, p.hour, zones)) || nowPoint().timezone };
    const when = `${p.date === today ? '' : `${dayLabel(p.date, today)} `}${p.hour}`;
    if (action === 'startedAt') confirm(it, 'now', 'Started', { text: `${it.activity} started at ${when}` }, pt);
    else if (action === 'doneAt') confirm(it, 'nowDone', 'Ended', { text: `${it.activity} done at ${when}` }, pt);
    else end(it, pt, 'Ended', { text: `${it.activity} ended at ${when}` });
  }
  const startOnTime = (it: Item) => confirm(it, 'onTime', 'Started', { text: it.start.hour ? `${it.activity} started at ${it.start.hour}` : `${it.activity} started on ${dayLabel(it.start.date, localNow(iana).date)}` });
  // A multi-day all-day plan (§15.28, Hyoje 18 Dec): started today, all day; End (all day) later.
  const startAllDay = (it: Item) => confirm(it, 'allDay', 'Started', { text: `${it.activity} started (all day)` });
  const deletePlan = (it: Item) => act(`x${it.id}`, () => call(`/api/entry/plans/${it.id}`, 'DELETE', { updatedAt: it.updatedAt }), {
    text: 'Plan deleted',
    undo: async () => { const r = await call(`/api/entry/plans/${it.id}/restore`, 'POST'); return r.ok ? null : r.b.error ?? 'Undo failed'; },
  });
  // A repeating plan (25 Nov): the following ones or all of them, as on the plan's form. Needs a
  // signal; no Undo (the plans are made again only by the repeat).
  const deleteRepeating = (it: Item, scope: 'following' | 'all') => act(`x${it.id}`,
    () => call(`/api/entry/repeats/${it.repeatId}`, 'DELETE', { scope, at: it.occurrence, planId: it.id, updatedAt: it.updatedAt }),
    { text: scope === 'all' ? 'All its plans deleted' : 'This and following plans deleted' });
  // A record goes to the trash, as on the edit page. One from the sheet also waits on
  // Record changes until its row is deleted there.
  const deleteRecord = (it: Item) => act(`x${it.id}`, () => call(`/api/records/${it.id}`, 'DELETE', { updatedAt: it.updatedAt }), b => ({
    text: 'Record deleted',
    undo: async () => { const r = await call(`/api/admin/changes/${b.changeId}/undo`, 'POST'); return r.ok ? null : r.b.error ?? 'Undo failed'; },
  }));
  const doneNow = (it: Item) => confirm(it, 'nowDone', 'Ended', { text: `${it.activity} done` });
  // An all-day plan (Hyoje, 29 Nov): Done makes it an all-day record on its own day.
  const doneAllDay = (it: Item) => confirm(it, 'done', 'Done', { text: `${it.activity} done (all day)` });
  // Stamps.
  // (3 Dec) The phone makes the stamp's ID before the first try, and the phone copy keeps it:
  // with a weak signal the first try can reach the server and still run out of time here, and
  // a new ID then made a second stamp (two "Stamp · since 16:42"). The server returns the
  // stamp it already has for an ID it has seen.
  /** A stamp saved on the phone (no signal): sent later under its own ID. */
  function stampLocal(start: Point, id: string) {
    putOutbox({ id, kind: 'stamp', url: '/api/entry/stamps', method: 'POST', body: { id, start, note: '' }, label: 'Stamp', when: `${start.date} ${start.hour}` });
    setNoteFor(id); setNoteText('');
    setToast({ text: `Stamped ${start.hour} on the phone`, undo: async () => { dropOutbox(id); return null; } });
  }
  async function stamp() {
    const start = nowPoint(), id = newEntryId();
    if (outboxOn() && navigator.onLine === false) { stampLocal(start, id); return; }
    setBusy('stamp');
    try {
      let r: { ok: boolean; b: any };
      try { r = await call('/api/entry/stamps', 'POST', { start, id }); }
      catch (e) { if (outboxOn() && isNoSignal(e)) { stampLocal(start, id); return; } throw e; }
      if (!r.ok) { setToast({ text: r.b.error ?? 'Stamp failed' }); return; }
      const s: Stamp = r.b.stamp;
      setData(d => d ? { ...d, stamps: [s, ...(d.stamps ?? [])] } : d);
      setNoteFor(s.id); setNoteText('');
      setToast({ text: `Stamped ${s.start.hour}`, undo: async () => { const x = await call(`/api/entry/stamps/${s.id}`, 'DELETE'); return x.ok ? null : x.b.error ?? 'Undo failed'; } });
    } finally { setBusy(null); }
  }
  // (3 Dec) A note or an End on a stamp. Whether the stamp is still on the phone is asked at
  // the moment of saving, not from the list the note box was opened from: the phone copy is
  // sent within seconds of the stamp, and a note written into a copy already sent was lost.
  // A change the server can't be reached for waits on the phone as its own PUT (shown on the
  // stamp meanwhile), instead of showing for now and being gone after the next reload.
  async function changeStamp(s: Stamp, change: { note?: string; end?: Point }, done: string) {
    const kept = getOutbox(s.id);
    if (kept && kept.state === 'waiting' && kept.kind === 'stamp') {
      updateOutbox(s.id, x => ({ ...x, body: { ...x.body, ...change } }));
      if (done) setToast({ text: `${done} (on the phone)` });
      return;
    }
    setData(d => d ? { ...d, stamps: d.stamps.map(x => x.id === s.id ? { ...x, ...change } : x) } : d);
    const queue = () => {
      const key = `${change.end ? 'end' : 'note'}-${s.id}`;
      const prev = getOutbox(key);
      putOutbox({ id: key, kind: 'action', url: `/api/entry/stamps/${s.id}`, method: 'PUT', body: { ...(prev?.body ?? {}), ...change },
        label: change.end ? 'Stamp ended' : `Stamp note: ${change.note || '(none)'}`, when: `${s.start.date} ${s.start.hour}` });
      setToast({ text: `${done || 'Note saved'} (on the phone)` });
    };
    try {
      const r = await call(`/api/entry/stamps/${s.id}`, 'PUT', change);
      if (!r.ok) { setToast({ text: r.b.error ?? 'Could not save it' }); await load(); return; }
      if (done) setToast({ text: done });
    } catch (e) {
      if (outboxOn() && isNoSignal(e)) { queue(); return; }
      setToast({ text: isNoSignal(e) ? NO_SIGNAL : String((e as any)?.message ?? e) });
      await load();
    }
  }
  async function saveNote(s: Stamp) {
    setNoteFor(null);
    const text = noteText.trim();
    if (text === s.note) return;
    await changeStamp(s, { note: text }, '');
  }
  const endStamp = (s: Stamp) => changeStamp(s, { end: nowPoint() }, 'Stamp ended');
  const deleteStamp = (s: Stamp) => getOutbox(s.id)?.kind === 'stamp'
    ? (() => { const keep = listOutbox().find(x => x.id === s.id); dropOutbox(s.id); setToast({ text: 'Stamp deleted', undo: async () => { if (keep) putOutbox(keep); return null; } }); })()
    : act(`x${s.id}`, () => call(`/api/entry/stamps/${s.id}`, 'DELETE'), b => (dropOutbox(`note-${s.id}`), dropOutbox(`end-${s.id}`), {
    text: 'Stamp deleted',
    undo: async () => { const x = await call('/api/entry/stamps', 'POST', { restore: b.stamp }); return x.ok ? null : x.b.error ?? 'Undo failed'; },
  }));

  const endPlanned = (it: Item) => end(it, { date: it.plannedEnd!.date, hour: it.plannedEnd!.hour, timezone: it.plannedEnd!.timezone || it.start.timezone }, 'Ended', { text: `${it.activity} ended as planned` });
  const endNow = (it: Item) => end(it, nowPoint(), 'Ended', { text: `${it.activity} ended` });
  /** §15.28: a record started all day ends today, all day (no time). */
  const endAllDay = (it: Item) => end(it, { ...nowPoint(), hour: '' }, 'Ended', { text: `${it.activity} ended (all day)` });
  /** No duration: ends at its own start (a thing done in a moment, recorded afterwards). */
  const endWhenPaused = (it: Item) => { if (it.standing?.state === 'paused') end(it, it.standing.at, 'Ended', { text: `${it.activity} ended at ${it.standing.at.hour}, when ${it.standing.by} began` }); };
  const endAtStart = (it: Item) => end(it, { date: it.start.date, hour: it.start.hour, timezone: it.start.timezone }, 'Ended', { text: `${it.activity} ended at its start` });

  async function undoToast() {
    if (!toast?.undo) return;
    const err = await toast.undo();
    setToast(err ? { text: err } : { text: toast.doneText ?? 'Undone' });
    await load();
  }

  // Presets: order, rename, delete.
  async function movePreset(i: number, by: number) {
    if (!data) return;
    const list = [...data.presets];
    const j = i + by;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    setData({ ...data, presets: list });
    await call('/api/entry/presets', 'PUT', { ids: list.map(p => p.id) });
  }
  async function renamePreset(p: Preset) {
    const n = window.prompt('Preset name', p.name)?.trim();
    if (!n || n === p.name) return;
    const r = await call(`/api/entry/presets/${p.id}`, 'PUT', { name: n });
    if (!r.ok) setToast({ text: r.b.error ?? 'Rename failed' });
    await load();
  }
  async function deletePreset(p: Preset) {
    if (!window.confirm(`Delete the preset “${p.name}”? Records made with it stay.`)) return;
    await call(`/api/entry/presets/${p.id}`, 'DELETE');
    await load();
  }

  if (error) {
    return (
      <div className="px-4 py-8 max-w-3xl mx-auto w-full">
        <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
        <button onClick={() => load()} className={`${secondary} mt-3`}>Try again</button>
      </div>
    );
  }
  if (!data) return <div className="px-4 py-8 max-w-3xl mx-auto w-full text-sm text-stone-500 dark:text-zinc-400">Loading…</div>;

  const today = data.today;
  // Offline (#71 step 3): stamps still on the phone first; a stamp a waiting entry was made
  // from is used already.
  const usedStamps = new Set(outbox.filter(x => x.kind === 'entry' && x.body?.stampId).map(x => x.body.stampId));
  // A note / End waiting to be sent (3 Dec) shows on its stamp.
  const waitingChange = (st: Stamp): Stamp => {
    const ch = outbox.filter(x => x.kind === 'action' && x.method === 'PUT' && x.url === `/api/entry/stamps/${st.id}`);
    return ch.length ? ch.reduce((a, x) => ({ ...a, ...x.body, local: true }), st) : st;
  };
  const stamps: Stamp[] = [
    ...outbox.filter(x => x.kind === 'stamp').map(x => ({ id: x.id, note: x.body.note ?? '', start: x.body.start, end: x.body.end ?? { date: '', hour: '', timezone: '' }, updatedAt: '', local: true })).reverse(),
    ...(data.stamps ?? []).filter(st => !outbox.some(x => x.kind === 'stamp' && x.id === st.id)).map(waitingChange),
  ].filter(st => !usedStamps.has(st.id));
  const waiting = outbox.filter(x => x.kind === 'entry' || x.kind === 'action' || x.kind === 'edit');
  const view = withEdits(withOutbox(data, [...outbox, ...pending, ...sentWait], new Set(pending.map(x => x.id))), outbox);
  const toFill = view.ongoing.filter(it => it.needsDetails).length;   // (19 Dec) shown on the folded Ongoing heading
  /** (11 Dec) The edit form for what Now shows: under /entry, so it opens with no signal. */
  const editHref = (id: string, plan = false) => `/entry/edit?${plan ? 'plan' : 'id'}=${id}`;
  const discard = (x: OutboxItem) => { if (window.confirm(`Discard “${x.label}”? It was never sent, so it is lost.`)) dropOutbox(x.id); };
  const newHref = (extra: Record<string, string> = {}) => `/entry/new?${new URLSearchParams(extra)}`;
  const recent = copyQ.trim() ? (found ?? data.recent.filter(r => name(r).toLowerCase().includes(copyQ.trim().toLowerCase()))) : data.recent;

  // A long press on a title: Copy to new entry, Delete (Hyoje, 11 Nov); a plan in Coming up
  // copies from log_plan and can also be Started as planned.
  const copyMenu = (it: Item, plan = false) => press(() => setMenu({ title: name(it), actions: [
    { label: 'Copy to new entry', hint: 'Same fields, starting today at its time', run: () => router.push(newHref({ copy: it.id, ...(plan ? { from: 'plan' } : {}) })) },
    ...(plan ? planActions(it, today, plannedOver(hereOf(it), localNow(iana))).menu.filter(a => a === 'startedAsPlanned' || a === 'startedAllDay').map(a => planAction(it, a)) : []),
    ...(plan && it.repeatId && it.occurrence
      // A repeating plan asks which, as Google Calendar does (25 Nov).
      ? [
        { label: 'Delete this event', hint: 'Only this plan; Undo on the toast brings it back', run: () => deletePlan(it) },
        { label: 'Delete this and following events', hint: 'This plan and the later ones; the repeat ends the day before', run: () => deleteRepeating(it, 'following') },
        { label: 'Delete all events', hint: 'The repeat and all its open plans; records stay', run: () => deleteRepeating(it, 'all') },
      ]
      : [plan
        ? { label: 'Delete', hint: 'Undo on the toast brings it back', run: () => deletePlan(it) }
        : { label: 'Delete', hint: 'It goes to the trash; Undo on the toast brings it back', run: () => deleteRecord(it) }]),
  ] }));
  // A plan's buttons (§15.28: allday.ts decides which, by kind and day). Started as planned: a
  // record from the plan's own start, still going (Hyoje, 11 Nov). Done now: things with no length.
  const planAction = (it: Item, a: PlanAction) => {
    const multi = multiDayAllDay(it);
    switch (a) {
      case 'startNow': return { label: 'Start now', hint: multi ? 'Starts now, with a time; End now later' : 'Starts now; End now later', run: () => startNow(it) };
      case 'doneNow': return { label: 'Done now', hint: 'Starts and ends now — for things with no length, like paying a bill', run: () => doneNow(it) };
      case 'doneAsPlanned': return { label: `Done as planned (${it.start.hour}${it.plannedEnd?.hour && it.plannedEnd.hour !== it.start.hour ? `–${it.plannedEnd.hour}` : ''})`, hint: 'Done at its planned times', run: () => confirm(it, 'done', 'Done', { text: `${it.activity} done as planned` }) };
      case 'startedAsPlanned': return { label: `Started as planned (${it.start.hour})`, hint: 'Starts it at its planned start; End now later', run: () => startOnTime(it) };
      case 'doneAllDay': return { label: 'Done (all day)', hint: multi ? `${dayLabel(it.start.date, today)} – ${dayLabel(it.plannedEnd!.date, today)}, as planned` : 'An all-day record on its own day', run: () => doneAllDay(it) };
      case 'startAllDay': return { label: 'Start (all day)', hint: 'Starts it today, all day; End (all day) later', run: () => startAllDay(it) };
      case 'startedAt': return { label: 'Started at…', hint: 'Pick when it started; End now later', run: () => setAtBox({ action: 'startedAt', it }) };
      case 'doneAt': return { label: 'Done at…', hint: 'Pick when it was done (starts and ends then)', run: () => setAtBox({ action: 'doneAt', it }) };
      case 'startedAllDay': return { label: `Started as planned (${dayLabel(it.start.date, today)})`, hint: 'Starts it on its planned day, all day; End (all day) later', run: () => startOnTime(it) };
    }
  };
  const startMenu = (it: Item) => press(() => setMenu({ title: name(it), actions: planActions(it, today, plannedOver(hereOf(it), localNow(iana))).menu.map(a => planAction(it, a)) }));

  const recordAction = (it: Item, a: RecordAction) => {
    switch (a) {
      case 'endedAsPlanned': return { label: `Ended as planned (${it.plannedEnd!.hour || dayLabel(it.plannedEnd!.date, today)})`, hint: 'Ends it at its planned end', run: () => endPlanned(it) };
      case 'endedAtStart': return { label: `Ended at start (${it.start.hour})`, hint: 'No duration: ends at its start time', run: () => endAtStart(it) };
      case 'endNow': return { label: 'End now', run: () => endNow(it) };
      case 'endAllDay': return { label: 'End (all day)', hint: 'Ends it today, all day', run: () => endAllDay(it) };
      case 'endedAt': return { label: 'Ended at…', hint: 'Pick when it ended', run: () => setAtBox({ action: 'endedAt', it }) };
    }
  };
  /** The main button of a running record (End now, or End (all day) for one started all day). */
  const endButton = (it: Item) => {
    const a = recordActions(it, today).main;
    return <button onClick={() => recordAction(it, a).run()} {...endMenu(it)} disabled={busy !== null} className={`${small} select-none`}>{recordAction(it, a).label}</button>;
  };
  // A long press on End now: Ended as planned, for when you only remember afterwards;
  // Ended at start (13 Nov) for a moment's activity recorded afterwards (no duration).
  const endMenu = (it: Item) => press(() => setMenu({ title: it.standing?.state === 'shared' ? `${name(it)} — sharing the time with ${it.standing.with.join(', ')}`
    : it.standing?.state === 'background' && it.standing.behind.length ? `${name(it)} — in the background behind ${it.standing.behind.join(', ')}` : name(it), actions: [
    // (5 Dec, §15.17) paused under an interruption and not going back to it
    ...(it.standing?.state === 'paused' && it.standing.at.hour ? [{ label: `End when paused (${it.standing.at.hour})`, hint: `Paused by ${it.standing.by}: ends it then`, run: () => endWhenPaused(it) }] : []),
    // §15.28 (allday.ts): all day at both ends or timed at both ends; as planned only once due.
    ...recordActions(it, today).menu.map(a => recordAction(it, a)),
  ] }));

  // Changed on the phone (slice 3): nothing to open yet; a long press takes it back.
  const localMenu = (it: Item) => press(() => setMenu({ title: name(it), actions: [
    { label: 'Take it back', hint: 'Not sent yet: undoes what was pressed on the phone', run: () => {
      for (const x of listOutbox()) if (x.kind === 'action' && (x.meta?.recordId === it.id || (x.meta?.op === 'end' && x.meta?.target === it.id))) dropOutbox(x.id);
    } },
  ] }));
  const crossTint = (v: string) => {
    const c = (Object.keys(CROSS_TINT) as CrossColour[]).find(k => data.crossColours?.[k]?.includes(v));
    if (c) return `rounded px-1 ${CROSS_TINT[c]}`;
    // The default stays plain; a Now copy saved before 19 Dec (no `plain`) keeps the others plain too.
    const plain = data.crossColours?.plain;
    return plain && v !== plain ? `rounded px-1 ${CROSS_OTHER}` : undefined;
  };
  const row = (it: Item, right: React.ReactNode, href?: string | (() => void), sub?: string, plan = false) => (
    <li key={it.id} data-longpress="" className="flex items-start gap-3 px-3 py-1.5 border-t first:border-t-0 border-stone-200 dark:border-zinc-700 select-none [-webkit-touch-callout:none]">
      <div className="flex-1 min-w-0">
        {it.local
          ? <span {...localMenu(it)} className="block text-sm text-stone-800 dark:text-zinc-100 truncate">{name(it)}</span>
          : typeof href === 'function'
          ? <button type="button" onClick={href} {...copyMenu(it, plan)} className="block w-full text-left text-sm text-stone-800 dark:text-zinc-100 hover:underline truncate select-none">{name(it)}</button>
          : href
          ? <Link href={href} prefetch={false} {...copyMenu(it, plan)} className="block text-sm text-stone-800 dark:text-zinc-100 hover:underline truncate select-none">{name(it)}</Link>
          : <span className="block text-sm text-stone-800 dark:text-zinc-100 truncate">{name(it)}</span>}
        <span className="block text-xs leading-4 text-stone-500 dark:text-zinc-400 truncate">{it.standing && <span className={standingTag} title={it.standing.state === 'paused' ? `Paused by ${it.standing.by}` : it.standing.state === 'shared' ? `Sharing the time with ${it.standing.with.join(', ')}` : `In the background${it.standing.behind.length ? ` behind ${it.standing.behind.join(', ')}` : ''}: takes no time`}>{it.standing.state}</span>}{sub ?? when(it, today)}{it.place ? ` · ${it.place}` : ''}{it.cross && <> · <span className={crossTint(it.cross)}>{it.cross}</span></>}{it.local && (it.sending ? <span className={sendingTag}>Sending</span> : <span className={onPhone}>On phone</span>)}{!it.local && it.edited && <span className={onPhone}>On phone</span>}</span>
      </div>
      {right}
    </li>
  );

  // Ended, details still to come (29 Nov): the end is kept; Fill in opens the record.
  const unfinishedRow = (it: Item) => row(it,
    <Link href={editHref(it.id)} prefetch={false} className={`${small} select-none !border-amber-500 !text-amber-700 dark:!border-amber-400 dark:!text-amber-300`}>Fill in</Link>,
    editHref(it.id),
    `ended ${when({ ...it, start: it.end, here: it.here ? { start: it.here.end, end: null, plannedEnd: null } : undefined }, today, true, false).replace(/^(Today|Yesterday|Tomorrow)/, m => m.toLowerCase())} · needs details`);

  return (
    <div className="flex flex-1 w-full min-w-0">
    <div className="flex flex-col flex-1 min-w-0 pb-24">
      <div className="px-4 pt-5 pb-2 max-w-3xl mx-auto w-full flex flex-col gap-4">
        {savedAt && checking && <p className="text-xs text-stone-400 dark:text-zinc-500">Updating…</p>}
        {savedAt && !checking && (
          <p className="text-xs rounded border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950 text-amber-900 dark:text-amber-200 px-3 py-2">
            Saved copy from {new Date(savedAt).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' })} — no signal (or a very slow one).
            What you do here is saved on the phone and sent once there is a signal; opening or deleting a record needs one. <button onClick={() => load(true)} className="underline">Try again</button>
          </p>
        )}
        {/* Presets and new */}
        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h1 className="text-lg font-semibold text-stone-800 dark:text-zinc-100">Now</h1>
            {/* The Calendar's Day view beside Today (22 Nov). */}
            {!side && <button onClick={() => showSide(true)} className="ml-auto mr-3 text-xs text-stone-500 dark:text-zinc-400 underline">Calendar</button>}
            {PRESETS_ON && data.presets.length > 0 && (
              <button onClick={() => setEditPresets(v => !v)} className="text-xs text-stone-500 dark:text-zinc-400 underline">{editPresets ? 'Done' : 'Edit presets'}</button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {PRESETS_ON && data.presets.map((p, i) => editPresets ? (
              <span key={p.id} className="inline-flex items-center gap-1 rounded-full border border-stone-300 dark:border-zinc-600 pl-3 pr-1 py-0.5 text-sm text-stone-700 dark:text-zinc-200">
                {p.name}
                <button aria-label={`Move ${p.name} left`} onClick={() => movePreset(i, -1)} disabled={i === 0} className="px-1 text-stone-400 disabled:opacity-30">←</button>
                <button aria-label={`Move ${p.name} right`} onClick={() => movePreset(i, 1)} disabled={i === data.presets.length - 1} className="px-1 text-stone-400 disabled:opacity-30">→</button>
                <button aria-label={`Rename ${p.name}`} onClick={() => renamePreset(p)} className="px-1 text-stone-400">✎</button>
                <button aria-label={`Delete ${p.name}`} onClick={() => deletePreset(p)} className="px-1 text-red-500">×</button>
              </span>
            ) : (
              <Link key={p.id} href={newHref({ preset: p.id })} prefetch={false}
                className="rounded-full border border-stone-300 dark:border-zinc-600 px-3 py-1 text-sm text-stone-800 dark:text-zinc-100 hover:bg-stone-50 dark:hover:bg-zinc-800">{p.name}</Link>
            ))}
          </div>
          <div className="flex gap-2">
            <Link href={newHref()} prefetch={false} className={primary}>+ New</Link>
            <button onClick={() => setCopyOpen(v => !v)} className={secondary} aria-expanded={copyOpen}>Copy recent</button>
            <button onClick={stamp} disabled={busy !== null} className={secondary} title="Save the time now; fill it in later">Stamp</button>
          </div>
          {copyOpen && (
            <div className={`${card} p-2 flex flex-col gap-2`}>
              <input value={copyQ} onChange={e => setCopyQ(e.target.value)} placeholder="Search all records" autoFocus
                className="w-full rounded border border-stone-300 dark:border-zinc-600 bg-white dark:bg-zinc-900 px-2 py-1.5 text-sm text-stone-800 dark:text-zinc-100" />
              <ul className="max-h-72 overflow-y-auto">
                {/* open plans first, tagged Plan (13 Nov) */}
                {recent.map(r => row(r, r.plan ? <span className={planTag}>Plan</span> : null, newHref({ copy: r.id, ...(r.plan ? { from: 'plan' } : {}) }), undefined, !!r.plan))}
                {recent.length === 0 && <li className="px-3 py-2 text-sm text-stone-500 dark:text-zinc-400">Nothing matches.</li>}
              </ul>
            </div>
          )}
        </section>

        {(waiting.length > 0 || outbox.length > 0) && (
          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h2 className={heading}>Waiting to send</h2>
              <button onClick={() => flushOutbox()} className="text-xs text-stone-500 dark:text-zinc-400 underline">Send now</button>
            </div>
            {waiting.length > 0 ? (
              <ul className={card}>
                {waiting.map(x => (
                  <li key={x.id} data-longpress="" className="flex items-start gap-3 px-3 py-1.5 border-t first:border-t-0 border-stone-200 dark:border-zinc-700 select-none [-webkit-touch-callout:none]">
                    <div className="flex-1 min-w-0">
                      {x.kind === 'edit' && x.edit ? (
                        <Link href={editHref(x.edit.target, x.edit.plan)} {...press(() => setMenu({ title: x.label, actions: [
                            { label: 'Open', hint: 'Check or change the edit, then save again', run: () => router.push(editHref(x.edit!.target, x.edit!.plan)) },
                            { label: 'Discard', hint: 'Never sent: the record or plan stays as it was', run: () => discard(x) },
                          ] }))}
                          className="block text-sm text-stone-800 dark:text-zinc-100 hover:underline truncate select-none">Edit · {x.label}</Link>
                      ) : x.kind === 'entry' ? (
                        <Link href={`/entry/new?outbox=${x.id}`} {...press(() => setMenu({ title: x.label, actions: [
                            { label: 'Open', hint: 'Check or fix it, then save again', run: () => router.push(`/entry/new?outbox=${x.id}`) },
                            { label: 'Discard', hint: 'Never sent, so it is lost', run: () => discard(x) },
                          ] }))}
                          className="block text-sm text-stone-800 dark:text-zinc-100 hover:underline truncate select-none">{x.label}</Link>
                      ) : (
                        <span {...press(() => setMenu({ title: x.label, actions: [
                            ...(x.state === 'refused' ? [{ label: 'Try again', hint: 'After fixing the plan or record', run: () => retryOutbox(x.id) }] : []),
                            { label: 'Discard', hint: 'Never sent: the plan or record stays as it was', run: () => discard(x) },
                          ] }))} className="block text-sm text-stone-800 dark:text-zinc-100 truncate select-none">{x.label}</span>
                      )}
                      <span className={`block text-xs truncate ${x.state === 'refused' ? 'text-red-700 dark:text-red-300' : 'text-stone-500 dark:text-zinc-400'}`}>
                        {/* The time it was pressed stays visible when refused (22 Nov). */}
                        {x.state === 'refused' ? `${x.when.split(' ')[1] ? `${x.when.split(' ')[1]} · ` : ''}Not saved: ${x.problems?.[0] ?? x.error ?? 'refused'}` : <>{[dayLabel(x.when.split(' ')[0], today), x.when.split(' ')[1]].filter(Boolean).join(' · ')}<span className={onPhone}>On phone</span>{x.why && <span title={x.why}> · {x.why}</span>}</>}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : <p className="text-xs text-stone-500 dark:text-zinc-400">Only stamps (below).</p>}
          </section>
        )}

        {stamps.length > 0 && (
          <Fold title="Stamps" count={stamps.length} open={stampsOpen} onOpen={setStampsOpen}>
            <ul className={card}>
              {stamps.map(s => (
                <li key={s.id} data-longpress="" className="flex items-start gap-3 px-3 py-1.5 border-t first:border-t-0 border-stone-200 dark:border-zinc-700 select-none [-webkit-touch-callout:none]">
                  <div className="flex-1 min-w-0">
                    {noteFor === s.id ? (
                      <form onSubmit={e => { e.preventDefault(); saveNote(s); }}>
                        <input value={noteText} onChange={e => setNoteText(e.target.value)} onBlur={() => saveNote(s)} autoFocus maxLength={40}
                          placeholder="Note (optional): e.g. report, to the station …" aria-label="Stamp note"
                          className="w-full rounded border border-stone-300 dark:border-zinc-600 bg-white dark:bg-zinc-900 px-2 py-1 text-sm text-stone-800 dark:text-zinc-100" />
                      </form>
                    ) : (
                      <Link href={`/entry/new?stamp=${s.id}`} {...press(() => setMenu({ title: s.note || `Stamp ${s.start.hour}`, actions: [
                          { label: 'Edit note', run: () => { setNoteFor(s.id); setNoteText(s.note); } },
                          { label: 'Delete', hint: 'The time is lost; Undo on the toast brings it back', run: () => deleteStamp(s) },
                        ] }))}
                        className={`block text-sm hover:underline truncate select-none ${s.note ? 'text-stone-800 dark:text-zinc-100' : 'italic text-stone-500 dark:text-zinc-400'}`}>{s.note || 'Stamp'}</Link>
                    )}
                    <span className="block text-xs leading-4 text-stone-500 dark:text-zinc-400 truncate">{s.end.hour ? '' : 'since '}{when({ start: s.start, end: s.end } as Item, today).replace(/^(Today|Yesterday|Tomorrow)/, m => (s.end.hour ? m : m.toLowerCase()))}{s.local && <span className={onPhone}>On phone</span>}</span>
                  </div>
                  {!s.end.hour && <button onClick={() => endStamp(s)} disabled={busy !== null} className={small}>End now</button>}
                </li>
              ))}
            </ul>
          </Fold>
        )}

        <Fold title="Coming up" count={view.comingUp.length} open={comingOpen} onOpen={setComingOpen}>
          {view.comingUp.length > 0 ? (
            <ul className={card}>
              {view.comingUp.map(it => row(it,
                // An all-day plan's button is Done (29 Nov); a multi-day one's Start (all day) (§15.28).
                (() => {
                  const a = planActions(it, today, plannedOver(hereOf(it), localNow(iana))).main;
                  const label = a === 'doneAllDay' ? 'Done' : planAction(it, a).label;
                  return <button onClick={() => planAction(it, a).run()} {...startMenu(it)} disabled={busy !== null} className={`${small} select-none`}>{label}</button>;
                })(),
                editHref(it.id, true),
                `${when(it, today)}${it.repeat ? ' · repeats' : ''}`, true))}
            </ul>
          ) : <p className="text-sm text-stone-500 dark:text-zinc-400">Nothing planned for the rest of today.</p>}
        </Fold>

        <section className="flex flex-col gap-2">
          <h2 className={heading}>In progress <span className="normal-case tracking-normal font-normal">({view.inProgress.length})</span></h2>
          {view.inProgress.length > 0 ? (
            <ul className={card}>
              {view.inProgress.map(it => it.needsDetails ? unfinishedRow(it) : row(it,
                endButton(it),
                editHref(it.id),
                `since ${when(it, today, true, false).replace(/^(Today|Yesterday|Tomorrow)/, m => m.toLowerCase())}${until(it, today)}`))}
            </ul>
          ) : <p className="text-sm text-stone-500 dark:text-zinc-400">Nothing running.</p>}
        </section>

        {/* Ongoing above Done (Hyoje, 19 Dec: a long Done list hid it); its heading counts the records
            still to fill in, as it starts folded (they moved here from In progress at midnight). */}
        {view.ongoing.length > 0 && (
          <details className="group">
            <summary className={`${heading} cursor-pointer list-none flex items-center gap-1 select-none`}>
              <span className="inline-block transition-transform group-open:rotate-90">›</span> Ongoing <span className="normal-case tracking-normal font-normal">({view.ongoing.length}{toFill > 0 && <> · <span className="text-amber-700 dark:text-amber-300">{toFill} to fill in</span></>})</span>
            </summary>
            <ul className={`${card} mt-2`}>
              {view.ongoing.map(it => it.needsDetails ? unfinishedRow(it) : row(it,
                endButton(it),
                editHref(it.id), `since ${when(it, today, true, false)}${until(it, today)}`))}
            </ul>
          </details>
        )}

        {/* Done folds like Ongoing (Hyoje, 8 Dec); open by default, the last choice kept on this device. */}
        <Fold title="Done" count={view.done.length} open={doneOpen} onOpen={setDoneOpen}>
          {view.done.length > 0
            ? <ul className={card}>{view.done.map(it => row(it,
                it.seconds ? <span className="shrink-0 pt-0.5 text-xs tabular-nums text-stone-500 dark:text-zinc-400">{formatDuration(it.seconds)}</span> : null,
                () => openPane(it.id), when(it, today, startDay(it) !== today)))}</ul>
            : <p className="text-sm text-stone-500 dark:text-zinc-400">Nothing finished yet today.</p>}
        </Fold>
      </div>

      {pane && <DetailPanel entry={pane} onClose={() => setPane(null)} />}
      {menu && <ActionSheet title={menu.title} actions={menu.actions} onClose={closeMenu} />}
      {atBox && (() => {
        // §15.29: in the viewer's clock, like everything else on Now.
        const { action, it } = atBox, h = hereOf(it), now: DayTime = localNow(iana);
        const view = { start: h.start, plannedEnd: h.plannedEnd };
        return <AtBox title={name(it)} label={action === 'startedAt' ? 'Started at' : action === 'doneAt' ? 'Done at' : 'Ended at'}
          first={suggestAt(action, view, now)} {...atDays(action, view, now.date)}
          problem={p => atProblem(action, view, p, localNow(iana))} onSave={p => saveAt(action, it, p)} onClose={closeAtBox} />;
      })()}

      {toast && (
        <div role="status" className="fixed bottom-4 inset-x-4 z-50 mx-auto max-w-md rounded-lg bg-stone-800 dark:bg-zinc-100 text-white dark:text-zinc-900 px-4 py-3 text-sm flex items-center gap-3 shadow-lg">
          <span className="flex-1 min-w-0">{toast.text}</span>
          {toast.undo && <button onClick={undoToast} className="font-semibold underline whitespace-nowrap">{toast.action ?? 'Undo'}</button>}
          <button onClick={() => setToast(null)} aria-label="Close" className="opacity-70">×</button>
        </div>
      )}
    </div>
    {side && <SideCalendar reloadKey={data} overlay={narrow} onClose={() => showSide(false)} onOpen={openEvent} />}
    </div>
  );
}

export default function EntryPage() {
  return <Suspense fallback={null}><EntryHome /></Suspense>;
}
