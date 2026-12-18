'use client';
// The outbox (#71 step 3, slice 2): what was saved on the phone with no signal, sent in order
// once there is one. Each entry carries the ID made on the phone, and the server returns what
// it already has for an ID it has seen, so sending twice never saves twice.
//
//   waiting   not sent yet (or the last try met no signal / a server hiccup)
//   refused   the server said no (its check failed): stays until opened and fixed, or discarded
//
// Kept in localStorage: small, survives closing the app, readable at once on load.
import { offlineAllowed } from './config';

export type OutboxKind = 'entry' | 'stamp' | 'action' | 'edit';   // action: slice 3, a button on Today; edit: 11 Dec
export interface OutboxItem {
  id: string;               // the phone's ID for the record / plan / stamp
  kind: OutboxKind;
  url: string;
  method: 'POST' | 'PUT';   // PUT: a change to something already sent (a stamp's note / end, 3 Dec)
  body: any;
  label: string;            // what Home shows
  when: string;             // its start, "2026-11-11 9:30"
  at: number;               // when it was saved on the phone
  state: 'waiting' | 'refused';
  error?: string;
  problems?: string[];
  /** An action (slice 3): what it does, for Today to show it before it is sent.
   *  op start / onTime / nowDone on a plan (target), giving recordId; end on a record. */
  meta?: { op: 'start' | 'onTime' | 'nowDone' | 'done' | 'end'; target: string; recordId?: string; at: any; item: any };
  /** (11 Dec) An edit of a record or plan Now showed: body { form, base }, merged by the server. */
  edit?: { target: string; plan: boolean };
  /** (v4.91, §15.28.5) Why the page kept it: what set the weak-signal flag, or 'offline'. */
  why?: string;
}

/** The outbox ID of a waiting edit: one per record or plan (a second edit replaces it). */
export const editKey = (id: string) => `edit:${id}`;

const KEY = 'fg-outbox-v1';
const EVENT = 'fg-outbox';

/** Saving to the outbox is on where offline is (the test site first); elsewhere a save
 *  with no signal fails as before. */
export const outboxOn = () => typeof window !== 'undefined' && offlineAllowed(location.hostname);

export function listOutbox(): OutboxItem[] {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
}
function write(items: OutboxItem[]) {
  localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(EVENT));
}
/** Add, or replace the entry with the same ID (a refused one fixed, a stamp's note …). */
export function putOutbox(item: Omit<OutboxItem, 'at' | 'state'> & Partial<Pick<OutboxItem, 'at' | 'state'>>) {
  const items = listOutbox();
  const i = items.findIndex(x => x.id === item.id);
  const next: OutboxItem = { at: Date.now(), why: weakWhy(), ...item, state: 'waiting', error: undefined, problems: undefined };
  if (i >= 0) items[i] = { ...next, at: items[i].at }; else items.push(next);
  write(items);
  void flushOutbox();
}
/** A press the server refused while Today was sending it (22 Nov): kept, not sent again, so
 *  Waiting to send shows what and when it was pressed — the time isn't lost while driving. */
export function keepRefused(item: OutboxItem, error: string, problems: string[] = []) {
  write([...listOutbox().filter(x => x.id !== item.id), { ...item, state: 'refused', error, problems }]);
}
/** Send a refused one again (after fixing what was wrong elsewhere, e.g. the plan). */
export function retryOutbox(id: string) {
  updateOutbox(id, x => ({ ...x, state: 'waiting', error: undefined, problems: undefined }));
  void flushOutbox();
}
export function getOutbox(id: string) { return listOutbox().find(x => x.id === id) ?? null; }
export function updateOutbox(id: string, change: (x: OutboxItem) => OutboxItem) {
  write(listOutbox().map(x => (x.id === id ? change(x) : x)));
}
export function dropOutbox(id: string) { write(listOutbox().filter(x => x.id !== id)); }
export function onOutbox(fn: () => void) {
  window.addEventListener(EVENT, fn);
  window.addEventListener('storage', fn);
  return () => { window.removeEventListener(EVENT, fn); window.removeEventListener('storage', fn); };
}

/** A failure that means "no signal" (or a very slow one): queue it, don't show an error. */
export const isNoSignal = (e: unknown) =>
  (typeof navigator !== 'undefined' && navigator.onLine === false) || e instanceof TypeError || (e as any)?.name === 'AbortError' || (e as any)?.name === 'TimeoutError';

/** (11 Dec fix) A read that gives up after `ms`, never shortened: the service worker answers
 *  from the phone's copy after DATA_WAIT (3.5 s), so `ms` must stay above that. Without a copy and
 *  with a weak signal the worker waits for the network for good — this is what stops that. */
export async function readWithin(url: string, ms = 8000): Promise<Response> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), Math.max(ms, 4000));
  try { return await fetch(url, { cache: 'no-store', signal: ctl.signal }); }
  catch (e) { if (isNoSignal(e)) noteNoSignal(whyOf(url, e, Math.max(ms, 4000))); throw e; }
  finally { clearTimeout(t); }
}

/** fetch that gives up after `ms` (a weak signal: better queued than waiting forever). */
// Weak signal remembered on the page too (24 Nov): after one request found no signal (or
// no answer in time), the next minute waits only WEAK_WAIT before the phone keeps the entry —
// wifi that connects but goes nowhere made Stamp and + New wait the full time each time.
const WEAK_KEY = 'fg-weak-until', WEAK_FOR = 60000, WEAK_WAIT = 2500;
// (v4.91, §15.28.5) The flag also says what set it, so On phone can show why (18 Dec: an edit
// was kept on the PC on home wifi, and the log couldn't say which request had been slow).
const WHY_KEY = 'fg-weak-why';
export function seemsOffline(): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  try { return Number(sessionStorage.getItem(WEAK_KEY) || 0) > Date.now(); } catch { return false; }
}
export function noteNoSignal(why = '') {
  try { sessionStorage.setItem(WEAK_KEY, String(Date.now() + WEAK_FOR)); sessionStorage.setItem(WHY_KEY, why); } catch { /* none */ }
}
export function noteSignal() { try { sessionStorage.removeItem(WEAK_KEY); sessionStorage.removeItem(WHY_KEY); } catch { /* none */ } }
/** Why the page would keep a save now: 'offline', what set the weak flag, or undefined. */
export function weakWhy(): string | undefined {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'Your device said it was offline';
  try { return seemsOffline() ? sessionStorage.getItem(WHY_KEY) || 'Something failed to reach the server a moment ago' : undefined; } catch { return undefined; }
}
/** What the page was doing, in plain words (Hyoje, 18 Dec: the address was too technical). */
export function doingOf(path: string, method = 'GET'): string {
  const write = method !== 'GET';
  if (/\/confirm$/.test(path)) return 'starting or finishing a plan';
  if (/^\/api\/entry\/records\/[^/]+\/end$/.test(path)) return 'ending a record';
  if (/\/check$/.test(path)) return 'checking the form';
  if (/^\/api\/entry\/plans\/[^/]+$/.test(path)) return write ? 'saving a plan' : 'opening a plan';
  if (/^\/api\/records\/[^/]+$/.test(path)) return write ? 'saving a record' : 'opening a record';
  if (path === '/api/entry/records' || path === '/api/entry/plans') return 'saving a new entry';
  if (path.startsWith('/api/entry/stamps')) return 'saving a stamp';
  if (path.startsWith('/api/entry/repeats')) return 'reading a repeat';
  if (path === '/api/entry/home') return 'loading Now';
  return 'talking to the server';
}
/** "The server didn't answer within 6 s (saving a plan)" — shown on On phone (§15.28.5). */
export function whyOf(url: string, e: unknown, ms: number, method = 'GET'): string {
  let path = url;
  try { path = new URL(url, 'http://x').pathname; } catch { /* as it is */ }
  const n = (e as any)?.name;
  const what = n === 'AbortError' || n === 'TimeoutError' ? `The server didn't answer within ${+(ms / 1000).toFixed(1)} s` : 'Couldn’t reach the server';
  return `${what} (${doingOf(path, method)})`;
}

export async function fetchWithin(url: string, init: RequestInit, ms = 12000): Promise<Response> {
  const ctl = new AbortController();
  const wait = seemsOffline() ? Math.min(ms, WEAK_WAIT) : ms;
  const t = setTimeout(() => ctl.abort(), wait);
  try {
    const r = await fetch(url, { ...init, signal: ctl.signal });
    // A wifi login page answering for the server is no signal (24 Nov).
    if (r.redirected && new URL(r.url).origin !== window.location.origin) { noteNoSignal('A wifi sign-in page answered instead of the server'); throw new TypeError('Redirected away: no signal'); }
    if (!r.headers.get('x-offline-from-cache')) noteSignal();
    return r;
  } catch (e) {
    if (isNoSignal(e)) noteNoSignal(whyOf(url, e, wait, init.method ?? 'GET'));
    throw e;
  } finally { clearTimeout(t); }
}

let flushing = false;
export interface FlushResult { sent: number; refused: number; stopped: boolean }

/** Send what is waiting, oldest first. Stops at the first no-signal, server error or lost
 *  sign-in (the rest keep their order); a refusal is marked and the next one goes on. */
export async function flushOutbox(): Promise<FlushResult> {
  const out: FlushResult = { sent: 0, refused: 0, stopped: false };
  if (flushing || typeof window === 'undefined' || navigator.onLine === false) return { ...out, stopped: true };
  flushing = true;
  try {
    for (const item of listOutbox()) {
      if (item.state !== 'waiting') continue;
      let r: Response;
      try {
        r = await fetchWithin(item.url, { method: item.method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(item.body) });
      } catch {
        out.stopped = true; break;                 // no signal: try again later
      }
      // Signed out: the request was sent to the sign-in page. Keep everything.
      if (r.redirected || !(r.headers.get('content-type') ?? '').includes('application/json')) { out.stopped = true; break; }
      const b = await r.json().catch(() => ({}));
      if (r.ok) { dropOutbox(item.id); out.sent++; continue; }
      if (r.status >= 500 || r.status === 401 || r.status === 403 || r.status === 429) { out.stopped = true; break; }
      updateOutbox(item.id, x => ({ ...x, state: 'refused', error: b.error ?? `HTTP ${r.status}`, problems: b.problems ?? [] }));
      out.refused++;
    }
  } finally {
    flushing = false;
  }
  if (out.sent || out.refused) window.dispatchEvent(new CustomEvent('fg-outbox-sent', { detail: out }));
  return out;
}
