'use client';
// src/app/insights/_widgets/SinceThenWidget.tsx
//
// Since Then (28 Nov 2026, Hyoje; src/lib/insights/since-then.ts).
//
// A small grid of cards (2 per row, 3 when the widget is wide). Each card: the item,
// First or Last, the time since in years / months / days, the total days and the date,
// and a quiet note when a round number is near. + adds a card (First or Last, then the
// shared picker); × removes it. The global filters are not used: counted up to today.

import { useCallback, useEffect, useState } from 'react';
import { WidgetCard } from '../_components/WidgetCard';
import { ItemPicker } from '../_components/ItemPicker';
import { Segmented } from '../_components/Segmented';
import { closeModalThen } from '@/app/_components/useBackToClose';
import { localToday } from '../_components/charts/CalendarHeatmap';
import type { WidgetProps } from '../_lib/types';
import { itemLabel, itemPath } from '@/lib/insights/how-often';
import { sameSince, type SinceCard, type SinceFrom, type SinceItem } from '@/lib/insights/since-then';
import { useKeptRev } from '@/lib/kept/hooks';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dayText = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MON[m - 1]} ${y}`;
};

/** "8y 8m 25d"; zero parts left out; "Today" for 0. */
function ymdText(v: { y: number; m: number; d: number }): string {
  const parts = [v.y && `${v.y}y`, v.m && `${v.m}m`, v.d && `${v.d}d`].filter(Boolean);
  return parts.length ? parts.join(' ') : 'Today';
}

function Card({ card, onRemove }: { card: SinceCard; onRemove: () => void }) {
  const it = card.item;
  return (
    <div className="flex flex-col gap-0.5 min-w-0 rounded-lg border border-stone-100 dark:border-zinc-800 p-2">
      <div className="flex items-start gap-1">
        <div className="flex flex-col min-w-0 flex-1">
          <span className="text-[11px] font-medium text-stone-700 dark:text-zinc-200 truncate">{itemLabel(it)}</span>
          <span className="text-[10px] text-stone-400 dark:text-zinc-500 truncate">
            <span className="uppercase tracking-wide text-[9px] text-blue-700 dark:text-teal-400">{it.from === 'first' ? 'First' : 'Last'}</span>
            {' · '}{itemPath(it)}
          </span>
        </div>
        <button onClick={onRemove} aria-label={`Remove ${itemLabel(it)}`} title="Remove"
          className="shrink-0 w-5 h-5 -mt-0.5 -mr-1 rounded text-stone-400 hover:text-stone-800 hover:bg-stone-100 dark:text-zinc-500 dark:hover:text-zinc-100 dark:hover:bg-zinc-800 leading-none">×</button>
      </div>
      {card.ymd && card.date ? (
        <>
          <span className="mt-1 text-base font-semibold font-mono leading-tight text-stone-900 dark:text-zinc-50">
            {ymdText(card.ymd)}
          </span>
          <span className="text-[10px] text-stone-500 dark:text-zinc-400">
            {card.days!.toLocaleString('en-GB')} {card.days === 1 ? 'day' : 'days'} · {it.from === 'first' ? 'first' : 'last'} {dayText(card.date)}
          </span>
          {card.note && (
            <span className="text-[10px] text-blue-700 dark:text-teal-400">{card.note}</span>
          )}
        </>
      ) : (
        <span className="mt-1 text-[11px] text-stone-400 dark:text-zinc-500">No record yet</span>
      )}
    </div>
  );
}

export function SinceThenWidget(_: WidgetProps) {
  const [items, setItems] = useState<SinceItem[]>([]);
  const [cards, setCards] = useState<SinceCard[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [from, setFrom] = useState<SinceFrom>('last');

  const load = useCallback(() => {
    fetch(`/api/insights/since-then?today=${localToday()}`)
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(d => { setItems(d.items ?? []); setCards(d.cards ?? []); setError(null); setLoading(false); })
      .catch(() => { setError('Failed to load data.'); setLoading(false); });
  }, []);
  const rev = useKeptRev();   // kept pages (§15.24): reload after a save elsewhere
  useEffect(() => { load(); }, [load, rev]);

  const save = (next: SinceItem[]) => {
    setItems(next);
    // × shows at once; an added card appears when the data comes back.
    setCards(cs => cs?.filter(c => next.some(it => sameSince(it, c.item))) ?? cs);
    fetch('/api/insights/since-then', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: next }),
    }).then(r => { if (!r.ok) throw new Error(); load(); })
      .catch(() => { setError('Failed to save.'); load(); });
  };

  return (
    <WidgetCard title="Since Then" floor={1} loading={loading} error={error}>
      <div className="@container flex flex-col gap-3">
        <div className="grid grid-cols-2 @[34rem]:grid-cols-3 gap-2">
          {(cards ?? []).map(c => (
            <Card key={JSON.stringify(c.item)} card={c}
              onRemove={() => save(items.filter(it => !sameSince(it, c.item)))} />
          ))}
          <button onClick={() => setAdding(true)}
            className="min-h-[88px] rounded-lg border border-dashed border-stone-300 dark:border-zinc-600 text-stone-400 dark:text-zinc-500 hover:text-stone-700 hover:bg-stone-50 dark:hover:text-zinc-200 dark:hover:bg-zinc-800 text-xs flex flex-col items-center justify-center gap-0.5">
            <span className="text-lg leading-none">+</span>
            <span>Add</span>
          </button>
        </div>
        <p className="text-[9px] text-stone-400 dark:text-zinc-500 leading-snug">
          First = since the first record started; Last = since the last record ended. Counted up to today;
          the period and cross filters aren&apos;t used.
        </p>
      </div>

      {adding && (
        <ItemPicker title="Add to Since Then" onClose={() => setAdding(false)}
          top={(
            <div className="flex flex-col gap-1">
              <Segmented value={from} onChange={setFrom} options={[['first', 'Since first'], ['last', 'Since last']]} />
              <p className="text-[10px] text-stone-400 dark:text-zinc-500">
                {from === 'first'
                  ? 'Counts from the day the earliest record started (e.g. since you started taking something).'
                  : 'Counts from the day the latest record ended (e.g. 금주 = since the last 음주).'}
              </p>
            </div>
          )}
          isAdded={it => items.some(x => sameSince(x, { ...it, from }))}
          // Close through Back first, then save (the pop-up's history entry goes with it).
          onAdd={it => closeModalThen(() => save([...items, { ...it, from }]))} />
      )}
    </WidgetCard>
  );
}
