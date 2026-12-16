'use client';
// src/app/insights/_widgets/HowOftenWidget.tsx
//
// How Often (28 Nov 2026, Hyoje; src/lib/insights/how-often.ts).
//
// One card per item (an activity or a record title), like Exercise's item blocks.
// Each card: name · last done · a bar chart — "every N days" over 5y, 3y, 1y, 6m,
// 3m, 1m, then the days since the last time. Every bar draws a thin dashed line from
// its top across to the right edge, so it is easy to see where "since" reached.
// + adds a card (kept in the database until ×). The global filters are not used:
// the windows always end today.

import { useCallback, useEffect, useState } from 'react';
import { WidgetCard } from '../_components/WidgetCard';
import { ItemPicker } from '../_components/ItemPicker';
import { closeModalThen } from '@/app/_components/useBackToClose';
import { localToday } from '../_components/charts/CalendarHeatmap';
import type { WidgetProps } from '../_lib/types';
import { countText } from '@/lib/insights/how-long';
import { useKeptRev } from '@/lib/kept/hooks';
import {
  itemLabel, itemPath, sameItem,
  type HowOftenCard, type HowOftenItem, type WindowStat,
} from '@/lib/insights/how-often';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dayText = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MON[m - 1]} ${y}`;
};
// "every 7.3 days" under ten, whole days above.
const everyText = (v: number) => (v < 10 ? (Math.round(v * 10) / 10).toFixed(1) : String(Math.round(v)));

// ── The chart ─────────────────────────────────────────────────────────────────
//
// Window bars in a pale tint of the accent, "Since" solid, set apart by a thin rule.
// Each window bar's dashed line runs from its top to the right edge, over the bars,
// so it shows where "Since" reached. Numbers sit on a card-coloured chip so a line
// passing behind doesn't cut them.

const CHART_H = 92;     // px, bars area
const LABEL_H = 26;     // px, room above the tallest bar for its number and days done

function Bars({ windows, daysSince }: { windows: WindowStat[]; daysSince: number | null }) {
  const cols = [
    ...windows.map(w => ({ key: w.key, label: w.cut ? `${w.label}*` : w.label, value: w.every, n: w.na ? null : w.done, na: w.na, now: false,
      tip: w.na ? `${w.label}: n/a — it began after this window started`
        : w.every === null ? `${w.label}: not done in ${w.days} days`
        : `${w.label}: ${w.done} of ${w.days} days → every ${everyText(w.every)} days` })),
    { key: 'since', label: 'Since', value: daysSince, n: null, na: false, now: true,
      tip: daysSince === null ? 'Never done' : `${daysSince} ${daysSince === 1 ? 'day' : 'days'} since the last time` },
  ];
  const max = Math.max(1, ...cols.map(c => c.value ?? 0));
  const n = cols.length;
  const y = (v: number) => (v / max) * (CHART_H - LABEL_H);
  const colLeft = (i: number) => `${(i / n) * 100}%`;

  return (
    <div className="flex flex-col gap-1 pt-1">
      <div className="relative" style={{ height: CHART_H }}>
        {/* the rule before "Since" */}
        <div aria-hidden className="absolute top-1 bottom-0 border-l border-stone-200 dark:border-zinc-700"
          style={{ left: colLeft(n - 1) }} />
        {cols.map((c, i) => (
          <div key={c.key} title={c.tip}
            className="absolute bottom-0 flex flex-col items-center justify-end"
            style={{ left: colLeft(i), width: `${100 / n}%`, height: CHART_H }}>
            <span className="relative z-20 mb-1 flex flex-col items-center rounded-sm bg-white dark:bg-zinc-900 tabular-nums tracking-tighter leading-none">
              <span className={c.now
                ? 'text-[11px] font-semibold text-blue-700 dark:text-teal-400'
                : 'text-[10px] text-stone-500 dark:text-zinc-400'}>
                {c.na ? 'n/a' : c.value === null ? '–' : c.now ? c.value : everyText(c.value)}
              </span>
              {/* Days done in the window (Hyoje, 9 Dec: "the number of records" as in How Long). */}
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
        {/* baseline */}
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

function ItemCard({ card, onRemove }: { card: HowOftenCard; onRemove: () => void }) {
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
        {card.last
          ? <>last {dayText(card.last)} · {card.daysSince === 0 ? 'today' : `${card.daysSince}d ago`}</>
          : 'never done'}
      </span>
      <Bars windows={card.windows} daysSince={card.daysSince} />
    </div>
  );
}

// ── The widget ────────────────────────────────────────────────────────────────

export function HowOftenWidget(_: WidgetProps) {
  const [items, setItems] = useState<HowOftenItem[]>([]);
  const [cards, setCards] = useState<HowOftenCard[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const load = useCallback(() => {
    fetch(`/api/insights/how-often?today=${localToday()}`)
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(d => { setItems(d.items ?? []); setCards(d.cards ?? []); setError(null); setLoading(false); })
      .catch(() => { setError('Failed to load data.'); setLoading(false); });
  }, []);
  const rev = useKeptRev();   // kept pages (§15.24): reload after a save elsewhere
  useEffect(() => { load(); }, [load, rev]);

  const save = (next: HowOftenItem[]) => {
    setItems(next);
    // × shows at once; an added card appears when the data comes back.
    setCards(cs => cs?.filter(c => next.some(it => sameItem(it, c.item))) ?? cs);
    fetch('/api/insights/how-often', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: next }),
    }).then(r => { if (!r.ok) throw new Error(); load(); })
      .catch(() => { setError('Failed to save.'); load(); });
  };

  const anyCut = cards?.some(c => c.windows.some(w => w.cut));

  return (
    <WidgetCard title="How Often" floor={1} loading={loading} error={error}>
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-x-4 gap-y-4">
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
          Bars = every N days over the last 5y · 3y · 1y · 6m · 3m · 1m (days ÷ days done; the small number = days done), then the days
          since the last time. Counted by days (a record counts on its end day), up to today; the period and cross filters
          aren&apos;t used.{anyCut && ' * cut at the first time; n/a = it began after that window started.'}
        </p>
      </div>

      {adding && (
        <ItemPicker title="Add to How Often" onClose={() => setAdding(false)}
          isAdded={it => items.some(x => sameItem(x, it))}
          // Close through Back first, then save (the pop-up's history entry goes with it).
          onAdd={it => closeModalThen(() => save([...items, it]))} />
      )}
    </WidgetCard>
  );
}
