'use client';
// Started at… / Done at… / Ended at… (Design §15.29, Hyoje 18 Dec): the day and time picked in a
// small box over Now, opened from a long-press menu. Filled in for you (allday.ts suggestAt);
// Save is off while the time can't be saved (still to come, before the start). Back, Escape or
// a tap outside closes it, as the menu does.
import { useEffect, useState } from 'react';
import { useBackToClose } from '@/app/_components/useBackToClose';
import { fromInputTime, toInputTime, type DayTime } from '@/lib/entry/allday';

export function AtBox({ title, label, first, min, max, problem, onSave, onClose }: {
  title: string; label: string; first: DayTime; min?: string; max: string;
  problem: (picked: DayTime) => string | null;
  onSave: (picked: DayTime) => void; onClose: () => void;
}) {
  const dismiss = useBackToClose(onClose);
  const [date, setDate] = useState(first.date);
  const [hour, setHour] = useState(first.hour);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') dismiss(); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [dismiss]);
  const why = problem({ date, hour });
  const field = 'w-full rounded border border-stone-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 px-2 py-1.5 text-sm text-stone-800 dark:text-zinc-100';
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/30" onClick={() => dismiss()}>
      <form role="dialog" aria-label={`${label} — ${title}`} onClick={e => e.stopPropagation()}
        onSubmit={e => { e.preventDefault(); if (!why) dismiss(() => onSave({ date, hour })); }}
        className="w-full max-w-md m-2 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 shadow-xl overflow-hidden">
        <p className="px-4 pt-3 text-xs text-stone-500 dark:text-zinc-400 truncate">{title}</p>
        <p className="px-4 pt-1 pb-2 text-sm font-medium text-stone-800 dark:text-zinc-100">{label}</p>
        <div className="px-4 pb-2 flex gap-2">
          <label className="flex-1 min-w-0 text-xs text-stone-500 dark:text-zinc-400">Day
            <input type="date" value={date} min={min} max={max} onChange={e => setDate(e.target.value)} className={field} />
          </label>
          <label className="w-28 shrink-0 text-xs text-stone-500 dark:text-zinc-400">Time
            <input type="time" value={toInputTime(hour)} onChange={e => setHour(fromInputTime(e.target.value))} className={field} autoFocus />
          </label>
        </div>
        <p className="px-4 pb-2 min-h-5 text-xs text-red-700 dark:text-red-300">{why ?? ''}</p>
        <div className="flex border-t border-stone-200 dark:border-zinc-700">
          <button type="button" onClick={() => dismiss()} className="flex-1 px-4 py-3 text-sm font-medium text-stone-600 dark:text-zinc-300 hover:bg-stone-50 dark:hover:bg-zinc-800">Cancel</button>
          <button type="submit" disabled={!!why} className="flex-1 px-4 py-3 border-l border-stone-200 dark:border-zinc-700 text-sm font-semibold text-stone-800 dark:text-zinc-100 hover:bg-stone-50 dark:hover:bg-zinc-800 disabled:opacity-40">Save</button>
        </div>
      </form>
    </div>
  );
}
