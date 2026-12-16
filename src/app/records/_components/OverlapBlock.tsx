'use client';

// The form's Overlaps block (Hyoje, 5 Dec; Design §15.17). Shown in the Time section whenever the
// record's span meets other records:
//   (a) its own start — "At 08:10 개발 was running: Interrupt / Share" (the form's `overlap`);
//   (b) each record that started while it ran — "개발 started at 08:30: it interrupted this / it
//       shared" (saved onto those records after the form is saved).
// Asked of the server (/api/entry/overlaps/check) whenever the times change; checked once more on
// Save (overlapsChanged). No signal: a note — the choice is made later from the inferred rule.

import { useEffect, useRef, useState } from 'react';
import type { RecordForm } from '@/lib/records/form';
import { fetchWithin } from '@/lib/offline/outbox';
import { isOverlap } from '@/lib/entry/layers';

export type OverlapChoice = 'interrupt' | 'share' | 'background';
interface Who { id: string; name: string; title: string }
export interface OverlapInfo {
  applies: boolean;
  /** (§15.25, 16 Dec) the cross activity a new record starts with, read with the same request */
  cross?: { value: string; from: 'period' | 'previous' | 'default'; period?: string } | null;
  atStart: { top: Who[]; inferred: OverlapChoice | null };
  during: { id: string; name: string; title: string; date: string; hour: string; timezone: string; top: Who[]; stored: OverlapChoice | null; inferred: OverlapChoice }[];
}

/** What the questions depend on: the times and what decides whether it counts. */
export function overlapKey(f: RecordForm): string {
  return JSON.stringify([f.start, f.end, f.activity.name, f.activity.relationship, f.activity.crossActivity, f.location.activity, (f.people ?? []).map(p => p.method)]);
}
/** Which questions were shown: if Save finds others, it shows them first. */
export const questionsKey = (i: OverlapInfo | null) =>
  i ? JSON.stringify([i.atStart.top.map(w => w.id), i.during.map(d => d.id)]) : '';

export async function checkOverlaps(form: RecordForm, selfId?: string, ms = 8000): Promise<OverlapInfo> {
  const r = await fetchWithin('/api/entry/overlaps/check', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ form, selfId }, (k, x) => (k === 'portion' ? undefined : x)),
  }, ms);
  const b = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(b.error ?? `HTTP ${r.status}`);
  return b as OverlapInfo;
}

/** The choice in effect: the one made, any of the three; else the suggestion; else interrupt.
 *  Used by the block and by the form's Save (5 Dec: Save had known only two, so "background"
 *  was saved as the suggestion). */
export function ownChoice(value: unknown, inferred: OverlapChoice | null | undefined): OverlapChoice {
  return isOverlap(value) ? value : inferred ?? 'interrupt';
}

const label = (w: Who[]) => w.map(x => x.title ? `${x.name} (${x.title})` : x.name).join(' + ');

function Pair({ value, suggested, options, onChange, disabled }: {
  value: OverlapChoice; suggested: boolean; options: [OverlapChoice, string][];
  onChange: (v: OverlapChoice) => void; disabled?: boolean;
}) {
  return (
    <div className="grid grid-cols-3 gap-1">
      {options.map(([v, text]) => {
        const on = v === value;
        return (
          <button type="button" key={v} aria-pressed={on} disabled={disabled} onClick={() => onChange(v)}
            className={`rounded-full border px-2 py-1 text-xs leading-tight ${on
              ? suggested ? 'border-stone-500 bg-stone-100 text-stone-800 dark:border-zinc-400 dark:bg-zinc-800 dark:text-zinc-100'
                : 'border-stone-700 bg-stone-800 text-white dark:border-zinc-300 dark:bg-zinc-200 dark:text-zinc-900'
              : 'border-stone-300 text-stone-600 dark:border-zinc-600 dark:text-zinc-300 hover:bg-stone-50 dark:hover:bg-zinc-800'}`}>
            {text}
          </button>
        );
      })}
    </div>
  );
}

export function OverlapBlock({ form, selfId, value, onChange, others, onOthers, info, onInfo, onEndAt, disabled, quiet }: {
  form: RecordForm;
  selfId?: string;
  /** the form's own choice ('' = not chosen: the suggestion shows, lighter) */
  value: string;
  onChange: (v: OverlapChoice) => void;
  /** choices made here for records in (b), by id */
  others: Record<string, OverlapChoice>;
  onOthers: (v: Record<string, OverlapChoice>) => void;
  info: OverlapInfo | null;
  onInfo: (i: OverlapInfo | null) => void;
  /** "End when paused": a record still going, interrupted — End = that interruption's start */
  onEndAt?: (p: { date: string; hour: string; timezone: string }) => void;
  disabled?: boolean;
  /** a plan: asked (for the cross activity) but nothing shown — plans have no overlaps */
  quiet?: boolean;
}) {
  const [offline, setOffline] = useState(false);
  const key = overlapKey(form);
  const seq = useRef(0);
  useEffect(() => {
    if (!form.start.date || !form.start.hour) { onInfo(null); return; }
    const n = ++seq.current;
    const t = setTimeout(() => {
      checkOverlaps(form, selfId)
        .then(i => { if (n === seq.current) { onInfo(i); setOffline(false); } })
        .catch(() => { if (n === seq.current) { onInfo(null); setOffline(true); } });
    }, 600);
    return () => clearTimeout(t);
    // the questions depend on the times and the activity only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, selfId]);

  if (quiet) return null;
  if (offline) return <p className="text-xs text-stone-400 dark:text-zinc-500">Overlaps: no signal — checked once saved (the usual rule until you change it).</p>;
  if (!info?.applies || (!info.atStart.top.length && !info.during.length)) return null;

  const own = ownChoice(value, info.atStart.inferred);
  // Still going and interrupted by one that started during it (this record on top then).
  const pausedBy = !form.end.hour && !form.end.date
    ? info.during.find(d => (others[d.id] ?? d.stored ?? d.inferred) === 'interrupt' && d.top.some(w => w.id === selfId)) : undefined;
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-stone-200 dark:border-zinc-700 p-2">
      <span className="text-[11px] uppercase tracking-wide text-stone-400 dark:text-zinc-500">Overlaps</span>
      {info.atStart.top.length > 0 && (
        <div className="flex flex-col gap-1">
          <span className="text-xs text-stone-600 dark:text-zinc-300">
            At {form.start.hour} <b className="font-medium">{label(info.atStart.top)}</b> {info.atStart.top.length > 1 ? 'were' : 'was'} running:
          </span>
          <Pair value={own} suggested={!value} disabled={disabled} onChange={onChange}
            options={[['interrupt', 'Interrupt it'], ['share', 'Share the time'], ['background', 'In the background']]} />
        </div>
      )}
      {info.during.map(d => {
        const v = others[d.id] ?? d.stored ?? d.inferred;
        return (
          <div key={d.id} className="flex flex-col gap-1">
            <span className="text-xs text-stone-600 dark:text-zinc-300">
              <b className="font-medium">{d.title ? `${d.name} (${d.title})` : d.name}</b> started at {d.date !== form.start.date ? `${d.date.slice(5)} ` : ''}{d.hour} during {d.top.some(w => w.id === selfId) || !d.top.length ? 'this' : label(d.top)}:
            </span>
            <Pair value={v} suggested={!others[d.id] && !d.stored} disabled={disabled}
              onChange={x => onOthers({ ...others, [d.id]: x })}
              options={[['interrupt', 'It interrupted'], ['share', 'It shared'], ['background', 'In the background']]} />
          </div>
        );
      })}
      {pausedBy && onEndAt && (
        <button type="button" disabled={disabled} onClick={() => onEndAt({ date: pausedBy.date, hour: pausedBy.hour, timezone: pausedBy.timezone })}
          className="self-start text-xs underline text-stone-600 dark:text-zinc-300">
          End when paused ({pausedBy.hour}, when {pausedBy.name} began)
        </button>
      )}
      {info.during.some(d => others[d.id] && others[d.id] !== (d.stored ?? d.inferred)) && (
        <span className="text-[11px] text-stone-400 dark:text-zinc-500">Saving also changes {info.during.filter(d => others[d.id] && others[d.id] !== (d.stored ?? d.inferred)).map(d => d.name).join(', ')}.</span>
      )}
      <span className="text-[11px] text-stone-400 dark:text-zinc-500">Time Use’s Split: an interruption takes the time and pauses what runs; shared time is split evenly; one in the background takes no time while the other runs. A lighter choice is the suggestion.</span>
    </div>
  );
}
