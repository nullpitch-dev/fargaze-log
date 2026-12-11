'use client';
// The offline pack on the phone (Design §15.21, 11 Dec incident): ONE request for every saved
// copy Now's items need, written into the service worker's data cache by the page itself.
//
// Why the page and not the worker: right after an update the page is still run by the OLD
// worker, which on 11 Dec fetched every item's URLs at once (~100 requests). The worker no
// longer does any data warm-ups, so no worker, old or new, can be handed this job.
//
// When: after a Now answered by the network, only if what Now shows changed (packStamp) or
// the pack is over PACK_AGE old; never two at once from this page. A failed fetch keeps the
// copies already saved and is tried again on the next Now.
import { outboxOn } from './outbox';
import { PACK_AGE, packIds, packStamp, type PackIds } from './pack';

/** The worker's data cache: must match DATA in public/sw.js (fg-data-<VERSION>; tests/sw.test.ts). */
export const DATA_CACHE = 'fg-data-v2';
const KEY = 'fg-pack';
const WAIT = 20_000;

let busy = false;

function last(): { stamp: string; at: number } | null {
  try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; }
}

/** Fetches the pack for these items and saves each copy. True when saved. */
export async function savePack(ids: PackIds): Promise<boolean> {
  if (busy || !outboxOn() || typeof caches === 'undefined' || navigator.onLine === false) return false;
  if (!ids.records.length && !ids.plans.length && !ids.stamps.length) return true;
  busy = true;
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), WAIT);
  try {
    const r = await fetch('/api/entry/offline', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(ids), signal: ctl.signal, cache: 'no-store',
    });
    if (!r.ok) return false;
    const b = await r.json();
    const cache = await caches.open(DATA_CACHE);
    const at = String(Date.now());
    await Promise.all(Object.entries(b?.copies ?? {}).map(([url, body]) => cache.put(url, new Response(JSON.stringify(body), {
      status: 200, headers: { 'Content-Type': 'application/json', 'x-offline-saved': at },
    }))));
    return true;
  } catch {
    return false;   // no signal, too slow, or storage full: the copies saved before stay
  } finally {
    clearTimeout(t);
    busy = false;
  }
}

/** After a Now answered by the network: the pack, if Now changed or the pack is old. */
export function packAfterNow(h: any) {
  if (!outboxOn()) return;
  // Leftovers of the per-item warm-ups (before 11 Dec, §15.21).
  try { localStorage.removeItem('fg-warm-seen'); localStorage.removeItem('fg-warm-items'); } catch { /* none */ }
  const stamp = packStamp(h);
  const prev = last();
  if (prev && prev.stamp === stamp && Date.now() - prev.at < PACK_AGE) return;
  const go = async () => {
    if (await savePack(packIds(h))) {
      try { localStorage.setItem(KEY, JSON.stringify({ stamp, at: Date.now() })); } catch { /* full */ }
    }
  };
  // After the page is drawn: never in the way of Now itself.
  if ('requestIdleCallback' in window) (window as any).requestIdleCallback(() => void go(), { timeout: 3000 }); else setTimeout(() => void go(), 1500);
}

/** Copy recent's search results (25 Nov): their forms saved so a tap opens one if the signal
 *  drops. Part of a pack: one request, up to 6 items; the stamp is left alone. */
export function packFound(found: any[]) {
  if (!outboxOn()) return;
  const top = found.slice(0, 6);
  const HEX = /^[0-9a-f]{24}$/;
  const ids = (plan: boolean) => top.filter(x => !!x?.plan === plan && HEX.test(String(x?.id))).map(x => String(x.id));
  void savePack({ records: ids(false), plans: ids(true), stamps: [] });
}
