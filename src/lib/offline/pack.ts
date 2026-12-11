// The offline pack (Design §15.21, 11 Dec incident): which saved copies Now needs on the
// phone, worked out from Now's own answer. Pure: used by the page and by the server route.
//
// One pack replaces the per-item warm-ups (2–3 requests per item). Each copy is keyed by the
// URL the service worker already serves offline, so nothing reads differently with no signal.

/** At most this many of each kind in one pack (Now shows far fewer). */
export const PACK_MAX = 150;
/** A pack older than this is fetched again even if nothing on Now changed. */
export const PACK_AGE = 2 * 3600_000;

export interface PackIds { records: string[]; plans: string[]; stamps: string[] }

const HEX = /^[0-9a-f]{24}$/;
const uniq = (xs: unknown) => [...new Set((Array.isArray(xs) ? xs : []).filter((x): x is string => typeof x === 'string' && HEX.test(x)))].slice(0, PACK_MAX);

/** What Now shows that should open with no signal: In progress, Ongoing, Done and Coming up,
 *  the stamps, and the 8 latest records of Copy recent (as the warm-ups did). */
export function packIds(h: any): PackIds {
  const recs = [...(h?.inProgress ?? []), ...(h?.ongoing ?? []), ...(h?.done ?? []),
    ...(h?.recent ?? []).filter((x: any) => !x?.plan).slice(0, 8)];
  return {
    records: uniq(recs.map((x: any) => x?.id)),
    plans: uniq((h?.comingUp ?? []).map((x: any) => x?.id)),
    stamps: uniq((h?.stamps ?? []).map((x: any) => x?.id)),
  };
}

/** A short text that changes whenever an item is added, removed or changed (updatedAt). */
export function packStamp(h: any): string {
  const at = new Map<string, string>();
  for (const k of ['recent', 'inProgress', 'ongoing', 'done', 'comingUp', 'stamps']) for (const x of h?.[k] ?? []) if (x?.id) at.set(String(x.id), String(x.updatedAt ?? ''));
  const ids = packIds(h);
  const text = [...ids.records, '|', ...ids.plans, '|', ...ids.stamps].map(id => `${id}:${at.get(id) ?? ''}`).join(',');
  // FNV-1a, enough to tell two lists apart.
  let x = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { x ^= text.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; }
  return `${ids.records.length}.${ids.plans.length}.${ids.stamps.length}.${x.toString(36)}`;
}

/** The cleaned ID lists a request may ask for (anything else is dropped). */
export function cleanIds(b: any): PackIds {
  return { records: uniq(b?.records ?? []), plans: uniq(b?.plans ?? []), stamps: uniq(b?.stamps ?? []) };
}

/** The offline URLs (cache keys) of each kind. */
export const recordUrls = (id: string) => [`/api/records/${id}`, `/api/records/${id}?view=1`, `/api/entry/repeats?record=${id}`];
export const planUrl = (id: string) => `/api/entry/plans/${id}`;
export const stampUrl = (id: string) => `/api/entry/stamps/${id}`;
