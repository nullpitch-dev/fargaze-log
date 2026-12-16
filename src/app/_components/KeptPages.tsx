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

import dynamic from 'next/dynamic';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ComponentType, type ReactNode } from 'react';
import { KEPT_PATHS, changesData, keptOf, keptStore, type KeptPath } from '@/lib/kept/store';
import { KeptContext } from '@/lib/kept/hooks';

const PAGES: Record<KeptPath, ComponentType> = {
  '/entry': dynamic(() => import('@/app/entry/page')),
  '/calendar': dynamic(() => import('@/app/calendar/page')),
  '/insights': dynamic(() => import('@/app/insights/page')),
  '/search': dynamic(() => import('@/app/search/page')),
  '/spending': dynamic(() => import('@/app/spending/page')),
};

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


  // Scroll: noted on every click (capture: before the click is handled) and on Back / Forward,
  // for the page on screen. Not from scroll events: on a navigation the browser is at 0 before
  // the new page is drawn (measured 16 Dec), and that 0 would replace the real position.
  useEffect(() => {
    const note = () => { const p = current.current; if (p) keptStore.saveScroll(p, window.scrollY); };
    document.addEventListener('click', note, true);
    window.addEventListener('popstate', note);
    return () => { document.removeEventListener('click', note, true); window.removeEventListener('popstate', note); };
  }, []);

  // Coming back: reload if needed, and the scroll as it was (after Next's own scroll to the top).
  const prev = useRef<KeptPath | null>(here);
  useLayoutEffect(() => {
    const was = prev.current;
    prev.current = here;
    current.current = here;
    if (!here || was === here) return;
    if (seenBefore.current.has(here)) keptStore.shownAgain(here);
    else seenBefore.current.add(here);
    const y = keptStore.get().scroll[here] ?? 0;
    window.scrollTo(0, y);
    const a = requestAnimationFrame(() => {
      window.scrollTo(0, y);
      const b = requestAnimationFrame(() => window.scrollTo(0, y));
      cleanup.current = () => cancelAnimationFrame(b);
    });
    cleanup.current = () => cancelAnimationFrame(a);
  }, [here]);   // eslint-disable-line react-hooks/exhaustive-deps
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
      {!here && children}
    </>
  );
}
