'use client';
// src/app/insights/_widgets/HowLongWidget.tsx
//
// How Long (9 Dec 2026, Hyoje; src/lib/insights/how-long.ts): how long something usually
// takes. How Often's sister: the same cards, Add pop-up and chart style.
//
// Each card: name · path · × · "last 25 Nov 2026 · 18m" · a bar per window (5y … 1m) at
// its AVERAGE length, the number of records under the number, then Last (the latest
// record's own length) set apart by a thin rule. Each window bar's dashed line runs to
// the right edge, so Last can be read against it. Numbers on the bars are short ("22m",
// "1.5h", "2.1d"); a tap / hover gives the full length. Two cards per row, as How Often
// (9 Dec; the median was taken away). Windows from before the item began: n/a (windowPlan).

import { useCallback, useEffect, useRef, useState } from 'react';
import { Segmented } from '../_components/Segmented';
import { WidgetCard } from '../_components/WidgetCard';
import { ItemPicker } from '../_components/ItemPicker';
import { closeModalThen } from '@/app/_components/useBackToClose';
import { localToday } from '../_components/charts/CalendarHeatmap';
import { formatDuration } from '@/lib/format/duration';
import type { WidgetProps } from '../_lib/types';
import { itemLabel, itemPath, sameItem, type HowOftenItem } from '@/lib/insights/how-often';
import { countText, shortLength, type HowLongCard, type LengthWindow } from '@/lib/insights/how-long';
import { useKeptRev } from '@/lib/kept/hooks';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dayText = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MON[m - 1]} ${y}`;
};

// ── The chart ─────────────────────────────────────────────────────────────────

const CHART_H = 92;     // px, bars area
const LABEL_H = 26;     // px, room above the tallest bar for its two lines

type Col = { key: string; label: string; value: number | null; n: number | null; na: boolean; now: boolean; tip: string };

function Bars({ windows, last }: { windows: LengthWindow[]; last: HowLongCard['last'] }) {
  const cols: Col[] = [
    ...windows.map(w => ({ key: w.key, label: w.cut ? `${w.label}*` : w.label, value: w.average, n: w.na ? null : w.n, na: w.na, now: false,
      tip: w.na ? `${w.label}: n/a — it began after this window started`
        : w.average === null ? `${w.label}: no records`
        : `${w.label}: ${w.n} ${w.n === 1 ? 'record' : 'records'} · average ${formatDuration(w.average)}` })),
    { key: 'last', label: 'Last', value: last?.seconds ?? null, n: null, na: false, now: true,
      tip: last ? `Last time (${dayText(last.day)}): ${formatDuration(last.seconds)}` : 'No records' },
  ];
  const max = Math.max(1, ...cols.map(c => c.value ?? 0));
  const n = cols.length;
  const y = (v: number) => (v / max) * (CHART_H - LABEL_H);
  const colLeft = (i: number) => `${(i / n) * 100}%`;

  return (
    <div className="flex flex-col gap-1 pt-1">
      <div className="relative" style={{ height: CHART_H }}>
        {/* the rule before "Last" */}
        <div aria-hidden className="absolute top-1 bottom-0 border-l border-stone-200 dark:border-zinc-700"
          style={{ left: colLeft(n - 1) }} />
        {cols.map((c, i) => (
          <div key={c.key} title={c.tip}
            className="absolute bottom-0 flex flex-col items-center justify-end"
            style={{ left: colLeft(i), width: `${100 / n}%`, height: CHART_H }}>
            <span className="relative z-20 mb-1 flex flex-col items-center rounded-sm bg-white dark:bg-zinc-900 tabular-nums tracking-tighter leading-none">
              <span className={c.now
                ? 'text-[11px] font-semibold text-blue-700 dark:text-teal-400'
                : 'text-[10px] text-stone-600 dark:text-zinc-300'}>
                {c.na ? 'n/a' : c.value === null ? '–' : shortLength(c.value)}
              </span>
              {c.n !== null && c.n > 0 && <span className="mt-0.5 text-[9px] text-stone-400 dark:text-zinc-500" data-testid="count">{countText(c.n)}</span>}
            </span>
            {c.value !== null && (
              <div className={`w-[58%] rounded-t-[3px] ${c.now
                ? 'bg-blue-700 dark:bg-teal-400'
                : 'bg-blue-700/15 dark:bg-teal-400/20'}`}
                style={{ height: Math.max(2, y(c.value)) }} />
            )}
          </div>
        ))}
        {cols.map((c, i) => c.now || c.value === null ? null : (
          <div key={`l-${c.key}`} aria-hidden
            className="absolute right-0 z-10 border-t border-dashed border-blue-700/45 dark:border-teal-400/45"
            style={{ left: `calc(${colLeft(i)} + ${100 / n * 0.21}%)`, bottom: y(c.value) }} />
        ))}
        <div className="absolute left-0 right-0 bottom-0 border-t border-stone-300 dark:border-zinc-600" />
      </div>
      <div className="flex">
        {cols.map(c => (
          <span key={c.key} className={`flex-1 text-center text-[10px] ${c.now
            ? 'text-blue-700 dark:text-teal-400 font-medium' : 'text-stone-400 dark:text-zinc-500'}`}>{c.label}</span>
        ))}
      </div>
    </div>
  );
}

// ── One card ──────────────────────────────────────────────────────────────────

function ItemCard({ card, onRemove }: { card: HowLongCard; onRemove: () => void }) {
  const it = card.item;
  return (
    <div className="flex flex-col gap-1 min-w-0">
      <div className="flex items-start gap-1">
        <div className="flex flex-col min-w-0 flex-1">
          <span className="text-[11px] font-medium text-stone-700 dark:text-zinc-200 truncate">{itemLabel(it)}</span>
          <span className="text-[10px] text-stone-400 dark:text-zinc-500 truncate">{itemPath(it)}</span>
        </div>
        <button onClick={onRemove} aria-label={`Remove ${itemLabel(it)}`} title="Remove"
          className="shrink-0 w-5 h-5 -mt-0.5 rounded text-stone-400 hover:text-stone-800 hover:bg-stone-100 dark:text-zinc-500 dark:hover:text-zinc-100 dark:hover:bg-zinc-800 leading-none">×</button>
      </div>
      <span className="text-[10px] text-stone-500 dark:text-zinc-400">
        {card.last ? <>last {dayText(card.last.day)} · {formatDuration(card.last.seconds)}</> : 'no records with a start and end time'}
      </span>
      <Bars windows={card.windows} last={card.last} />
    </div>
  );
}

// ── The widget ────────────────────────────────────────────────────────────────

/** (v4.94, §15.30, Hyoje 18 Dec) Split | Sum as Time Use's: Sum = each record's whole length
 *  (as before, the default); Split = its share by Time Use's Split rules. Kept on this device. */
type Mode = 'split' | 'sum';
const MODES: [Mode, string][] = [['split', 'Split'], ['sum', 'Sum']];
const KEEP = 'fg-how-long-view';
const keptMode = (): Mode => { try { return JSON.parse(localStorage.getItem(KEEP) ?? '{}').mode === 'split' ? 'split' : 'sum'; } catch { return 'sum'; } };

export function HowLongWidget(_: WidgetProps) {
  const [items, setItems] = useState<HowOftenItem[]>([]);
  const [cards, setCards] = useState<HowLongCard[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [mode, setModeState] = useState<Mode | null>(null);
  useEffect(() => { setModeState(keptMode()); }, []);
  // (v4.96, Hyoje 18 Dec: Sum → Split lagged 0.5–0.8 s) While the other mode loads, the cards
  // stay, faded; each mode's answer is kept while the page is open (dropped after a save).
  const [fetching, setFetching] = useState(false);
  const got = useRef<Partial<Record<Mode, { items: HowOftenItem[]; cards: HowLongCard[] }>>>({});
  const setMode = (m: Mode) => {
    setModeState(m);
    try { localStorage.setItem(KEEP, JSON.stringify({ mode: m })); } catch { /* private mode */ }
  };

  const load = useCallback(() => {
    if (!mode) return;
    const kept = got.current[mode];
    if (kept) { setItems(kept.items); setCards(kept.cards); return; }
    setFetching(true);
    fetch(`/api/insights/how-long?today=${localToday()}${mode === 'split' ? '&mode=split' : ''}`)
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(d => {
        got.current[mode] = { items: d.items ?? [], cards: d.cards ?? [] };
        setItems(d.items ?? []); setCards(d.cards ?? []); setError(null); setLoading(false); setFetching(false);
      })
      .catch(() => { setError('Failed to load data.'); setLoading(false); setFetching(false); });
  }, [mode]);
  const rev = useKeptRev();   // kept pages (§15.24): reload after a save elsewhere
  const seenRev = useRef(rev);
  useEffect(() => {
    if (seenRev.current !== rev) { seenRev.current = rev; got.current = {}; }
    load();
  }, [load, rev]);

  const save = (next: HowOftenItem[]) => {
    got.current = {};
    setItems(next);
    setCards(cs => cs?.filter(c => next.some(it => sameItem(it, c.item))) ?? cs);
    fetch('/api/insights/how-long', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: next }),
    }).then(r => { if (!r.ok) throw new Error(); load(); })
      .catch(() => { setError('Failed to save.'); load(); });
  };

  return (
    <WidgetCard title="How Long" floor={1} loading={loading} error={error}>
      <div className="flex flex-col gap-3">
        <div className="flex justify-end">
          <Segmented<Mode> value={mode ?? 'sum'} onChange={setMode} options={MODES} />
        </div>
        <div className={`grid grid-cols-2 gap-x-4 gap-y-4 transition-opacity ${fetching ? 'opacity-40' : ''}`} aria-busy={fetching}>
          {(cards ?? []).map(c => (
            <ItemCard key={JSON.stringify(c.item)} card={c}
              onRemove={() => save(items.filter(it => !sameItem(it, c.item)))} />
          ))}
          <button onClick={() => setAdding(true)}
            className="min-h-[120px] rounded-lg border border-dashed border-stone-300 dark:border-zinc-600 text-stone-400 dark:text-zinc-500 hover:text-stone-700 hover:bg-stone-50 dark:hover:text-zinc-200 dark:hover:bg-zinc-800 text-xs flex flex-col items-center justify-center gap-0.5">
            <span className="text-lg leading-none">+</span>
            <span>Add</span>
          </button>
        </div>
        <p className="text-[9px] text-stone-400 dark:text-zinc-500 leading-snug">
          Bars = the average length over the last 5y · 3y · 1y · 6m · 3m · 1m, with the number of records (small) under
          it; then the last time&apos;s length. Per record (a record counts on its end day), records with a start and end
          time only; the period and cross filters aren&apos;t used. {mode === 'split'
            ? 'Split: each record’s share of its time, as Time Use splits overlaps (interrupt, share, in the background); a record left with none isn’t counted.'
            : 'Sum: each record’s whole length, even where it ran alongside others.'} * cut at the first record; n/a = it began
          after that window started.
        </p>
      </div>

      {adding && (
        <ItemPicker title="Add to How Long" onClose={() => setAdding(false)}
          isAdded={it => items.some(x => sameItem(x, it))}
          onAdd={it => closeModalThen(() => save([...items, it]))} />
      )}
    </WidgetCard>
  );
}
