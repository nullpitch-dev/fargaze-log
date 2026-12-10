'use client';
// The user's base currency (names.baseCurrency, 10 Dec 2026) for pages outside Insights' NamesProvider
// — the detail pane, Spending, Search. One fetch per page load, shared; the last answer is kept
// on the device so the right symbol shows at once (and offline). KRW until known.

import { useEffect, useState } from 'react';
import { DEFAULT_NAMES } from '@/lib/names/names';

const KEY = 'fg-base-currency';
let known: string | null = null;
let asking: Promise<string> | null = null;

function saved(): string {
  if (known) return known;
  try { return localStorage.getItem(KEY) || DEFAULT_NAMES.baseCurrency; } catch { return DEFAULT_NAMES.baseCurrency; }
}

function ask(): Promise<string> {
  asking ??= fetch('/api/names')
    .then(r => (r.ok ? r.json() : null))
    .then(n => {
      const c = typeof n?.baseCurrency === 'string' && n.baseCurrency ? n.baseCurrency : saved();
      known = c;
      try { localStorage.setItem(KEY, c); } catch { /* none */ }
      return c;
    })
    .catch(() => saved());
  return asking;
}

export function useBaseCurrency(): string {
  const [code, setCode] = useState<string>(() => known ?? DEFAULT_NAMES.baseCurrency);
  useEffect(() => {
    setCode(saved());
    let live = true;
    ask().then(c => { if (live) setCode(c); });
    return () => { live = false; };
  }, []);
  return code;
}
