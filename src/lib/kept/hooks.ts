'use client';

// Kept pages (§15.24): what a page asks of the shell. Outside the shell (a page rendered on
// its own, a test) every page counts as shown, with rev 0 — the old behaviour.

import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useSearchParams, type ReadonlyURLSearchParams } from 'next/navigation';

export interface KeptPage { shown: boolean; rev: number }
export const KeptContext = createContext<KeptPage>({ shown: true, rev: 0 });

/** Whether this page is the one on screen (a hidden kept page: pause timers, keys, listeners). */
export const useShown = () => useContext(KeptContext).shown;

/** Bumped when this page comes back and must reload its data: put it in the loading effects' deps. */
export const useKeptRev = () => useContext(KeptContext).rev;

/**
 * useSearchParams, held while the page is hidden: the address bar then belongs to another
 * page, and its query must not reach this one (Calendar keeps its view and day in the query).
 */
export function useKeptSearchParams(): ReadonlyURLSearchParams {
  const live = useSearchParams();
  const shown = useShown();
  const [held, setHeld] = useState(live);
  if (shown && held !== live) setHeld(live);
  return shown ? live : held;
}

/** The kept form's slot (§15.26): set by the shell around a form page; null elsewhere. */
export const KeptDraftContext = createContext<string | null>(null);

/** The url of the slot this form is kept in (null: not kept — a form shown some other way). */
export const useKeptDraftUrl = () => useContext(KeptDraftContext);

/** Runs `fn` when this page is hidden (kept pages): a one-off menu or picker closes when you
 *  leave its page, like Now's Copy recent list (sweep, Hyoje 17 Dec). */
export function useWhenHidden(fn: () => void) {
  const shown = useShown();
  const ref = useRef(fn);
  useEffect(() => { ref.current = fn; });
  useEffect(() => { if (!shown) ref.current(); }, [shown]);
}
