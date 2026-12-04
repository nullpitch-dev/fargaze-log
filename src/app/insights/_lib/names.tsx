'use client';
// The user's names (src/lib/names/names.ts) for the Insights widgets' labels (4 Dec):
// loaded once per visit by NamesProvider (Insights page) and read with useNames().
// Until they arrive the defaults stand in — the labels only; every number comes from
// the server, which uses the real names.
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { DEFAULT_NAMES, type Names } from '@/lib/names/names';

const Ctx = createContext<Names>(DEFAULT_NAMES);

export function NamesProvider({ children }: { children: ReactNode }) {
  const [names, setNames] = useState<Names>(DEFAULT_NAMES);
  useEffect(() => {
    let live = true;
    fetch('/api/names').then(r => (r.ok ? r.json() : null)).then(n => { if (live && n) setNames(n); }).catch(() => {});
    return () => { live = false; };
  }, []);
  return <Ctx.Provider value={names}>{children}</Ctx.Provider>;
}

export const useNames = () => useContext(Ctx);

/** Bowel quality colours by position in the user's list (hardest first): normal blues,
 *  loose reds, hard ambers — and the display order normal → loose → hard (Bowel widget).
 *  A list of another length gets no fixed colours (the widget's fallback colour). */
export function bowelQualityColours(q: string[]): { order: string[]; colors: Record<string, string> } {
  if (q.length !== 9) return { order: [...q], colors: {} };
  const [rabbit, hard, dry, guess, good, ok, soft, loose, diarrhoea] = q;
  return {
    order: [good, ok, soft, loose, diarrhoea, guess, dry, hard, rabbit],
    colors: {
      [good]: '#3b82f6', [ok]: '#93c5fd',
      [soft]: '#fca5a5', [loose]: '#f87171', [diarrhoea]: '#dc2626',
      [guess]: '#fde68a', [dry]: '#fbbf24', [hard]: '#d97706', [rabbit]: '#92400e',
    },
  };
}

/** How it went: easy / urgent / hard colours by position (names.bowelHow). */
export function bowelHowColours(h: string[]): Record<string, string> {
  const c = ['#3b82f6', '#f87171', '#fbbf24'];
  return Object.fromEntries(h.slice(0, 3).map((x, i) => [x, c[i]]));
}
