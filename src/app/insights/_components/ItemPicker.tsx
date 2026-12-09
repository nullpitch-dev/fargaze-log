'use client';
// src/app/insights/_components/ItemPicker.tsx
//
// The Add pop-up of How Often, How Long (9 Dec) and Since Then: pick an activity or a record title.

import React, { useEffect, useMemo, useState } from 'react';
import { ModalShell } from './ModalShell';
import { itemLabel, itemPath, kindLabel, type HowOftenItem } from '@/lib/insights/how-often';

// ── The Add picker ────────────────────────────────────────────────────────────
//
// Shared by How Often and Since Then (28 Nov). One search box over category › activity
// › title (Hyoje): activities whose name or category contains the text, then titles
// containing it. Below it, the old way still works: pick a category, then an activity.
// `top` puts extra controls above the search (Since Then's First | Last).

interface Hit { item: HowOftenItem; count?: number }

export function ItemPicker({ title, isAdded, onAdd, onClose, top }: {
  title: string;
  isAdded: (it: HowOftenItem) => boolean;
  onAdd: (it: HowOftenItem) => void;
  onClose: () => void;
  top?: React.ReactNode;
}) {
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [activities, setActivities] = useState<{ category: string; name: string }[] | null>(null);
  const [category, setCategory] = useState('');
  const [name, setName] = useState('');

  useEffect(() => {
    fetch('/api/insights/how-often?options=1').then(r => r.json())
      .then(d => setActivities(d.activities ?? [])).catch(() => setActivities([]));
  }, []);

  // Search, 300 ms after the last key.
  useEffect(() => {
    if (!q.trim()) { setHits(null); return; }
    const t = setTimeout(() => {
      fetch(`/api/insights/how-often?q=${encodeURIComponent(q.trim())}`).then(r => r.json())
        .then(d => setHits(d.hits ?? [])).catch(() => setHits([]));
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const cats = useMemo(() => [...new Set((activities ?? []).map(a => a.category))]
    .sort((a, b) => a.localeCompare(b, 'ko')), [activities]);
  const names = useMemo(() => (activities ?? []).filter(a => a.category === category).map(a => a.name),
    [activities, category]);
  const has = isAdded;

  const sel = 'w-full min-w-0 border border-stone-200 dark:border-zinc-700 rounded px-1.5 py-1 text-xs bg-white dark:bg-zinc-900 text-stone-700 dark:text-zinc-200';
  const btn = 'shrink-0 border border-stone-300 dark:border-zinc-600 rounded px-2 py-1 text-xs text-stone-700 dark:text-zinc-200 hover:bg-stone-50 dark:hover:bg-zinc-800 disabled:opacity-40';
  const tag = 'shrink-0 text-[9px] uppercase tracking-wide rounded px-1 py-px border';

  return (
    <ModalShell title={title} onClose={onClose}>
      {top}
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search activities and titles…" autoFocus
        className={sel} aria-label="Search activities and titles" />

      {hits !== null && (hits.length === 0
        ? <p className="text-xs text-stone-400 dark:text-zinc-500">Nothing found.</p>
        : (
          <div className="flex flex-col max-h-[50vh] overflow-y-auto -mx-1">
            {hits.map(h => {
              const it = h.item;
              const added = has(it);
              return (
                <button key={JSON.stringify(it)} disabled={added} onClick={() => onAdd(it)}
                  className="flex items-center gap-2 px-1 py-1.5 rounded text-left hover:bg-stone-50 dark:hover:bg-zinc-800 disabled:opacity-40">
                  <span className={`${tag} ${it.kind === 'activity'
                    ? 'border-blue-200 text-blue-700 dark:border-teal-800 dark:text-teal-400'
                    : it.kind === 'keyword'
                      ? 'border-amber-200 text-amber-700 dark:border-amber-800 dark:text-amber-400'
                      : 'border-stone-200 text-stone-500 dark:border-zinc-700 dark:text-zinc-400'}`}>
                    {kindLabel(it)}
                  </span>
                  <span className="flex flex-col min-w-0 flex-1">
                    <span className="text-xs text-stone-700 dark:text-zinc-200 truncate">{itemLabel(it)}</span>
                    <span className="text-[10px] text-stone-400 dark:text-zinc-500 truncate">{itemPath(it)}</span>
                  </span>
                  <span className="shrink-0 font-mono text-[10px] text-stone-400 dark:text-zinc-500">
                    {added ? 'added' : h.count ?? ''}
                  </span>
                </button>
              );
            })}
          </div>
        ))}

      {!q.trim() && (
        <div className="flex flex-col gap-1.5 pt-1 border-t border-stone-100 dark:border-zinc-800">
          <p className="text-[10px] text-stone-400 dark:text-zinc-500">Or pick an activity:</p>
          {activities === null ? <p className="text-xs text-stone-400">Loading…</p> : (
            <>
              <select value={category} onChange={e => { setCategory(e.target.value); setName(''); }} className={sel} aria-label="Category">
                <option value="">Category…</option>
                {cats.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              {category && (
                <div className="flex gap-1">
                  <select value={name} onChange={e => setName(e.target.value)} className={sel} aria-label="Activity">
                    <option value="">Activity…</option>
                    {names.map(n => <option key={n} value={n}>{n}</option>)}
                  </select>
                  <button className={btn} disabled={!name || has({ kind: 'activity', category, name })}
                    onClick={() => onAdd({ kind: 'activity', category, name })}>Add</button>
                </div>
              )}
            </>
          )}
        </div>
      )}
      <p className="text-[10px] text-stone-400 dark:text-zinc-500">Title: the whole title must match, under its own activity. Contains: any title of that activity with the text in it (any case).</p>
    </ModalShell>
  );
}

