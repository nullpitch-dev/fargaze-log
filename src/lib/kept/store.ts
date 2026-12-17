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

/** Query keys that carry a one-off message for the page (Now's “Saved · Undo” toast): never
 *  part of where a page was left, or coming back would show it again (Hyoje, 17 Dec). */
export const ONE_OFF_KEYS = ['saved', 'id', 'deleted', 'queued', 'from', 'why'];

export function withoutOneOff(url: string): string {
  const i = url.indexOf('?');
  if (i < 0) return url;
  const q = new URLSearchParams(url.slice(i + 1));
  if (![...q.keys()].some(k => ONE_OFF_KEYS.includes(k))) return url;
  for (const k of ONE_OFF_KEYS) q.delete(k);
  const rest = q.toString();
  return url.slice(0, i) + (rest ? `?${rest}` : '');
}

type Listener = () => void;

/** An unsaved form kept while you look something up (§15.26): where it is, what it is. */
export interface KeptDraft { url: string; label: string; dirty: boolean }

/** The form pages (new, edit, a record, a plan). */
export function isFormPath(path: string): boolean {
  return path === '/entry/new' || path === '/entry/edit'
    || /^\/entry\/plan\/[^/]+$/.test(path)
    || (/^\/records\/[^/]+$/.test(path) && path !== '/records/changes' && path !== '/records/replace');
}

/** Whether an href leads to a form page. */
export function formHref(href: string | null | undefined): boolean {
  if (!href) return false;
  try { return isFormPath(new URL(href, 'http://x').pathname); } catch { return false; }
}

/**
 * Back / Forward just landed on `here` (path + query). Whether to step back once more: it is a
 * form that isn't the waiting draft (one saved, cancelled, discarded or left unchanged).
 * Not when the address is the one already on screen (`from`; null = it has just changed): a pop-up of the form
 * closing (its drop-downs close through Back), not an arrival (Hyoje, 17 Dec: the first pick in
 * a drop-down of an untouched form jumped to Now). `stepping`: already stepping over old forms.
 */
export function stepsOver(from: string | null, here: string, draft: KeptDraft | null, stepping = false): boolean {
  const [path] = here.split('?');
  if (!isFormPath(path)) return false;
  if (draft?.dirty && sameAddress(draft.url, here)) return false;
  return stepping || from === null || !sameAddress(from, here);
}

/** The same path and query, however the query is written (%2F or /). */
function sameAddress(a: string, b: string): boolean {
  const norm = (u: string) => { const i = u.indexOf('?'); return i < 0 ? u : `${u.slice(0, i)}?${new URLSearchParams(u.slice(i + 1))}`; };
  return norm(a) === norm(b);
}

export interface KeptState {
  /** The form being kept, if any (only while it has unsaved changes). */
  draft: KeptDraft | null;
  lastUrl: Partial<Record<KeptPath, string>>;
  /** Per kept page, and '#form' for the kept form. */
  scroll: Partial<Record<string, number>>;
  stale: Partial<Record<KeptPath, boolean>>;
  rev: Partial<Record<KeptPath, number>>;
}

export function createKeptStore() {
  let state: KeptState = { draft: null, lastUrl: {}, scroll: {}, stale: {}, rev: {} };
  const listeners = new Set<Listener>();
  const set = (next: KeptState) => { state = next; listeners.forEach(l => l()); };
  return {
    get: () => state,
    subscribe(l: Listener) { listeners.add(l); return () => { listeners.delete(l); }; },
    /** The page at `url` is the one shown (one-off notes like ?saved= are not kept: see oneOff). */
    leftAt(p: KeptPath, url: string) {
      url = withoutOneOff(url);
      if (state.lastUrl[p] !== url) set({ ...state, lastUrl: { ...state.lastUrl, [p]: url } });
    },
    /** The form at `url` reports itself (called often: changes only when something differs). */
    draftIs(url: string, dirty: boolean, label: string) {
      const d = state.draft;
      if (d && d.url === url && d.dirty === dirty && d.label === label) return;
      set({ ...state, draft: { url, dirty, label } });
    },
    /** The kept form is let go (saved, cancelled, discarded). */
    dropDraft(url?: string) {
      if (!state.draft || (url && state.draft.url !== url)) return;
      set({ ...state, draft: null });
    },
    saveScroll(p: string, y: number) { state = { ...state, scroll: { ...state.scroll, [p]: y } }; },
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
