'use client';

// Kept pages (Design §15.24, Hyoje 16 Dec): the five menu pages behave like tabs. Once visited,
// a page stays mounted and is only hidden when you go elsewhere, so coming back shows it as
// you left it — filters, tabs, drill-downs, search results, scroll — with no requests, unless
// something was saved since (then it reloads its data, keeping the rest). Now reloads on
// every return. Other routes (forms, record pages, admin) render as before, with the kept
// pages waiting hidden behind them.
//
// Next.js renders each route's page as `children`; for the five kept routes the shell draws
// its own copy of the page instead (the same module) and ignores `children`.
//
// A form with unsaved changes (§15.26, Hyoje 16 Dec: keep a draft alive while checking
// Calendar or Search) is drawn the same way, in one slot: left through the menu bar it waits
// hidden, and a chip in the bar brings it back. Saved, cancelled or with nothing unsaved, it
// is let go as before.

import dynamic from 'next/dynamic';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ComponentType, type ReactNode } from 'react';
import { KEPT_PATHS, changesData, isFormPath, keptOf, keptStore, stepsOver, type KeptPath } from '@/lib/kept/store';
import { KeptContext, KeptDraftContext } from '@/lib/kept/hooks';

const PAGES: Record<KeptPath, ComponentType> = {
  '/entry': dynamic(() => import('@/app/entry/page')),
  '/calendar': dynamic(() => import('@/app/calendar/page')),
  '/insights': dynamic(() => import('@/app/insights/page')),
  '/search': dynamic(() => import('@/app/search/page')),
  '/spending': dynamic(() => import('@/app/spending/page')),
};

const FormNew = dynamic(() => import('@/app/entry/new/page'));
const FormEdit = dynamic(() => import('@/app/entry/edit/page'));
const Editor = dynamic(() => import('@/app/records/_components/RecordEditor').then(m => m.RecordEditor));

/** The form page for a path (the same components as the routes). */
function FormFor({ path }: { path: string }) {
  if (path === '/entry/new') return <FormNew />;
  if (path === '/entry/edit') return <FormEdit />;
  const plan = /^\/entry\/plan\/([^/]+)$/.exec(path);
  if (plan) return <Editor id={decodeURIComponent(plan[1])} mode="plan" />;
  const rec = /^\/records\/([^/]+)$/.exec(path);
  if (rec) return <Editor id={decodeURIComponent(rec[1])} />;
  return null;
}

interface Slot { key: number; url: string; path: string }
const SHOWN = { shown: true, rev: 0 }, HIDDEN = { shown: false, rev: 0 };

/** The one form slot. Its own Suspense: it reads the query (which form, which record). */
function FormSlot({ pathname }: { pathname: string }) {
  const query = useSearchParams().toString();
  const url = isFormPath(pathname) ? pathname + (query ? `?${query}` : '') : null;
  const draft = useSyncExternalStore(keptStore.subscribe, () => keptStore.get().draft, () => null);
  const [slot, setSlot] = useState<Slot | null>(url ? { key: 1, url, path: pathname } : null);
  const wasOnForm = useRef<string | null>(url ? pathname : null);
  const router = useRouter();
  // Back / Forward onto a form that isn't the waiting draft — one already saved, cancelled,
  // discarded or left unchanged (Hyoje, 16 Dec: “new New / Edit forms appear when I go back”):
  // stepped over, so Back only ever brings back the draft.
  // A pop-up of the form closes through Back too, at the same address: not an arrival, so it must
  // not step back (Hyoje, 17 Dec). Next may have drawn the new page before this listener runs
  // (measured 16 and 17 Dec; asking for the capture phase doesn't change it), so the address
  // counts as just changed when it changed after the Back event was made.
  const at = useRef<{ url: string; since: number } | null>(null);
  useEffect(() => { at.current = { url: window.location.pathname + window.location.search, since: performance.now() }; }, [pathname, query]);
  const stepping = useRef(false);
  useEffect(() => {
    const on = (e: PopStateEvent) => {
      const here = window.location.pathname + window.location.search;
      const from = at.current && at.current.since < e.timeStamp ? at.current.url : null;   // null: drawn during this Back
      stepping.current = stepsOver(from, here, keptStore.get().draft, stepping.current) && window.history.length > 1;
      if (stepping.current) window.history.back();
    };
    window.addEventListener('popstate', on);
    return () => window.removeEventListener('popstate', on);
  }, []);
  const waiting = !!(slot && draft && draft.url === slot.url && draft.dirty);
  // Another form while a draft waits: asked first (below); until then the draft stays.
  const asking = !!(url && slot && slot.url !== url && waiting && !(wasOnForm.current === pathname && slot.path === pathname));
  if (url && !asking) {
    if (!slot) setSlot({ key: 1, url, path: pathname });
    else if (slot.url !== url) {
      // The same form changing its own query stays the same form; anything else is a new one.
      if (wasOnForm.current === pathname && slot.path === pathname) setSlot({ ...slot, url });
      else setSlot({ key: slot.key + 1, url, path: pathname });
    }
  } else if (!url && slot && !waiting) {
    setSlot(null);   // left with nothing unsaved: let go, as before
  }
  useEffect(() => {
    if (!asking || !slot || !draft) return;
    if (window.confirm(`Discard the unsaved ${draft.label}?`)) keptStore.dropDraft(draft.url);
    else router.replace(slot.url);   // back to the draft
  }, [asking]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { wasOnForm.current = url ? pathname : null; }, [url, pathname]);
  if (!slot) return null;
  const on = !!url && !asking;
  return (
    <div key={slot.key} hidden={!on} className={on ? 'flex-1 flex flex-col' : undefined} data-kept-form="">
      <KeptContext.Provider value={on ? SHOWN : HIDDEN}>
        <KeptDraftContext.Provider value={slot.url}>
          <Suspense fallback={null}><FormFor path={slot.path} /></Suspense>
        </KeptDraftContext.Provider>
      </KeptContext.Provider>
    </div>
  );
}

/** Notes a saved change (any write to our API) once per page load. */
function useWatchWrites(current: React.MutableRefObject<KeptPath | null>) {
  useEffect(() => {
    const w = window as any;
    if (w.__fgKeptFetch) return;
    const orig = window.fetch.bind(window);
    w.__fgKeptFetch = true;
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const res = await orig(input, init);
      try {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        const method = init?.method ?? (input instanceof Request ? input.method : 'GET');
        if (res.ok && changesData(method, url)) keptStore.changed(current.current);
      } catch { /* never let this break a request */ }
      return res;
    };
  }, [current]);
}

/** Where each page was left (its own Suspense: reading the query must not hold up the pages). */
function LeftAt({ here }: { here: KeptPath }) {
  const query = useSearchParams().toString();
  useEffect(() => { keptStore.leftAt(here, query ? `${here}?${query}` : here); }, [here, query]);
  return null;
}

export default function KeptPages({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const here = keptOf(pathname);
  const state = useSyncExternalStore(keptStore.subscribe, keptStore.get, keptStore.get);

  // Pages visited so far, in order (mounted from their first visit on).
  const [visited, setVisited] = useState<KeptPath[]>(here ? [here] : []);
  if (here && !visited.includes(here)) setVisited([...visited, here]);
  const seenBefore = useRef(new Set<KeptPath>(here ? [here] : []));

  const current = useRef<KeptPath | null>(here);
  useWatchWrites(current);
  // What the scroll belongs to: a kept page, or the kept form ('#form').
  const scrollKey = here ?? (isFormPath(pathname) ? '#form' : null);
  const scrollOf = useRef<string | null>(scrollKey);


  // Scroll: noted on every click (capture: before the click is handled) and on Back / Forward,
  // for the page on screen. Not from scroll events: on a navigation the browser is at 0 before
  // the new page is drawn (measured 16 Dec), and that 0 would replace the real position.
  useEffect(() => {
    const note = () => { const p = scrollOf.current; if (p) keptStore.saveScroll(p, window.scrollY); };
    document.addEventListener('click', note, true);
    window.addEventListener('popstate', note);
    return () => { document.removeEventListener('click', note, true); window.removeEventListener('popstate', note); };
  }, []);

  // Coming back: reload if needed, and the scroll as it was (after Next's own scroll to the top).
  const prev = useRef<string | null>(scrollKey);
  useLayoutEffect(() => {
    const was = prev.current;
    prev.current = scrollKey;
    scrollOf.current = scrollKey;
    current.current = here;
    if (!scrollKey || was === scrollKey) return;
    if (here) {
      if (seenBefore.current.has(here)) keptStore.shownAgain(here);
      else seenBefore.current.add(here);
    }
    // The kept form: its place only when coming back to the waiting draft (a new form starts at the top).
    const d = keptStore.get().draft;
    const y = here ? keptStore.get().scroll[here] ?? 0 : d?.dirty ? keptStore.get().scroll['#form'] ?? 0 : 0;
    if (!here && !d?.dirty) return;
    window.scrollTo(0, y);
    const a = requestAnimationFrame(() => {
      window.scrollTo(0, y);
      const b = requestAnimationFrame(() => window.scrollTo(0, y));
      cleanup.current = () => cancelAnimationFrame(b);
    });
    cleanup.current = () => cancelAnimationFrame(a);
  }, [scrollKey]);   // eslint-disable-line react-hooks/exhaustive-deps
  const cleanup = useRef<(() => void) | null>(null);
  useEffect(() => () => cleanup.current?.(), [here]);

  const ctx = useMemo(() => Object.fromEntries(KEPT_PATHS.map(p => [p, { shown: p === here, rev: state.rev[p] ?? 0 }])), [here, state.rev]);

  return (
    <>
      {here && <Suspense fallback={null}><LeftAt here={here} /></Suspense>}
      {visited.map(p => {
        const Page = PAGES[p];
        return (
          <div key={p} hidden={p !== here} className={p === here ? 'flex-1 flex flex-col' : undefined} data-kept={p}>
            <KeptContext.Provider value={ctx[p]}>
              <Suspense fallback={null}><Page /></Suspense>
            </KeptContext.Provider>
          </div>
        );
      })}
      <Suspense fallback={null}><FormSlot pathname={pathname} /></Suspense>
      {!here && !isFormPath(pathname) && children}
    </>
  );
}
