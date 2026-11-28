'use client';
// src/app/insights/_widgets/HowOftenWidget.tsx
//
// How Often (28 Nov 2026, Hyoje; src/lib/insights/how-often.ts).
//
// One card per item (an activity or a record title), like Exercise's item blocks.
// Each card: name · last done · a bar chart — "every N days" over 5y, 1y, 6m, 3m,
// 1m, then the days since the last time. Every bar draws a thin dashed line from
// its top across to the right edge, so it is easy to see where "since" reached.
// + adds a card (kept in the database until ×). The global filters are not used:
// the windows always end today.

import { useCallback, useEffect, useMemo, useState } from 'react';
import { WidgetCard } from '../_components/WidgetCard';
import { ModalShell } from '../_components/ModalShell';
import { closeModalThen } from '@/app/_components/useBackToClose';
import { Segmented } from '../_components/Segmented';
import { localToday } from '../_components/charts/CalendarHeatmap';
import type { WidgetProps } from '../_lib/types';
import {
  itemLabel, sameItem,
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

const CHART_H = 84;     // px, bars area
const LABEL_H = 12;     // px, room above the tallest bar for its number

function Bars({ windows, daysSince }: { windows: WindowStat[]; daysSince: number | null }) {
  const cols = [
    ...windows.map(w => ({ key: w.key, label: w.cut ? `${w.label}*` : w.label, value: w.every, now: false,
      tip: w.every === null ? `${w.label}: not done in ${w.days} days`
        : `${w.label}: ${w.done} of ${w.days} days → every ${everyText(w.every)} days` })),
    { key: 'since', label: 'Since', value: daysSince, now: true,
      tip: daysSince === null ? 'Never done' : `${daysSince} ${daysSince === 1 ? 'day' : 'days'} since the last time` },
  ];
  const max = Math.max(1, ...cols.map(c => c.value ?? 0));
  const n = cols.length;
  const y = (v: number) => (v / max) * (CHART_H - LABEL_H);

  return (
    <div className="flex flex-col gap-0.5">
      <div className="relative" style={{ height: CHART_H }}>
        {/* baseline */}
        <div className="absolute left-0 right-0 bottom-0 border-t border-stone-200 dark:border-zinc-700" />
        {cols.map((c, i) => (
          <div key={c.key} title={c.tip}
            className="absolute bottom-0 flex flex-col items-center justify-end"
            style={{ left: `${(i / n) * 100}%`, width: `${100 / n}%`, height: CHART_H }}>
            <span className={`relative z-20 px-0.5 rounded-sm bg-white dark:bg-zinc-900 text-[9px] font-mono leading-none mb-0.5 ${c.now
              ? 'text-blue-700 dark:text-teal-400 font-semibold' : 'text-stone-600 dark:text-zinc-300'}`}>
              {c.value === null ? '–' : c.now ? c.value : everyText(c.value)}
            </span>
            {c.value !== null && (
              <div className={`w-[70%] rounded-t-sm ${c.now
                ? 'bg-blue-700 dark:bg-teal-400'
                : 'bg-stone-300 dark:bg-zinc-600'}`}
                style={{ height: Math.max(1, y(c.value)) }} />
            )}
          </div>
        ))}
        {/* The reference lines, drawn over the bars so they show where they cross "Since":
            from each window bar's left edge to the chart's right edge. */}
        {cols.map((c, i) => c.now || c.value === null ? null : (
          <div key={`l-${c.key}`} aria-hidden
            className="absolute right-0 z-10 border-t border-dashed border-stone-500/70 dark:border-zinc-400/70"
            style={{ left: `${(i / n) * 100 + 1.5}%`, bottom: y(c.value) }} />
        ))}
      </div>
      <div className="flex">
        {cols.map(c => (
          <span key={c.key} className={`flex-1 text-center text-[9px] ${c.now
            ? 'text-blue-700 dark:text-teal-400' : 'text-stone-400 dark:text-zinc-500'}`}>{c.label}</span>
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
          <span className="text-[10px] text-stone-400 dark:text-zinc-500 truncate">
            {it.kind === 'activity' ? it.category : 'Title'}
          </span>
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

// ── The Add picker ────────────────────────────────────────────────────────────

type Kind = 'activity' | 'title';

function AddPicker({ items, onAdd, onClose }: {
  items: HowOftenItem[];
  onAdd: (it: HowOftenItem) => void;
  onClose: () => void;
}) {
  const [kind, setKind] = useState<Kind>('activity');
  const [activities, setActivities] = useState<{ category: string; name: string }[] | null>(null);
  const [category, setCategory] = useState('');
  const [name, setName] = useState('');
  const [q, setQ] = useState('');
  const [titles, setTitles] = useState<{ title: string; count: number }[] | null>(null);

  useEffect(() => {
    fetch('/api/insights/how-often?options=1').then(r => r.json())
      .then(d => setActivities(d.activities ?? [])).catch(() => setActivities([]));
  }, []);

  // Title search, 300 ms after the last key.
  useEffect(() => {
    if (kind !== 'title' || !q.trim()) { setTitles(null); return; }
    const t = setTimeout(() => {
      fetch(`/api/insights/how-often?titles=${encodeURIComponent(q.trim())}`).then(r => r.json())
        .then(d => setTitles(d.titles ?? [])).catch(() => setTitles([]));
    }, 300);
    return () => clearTimeout(t);
  }, [q, kind]);

  const cats = useMemo(() => [...new Set((activities ?? []).map(a => a.category))]
    .sort((a, b) => a.localeCompare(b, 'ko')), [activities]);
  const names = useMemo(() => (activities ?? []).filter(a => a.category === category).map(a => a.name),
    [activities, category]);
  const has = (it: HowOftenItem) => items.some(x => sameItem(x, it));

  const sel = 'w-full min-w-0 border border-stone-200 dark:border-zinc-700 rounded px-1.5 py-1 text-xs bg-white dark:bg-zinc-900 text-stone-700 dark:text-zinc-200';
  const btn = 'shrink-0 border border-stone-300 dark:border-zinc-600 rounded px-2 py-1 text-xs text-stone-700 dark:text-zinc-200 hover:bg-stone-50 dark:hover:bg-zinc-800 disabled:opacity-40';

  return (
    <ModalShell title="Add to How Often" onClose={onClose}>
      <Segmented value={kind} onChange={setKind} options={[['activity', 'Activity'], ['title', 'Title']]} />
      {kind === 'activity' ? (
        activities === null ? <p className="text-xs text-stone-400">Loading…</p> : (
          <div className="flex flex-col gap-1.5">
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
          </div>
        )
      ) : (
        <div className="flex flex-col gap-1.5">
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search titles…" autoFocus
            className={sel} aria-label="Search titles" />
          <p className="text-[10px] text-stone-400 dark:text-zinc-500">The whole title must match (spaces at the ends don't matter).</p>
          {titles !== null && (titles.length === 0
            ? <p className="text-xs text-stone-400 dark:text-zinc-500">No titles found.</p>
            : (
              <div className="flex flex-col max-h-[50vh] overflow-y-auto -mx-1">
                {titles.map(t => {
                  const it: HowOftenItem = { kind: 'title', title: t.title };
                  const added = has(it);
                  return (
                    <button key={t.title} disabled={added} onClick={() => onAdd(it)}
                      className="flex items-center justify-between gap-2 px-1 py-1 rounded text-left text-xs text-stone-700 dark:text-zinc-200 hover:bg-stone-50 dark:hover:bg-zinc-800 disabled:opacity-40">
                      <span className="truncate">{t.title}</span>
                      <span className="shrink-0 font-mono text-[10px] text-stone-400 dark:text-zinc-500">{added ? 'added' : t.count}</span>
                    </button>
                  );
                })}
              </div>
            ))}
        </div>
      )}
    </ModalShell>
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
  useEffect(() => { load(); }, [load]);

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
          Bars = every N days over the last 5y · 1y · 6m · 3m · 1m (days ÷ days done), then the days since the
          last time. Counted by days, up to today; the period and cross filters aren&apos;t used.
          {anyCut && ' * cut at your first record.'}
        </p>
      </div>

      {adding && (
        <AddPicker items={items} onClose={() => setAdding(false)}
          // Close through Back first, then save (the pop-up's history entry goes with it).
          onAdd={it => closeModalThen(() => save([...items, it]))} />
      )}
    </WidgetCard>
  );
}
