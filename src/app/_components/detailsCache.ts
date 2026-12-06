// (6 Dec) The pane's server details, kept 20 s per record (see LogDetailPanel).
export type Details = { repeatText: string | null; splitRow: string | null };
export const DETAILS_WAIT = 800;
export const detailsCache = new Map<string, { at: number; d: Details }>();
export function cachedDetails(key: string): Details | null {
  const c = detailsCache.get(key);
  return c && Date.now() - c.at < 20_000 ? c.d : null;
}
/** Any edit may change a Split (another record's overlap choice): the form clears the kept answers. */
export function forgetDetails() { detailsCache.clear(); }

