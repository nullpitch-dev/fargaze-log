// Kept pages (Design §15.24, Hyoje 16 Dec): the five menu pages stay open once visited, like
// tabs. Pure state shared by the shell (KeptPages), the menu (NavBar) and the pages. No React.
//
//   lastUrl  — where each page was left (path + query), so its menu item goes back there
//   scroll   — where each page was scrolled to (the window scrolls, not the pages)
//   rev      — bumped when a page is shown and must reload its data: Now on every return;
//              the others only after a save somewhere in the app since they were last shown

export const KEPT_PATHS = ['/entry', '/calendar', '/insights', '/search', '/spending'] as const;
export type KeptPath = (typeof KEPT_PATHS)[number];

export const keptOf = (pathname: string): KeptPath | null =>
  (KEPT_PATHS as readonly string[]).includes(pathname) ? (pathname as KeptPath) : null;

/** Now reloads on every return; the others only when something was saved since. */
export const ALWAYS_FRESH: readonly KeptPath[] = ['/entry'];

/**
 * Whether a request changed data (so kept pages reload when next shown). Any method but GET /
 * HEAD to our API, except the POSTs that only read or check: the offline pack, entry checks,
 * overlap checks, previews, the missing-list scan, and the push device routes.
 */
export function changesData(method: string | undefined, url: string): boolean {
  const m = (method || 'GET').toUpperCase();
  if (m === 'GET' || m === 'HEAD' || m === 'OPTIONS') return false;
  let path: string;
  try { path = new URL(url, 'http://x').pathname; } catch { return false; }
  if (!path.startsWith('/api/')) return false;
  if (/^\/api\/(auth|push|cron)(\/|$)/.test(path)) return false;
  return !/\/(offline|check|preview|missing)$/.test(path);
}

type Listener = () => void;

export interface KeptState {
  lastUrl: Partial<Record<KeptPath, string>>;
  scroll: Partial<Record<KeptPath, number>>;
  stale: Partial<Record<KeptPath, boolean>>;
  rev: Partial<Record<KeptPath, number>>;
}

export function createKeptStore() {
  let state: KeptState = { lastUrl: {}, scroll: {}, stale: {}, rev: {} };
  const listeners = new Set<Listener>();
  const set = (next: KeptState) => { state = next; listeners.forEach(l => l()); };
  return {
    get: () => state,
    subscribe(l: Listener) { listeners.add(l); return () => { listeners.delete(l); }; },
    /** The page at `url` is the one shown. */
    leftAt(p: KeptPath, url: string) {
      if (state.lastUrl[p] !== url) set({ ...state, lastUrl: { ...state.lastUrl, [p]: url } });
    },
    saveScroll(p: KeptPath, y: number) { state = { ...state, scroll: { ...state.scroll, [p]: y } }; },
    /** Data changed while `shown` was on screen (null: a page that isn't kept): the others go stale. */
    changed(shown: KeptPath | null) {
      const stale = { ...state.stale };
      for (const p of KEPT_PATHS) if (p !== shown) stale[p] = true;
      set({ ...state, stale });
    },
    /**
     * `p` comes back on screen (not its first showing): bump its rev if it must reload.
     * Returns whether it did.
     */
    shownAgain(p: KeptPath): boolean {
      if (!state.stale[p] && !ALWAYS_FRESH.includes(p)) return false;
      set({ ...state, stale: { ...state.stale, [p]: false }, rev: { ...state.rev, [p]: (state.rev[p] ?? 0) + 1 } });
      return true;
    },
  };
}

export type KeptStore = ReturnType<typeof createKeptStore>;

/** The app's one store (client only). */
export const keptStore = createKeptStore();

/** Where a menu item goes: back where its page was left; the page you're on → its plain address. */
export function menuHref(p: KeptPath, currentPath: string, s: KeptState): string {
  if (currentPath === p) return p;
  return s.lastUrl[p] ?? p;
}
