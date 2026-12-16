'use client';
// src/app/_components/LogDetailPanel.tsx
//
// The record detail pane, shared by Search and Calendar (WBS #59). Moved out
// of search/page.tsx unchanged, except that it now renders through a portal
// one layer ABOVE ModalShell (z-60), so it can open from the Calendar's day
// pop-up. Search looks and behaves exactly as before.
// (5 Nov, #70 step 3) English labels — the app is meant to be global; the data stays
// as written — and an Edit button that opens the record's edit page (/records/<id>), plus Copy
// (13 Nov) that opens a new entry copied from it (/entry/new?copy=<id>).

import { formatMoney } from '@/lib/format/money';
import { useBaseCurrency } from './useBaseCurrency';
import { splitText } from '@/lib/entry/splitText';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { keptPortal } from '@/app/_components/keptPortal';
import { useBackToClose } from './useBackToClose';
import { DETAILS_WAIT, cachedDetails, detailsCache, type Details } from './detailsCache';

export interface LogEntry {
  _id: string;
  score?: number;
  allDay?: boolean;
  activity?: { category?: string; name?: string; title?: string; additionalInfo?: string; crossActivity?: string; relationship?: string };
  start?: { year?: number; month?: number; day?: number; weekday?: string; hour?: string; timezone?: string; timezoneOffset?: number };
  end?: { year?: number; month?: number; day?: number; weekday?: string; hour?: string; timezone?: string };
  /** Plans (log_plan) and records still going: when it is planned to end (#71). */
  plannedEnd?: { year?: number; month?: number; day?: number; weekday?: string; hour?: string; timezone?: string };
  /** A plan, not a record: read-only here too; Edit opens the plan in the entry app (Hyoje, 11 Nov). */
  plan?: boolean;
  duration?: { totalSeconds?: number };
  location?: { activity?: string; online?: string; other?: string };
  cost?: { amountKRW?: number; amountForeign?: number; currency?: string; categoryDetail?: string; category?: string };
  purchase?: Array<{ item?: string; amount?: string; unit?: string }>;
  food?: {
    type?: string; carbs?: string; fat?: string; spiciness?: string;
		drinks?: Array<{ item?: string; amount?: string; unit?: string; note?: string; ingredients?: string[] }>;
    foods?: Array<{ item?: string; amount?: string; unit?: string; note?: string; ingredients?: string[] }>;
    alcohols?: Array<{ item?: string; amount?: string; unit?: string; note?: string }>;
  };
  people?: Array<{ method?: string; category?: string; target?: string }>;
  transport?: { from?: string; to?: string; purpose?: string; method?: string; returnType?: string };
	bowel?: { amount?: string; quality?: string[]; characteristics?: string[] };
  body?: { weight?: number; muscleMass?: number; bodyFat?: number; bodyFatPercent?: number };
  sleep?: { quality?: string };
  exercise?: Array<{ item?: string; amount?: number; unit?: string; loadKg?: number; setStyle?: string }>;
  reading?: { title?: string };
  movie?: { title?: string };
  golf?: { score?: number; approach?: number; putts?: number };
  income?: { gross?: number; net?: number };
  travel?: { city?: string; theme?: string };
  notes?: string;
  createdAt?: string;
}

// ── Formatters ────────────────────────────────────────────────────────────────

export function formatDate(d?: { year?: number; month?: number; day?: number }): string {
  if (!d?.year) return '—';
  const yy = String(d.year).slice(2);
  const mm = String(d.month ?? 1).padStart(2, '0');
  const dd = String(d.day ?? 1).padStart(2, '0');
  return "'" + yy + '.' + mm + '.' + dd;
}

export function formatDatetime(entry: LogEntry): string {
  const date = formatDate(entry.start);
  if (entry.allDay) return date + ' all day';
  const hour = entry.start?.hour;
  if (!hour) return date;
  return date + ' ' + hour;
}

export function formatTime(entry: LogEntry): string {
  if (entry.allDay) return 'All day';
  const start = entry.start?.hour ?? '';
  const end = entry.end?.hour ?? '';
  if (!start) return '—';
  return end ? `${start} → ${end}` : start;
}

// (28 Nov) One shared format for every page — see src/lib/format/duration.ts.
import { formatDuration } from '@/lib/format/duration';
import { describe, scheduleOf } from '@/app/records/_components/RepeatPicker';
export { formatDuration };

/** An amount in the KRW base (older callers); pages use formatMoney with the user's base (10 Dec). */
export function formatKRW(amount: number): string {
  return formatMoney(amount, 'KRW');
}

/**
 * Amounts arrive as strings straight from the sheet, and the plus-split rule
 * DIVIDES them: "10" shared across three items is stored as
 * "3.3333333333333335". Two decimals covers every unit in use (0.25 cup stays
 * 0.25) and trailing zeros go, so "2.00" prints as "2".
 *
 * A value that is not a number at all is passed through untouched — some
 * amount fields carry text.
 */
export function formatAmount(v?: string | number | null): string | undefined {
  if (v === null || v === undefined || v === '') return undefined;
  const n = typeof v === 'number' ? v : Number(String(v).replace(/,/g, '').trim());
  if (!Number.isFinite(n)) return String(v);
  return String(Math.round(n * 100) / 100);
}

/** Body measurements follow the Weight widget: one decimal. */
export function formatKg(v?: number | null): string | undefined {
  return v === null || v === undefined ? undefined : `${v.toFixed(1)} kg`;
}

/**
 * bodyFatPercent is stored as a PERCENT — 21.265 means 21.3% — corrected in
 * design doc v4.1. This panel multiplied by 100 and printed 2126.5%. The
 * documented consumer rule is the guard below: a value under 1 is the old
 * decimal form and still needs scaling.
 */
export function formatBodyFatPercent(v?: number | null): string | undefined {
  if (v === null || v === undefined) return undefined;
  return `${(v < 1 ? v * 100 : v).toFixed(1)}%`;
}

// ── Detail Panel ──────────────────────────────────────────────────────────────

function DetailRow({ label, value, extra }: { label: string; value?: string | number | null; extra?: React.ReactNode }) {
  if (value === null || value === undefined || value === '') return null;
  return (
    <div className="flex gap-3 py-2 border-b border-stone-100 dark:border-zinc-800 last:border-0">
      <span className="text-xs text-stone-500 dark:text-zinc-300 w-24 shrink-0 pt-0.5">{label}</span>
      <span className="text-xs text-stone-700 dark:text-zinc-200 flex-1 break-words">{String(value)}{extra}</span>
    </div>
  );
}

/** Beside the Place (Hyoje, 22 Nov) and Someone else's place (5 Dec): "Map" when the place has a point (Google Maps at it),
 *  "+" when not (Place points with the name filled in). 집 / 회사 … resolve at the record's
 *  start; "A - B" uses A's point. Nothing while loading or without a signal. */
function PlacePoint({ name, at }: { name: string; at: number }) {
  const [p, setP] = React.useState<{ lat: number | null; lng: number | null; add: string | null } | null>(null);
  React.useEffect(() => {
    let live = true;
    setP(null);
    fetch(`/api/places/point?${new URLSearchParams({ name, at: String(at) })}`)
      .then(r => (r.ok ? r.json() : null)).then(b => { if (live && b && !b.error) setP(b); }).catch(() => {});
    return () => { live = false; };
  }, [name, at]);
  if (!p) return null;
  const link = 'ml-2 text-xs text-blue-600 dark:text-blue-400 hover:underline';
  if (p.lat !== null && p.lng !== null) {
    return <a href={`https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`} target="_blank" rel="noopener noreferrer" className={link}>Map</a>;
  }
  return p.add ? <Link href={`/admin/place-coord?${new URLSearchParams({ add: p.add })}`} className={link} title={`Give ${p.add} a point`}>+</Link> : null;
}

/** The record's start as a moment (local wall clock − offset); now when it has none. */
const startMs = (s: LogEntry['start']) => {
  if (!s?.year) return Date.now();
  const [h, m] = (s.hour || '0:00').split(':').map(Number);
  return Date.UTC(s.year, (s.month ?? 1) - 1, s.day ?? 1, h || 0, m || 0) - (s.timezoneOffset ?? 0) * 3_600_000;
};

// Stored weekdays are Korean ('일'–'토'); the pane shows them in English.
const WEEKDAY_EN: Record<string, string> = { '일': 'Sun', '월': 'Mon', '화': 'Tue', '수': 'Wed', '목': 'Thu', '금': 'Fri', '토': 'Sat' };
export const weekdayEn = (w?: string) => (w ? WEEKDAY_EN[w] ?? w : '');
const pointText = (p: LogEntry['start']) => `${formatDate(p)}${p?.weekday ? ` (${weekdayEn(p.weekday)})` : ''}${p?.hour ? ` ${p.hour}` : ''}${p?.timezone ? ` ${p.timezone}` : ''}`;

function DetailSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-5">
      <p className="text-xs text-stone-500 dark:text-zinc-300 uppercase tracking-widest mb-2 bg-stone-100 dark:bg-zinc-800 px-2 py-1 rounded -mx-2">{title}</p>
      {children}
    </div>
  );
}

export function DetailPanel({ entry, onClose }: { entry: LogEntry; onClose: () => void }) {
  const base = useBaseCurrency();
  const money = (n: number) => formatMoney(n, base);
  const s = entry.start;
  const e = entry.end;
  // Back closes the pane (Hyoje, 12 Nov); Edit opens its page once that Back has landed.
  const router = useRouter();
  const dismiss = useBackToClose(onClose);
  // Opened from the Calendar, a new entry or a plan returns there after saving (13 Nov).
  const here = typeof window !== 'undefined' ? window.location.pathname + window.location.search : '';
  const back = here.startsWith('/calendar') ? `back=${encodeURIComponent(here)}` : '';
  // (5 Dec) a record's Edit carries it too: its Saved page's Calendar button returns to this view and date
  // (11 Dec) The edit form under /entry, which opens with no signal (one saved copy for all).
  const editHref = `/entry/edit?${entry.plan ? 'plan' : 'id'}=${entry._id}${back ? `&${back}` : ''}`;
  // (4 Dec, Hyoje) The repeat it belongs to — a plan's own, or the one a record came from —
  // in the form's words ("Weekly on Mon, 20 times"); (5 Dec) Time Use's Split for an ended record
  // (§15.17). (6 Dec, Hyoje: the Split row came ~0.5 s late and pushed the rows below) both come in
  // one answer, and the pane waits for it — up to DETAILS_WAIT — so it is drawn at once. Answers
  // are kept 20 s (cleared when a form opens), so opening the same record again is instant. No signal: the pane opens
  // after the wait without them, and they fill in if they come.
  const key = `${entry._id}|${entry.plan ? 'p' : entry.end?.year ? 'e' : 'o'}`;
  const [details, setDetails] = useState<Details | null>(() => cachedDetails(key));
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    let live = true;
    const hit = cachedDetails(key);
    setDetails(hit);
    setWaited(false);
    if (hit) return;
    const timer = setTimeout(() => { if (live) setWaited(true); }, DETAILS_WAIT);
    const wantSplit = !entry.plan && !!entry.end?.year;
    fetch(`/api/entry/details?record=${encodeURIComponent(String(entry._id))}${wantSplit ? '' : '&plan=1'}`, { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null))
      .then(b => {
        const d: Details = {
          repeatText: b?.rule ? describe(scheduleOf(b.rule), b.rule.from) : null,
          splitRow: wantSplit && b ? splitText(b.split) : null,
        };
        if (b) detailsCache.set(key, { at: Date.now(), d });
        if (live) setDetails(d);
      })
      .catch(() => { if (live) setDetails({ repeatText: null, splitRow: null }); })
      .finally(() => clearTimeout(timer));
    return () => { live = false; clearTimeout(timer); };
  }, [key, entry._id, entry.plan, entry.end?.year]);
  const repeatText = details?.repeatText ?? null;
  const splitRow = details?.splitRow ?? null;
  // Copy (13 Nov): a new entry with the same fields, today at the source's time (as Copy recent).
  const copyHref = `/entry/new?copy=${entry._id}${entry.plan ? '&from=plan' : ''}${back ? `&${back}` : ''}`;

  if (typeof document === 'undefined') return null;
  if (!details && !waited) return null;   // waiting for the details: drawn at once
  return keptPortal(
    <div className="fixed inset-0 z-[60] flex justify-end" onClick={() => dismiss()}>
      <div
        className="relative w-full max-w-md bg-white dark:bg-zinc-900 border-l border-stone-200 dark:border-zinc-700 overflow-y-auto shadow-2xl"
        onClick={ev => ev.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-white dark:bg-zinc-900 border-b border-stone-200 dark:border-zinc-700 px-5 py-4 flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-stone-800 dark:text-zinc-100">
              {entry.activity?.name ?? '—'}
              {entry.plan && <span className="ml-2 align-middle text-[10px] font-normal px-1.5 py-0.5 rounded bg-stone-100 dark:bg-zinc-800 text-stone-500 dark:text-zinc-400">Plan</span>}
            </p>
            {entry.activity?.title && (
              <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">{entry.activity.title}</p>
            )}
          </div>
          <div className="flex items-center gap-3 shrink-0">
          <Link
            href={copyHref}
            onClick={ev => { ev.preventDefault(); dismiss(() => router.push(copyHref)); }}
            className="text-xs px-2 py-1 rounded border border-stone-300 dark:border-zinc-600 text-stone-700 dark:text-zinc-200 hover:bg-stone-50 dark:hover:bg-zinc-800"
          >
            Copy
          </Link>
          <Link
            href={editHref}
            onClick={ev => { ev.preventDefault(); dismiss(() => router.push(editHref)); }}
            className="text-xs px-2 py-1 rounded border border-stone-300 dark:border-zinc-600 text-stone-700 dark:text-zinc-200 hover:bg-stone-50 dark:hover:bg-zinc-800"
          >
            Edit
          </Link>
          <button
            onClick={() => dismiss()}
            aria-label="Close"
            className="text-stone-500 dark:text-zinc-300 hover:text-stone-900 dark:hover:text-zinc-50 dark:text-zinc-200 transition-colors text-lg leading-none mt-0.5"
          >
            ×
          </button>
          </div>
        </div>

        {/* Body */}
        <div className="px-5 py-4">

          <DetailSection title="Activity">
            <DetailRow label="Category" value={entry.activity?.category} />
            <DetailRow label="Activity" value={entry.activity?.name} />
            <DetailRow label="Title" value={entry.activity?.title} />
            <DetailRow label="Additional info" value={entry.activity?.additionalInfo} />
            <DetailRow label="Relationship" value={entry.activity?.relationship} />
            <DetailRow label="Cross activity" value={entry.activity?.crossActivity} />
          </DetailSection>

          <DetailSection title="Time">
            <DetailRow label="Start" value={s?.year ? pointText(s) : '—'} />
            <DetailRow label="End" value={e?.year ? pointText(e) : undefined} />
            <DetailRow label="Planned end" value={!e?.year && entry.plannedEnd?.year ? pointText(entry.plannedEnd) : undefined} />
            <DetailRow label="Duration" value={formatDuration(entry.duration?.totalSeconds)} />
            <DetailRow label="Repeats" value={repeatText ?? undefined} />
            <DetailRow label="Split" value={splitRow ?? undefined} />
          </DetailSection>

          {entry.location && (entry.location.activity || entry.location.online || entry.location.other) && (
            <DetailSection title="Place">
              <DetailRow label="Place" value={entry.location.activity}
                extra={entry.location.activity ? <PlacePoint name={entry.location.activity} at={startMs(entry.start)} /> : null} />
              <DetailRow label="Online" value={entry.location.online} />
              {/* (5 Dec, Hyoje) the same Map / + as Place */}
              <DetailRow label="Someone else’s place" value={entry.location.other}
                extra={entry.location.other ? <PlacePoint name={entry.location.other} at={startMs(entry.start)} /> : null} />
            </DetailSection>
          )}

          {entry.cost && (entry.cost.amountKRW || entry.cost.amountForeign) && (
            <DetailSection title="Cost">
              <DetailRow label={`Amount (${base})`} value={entry.cost.amountKRW ? money(entry.cost.amountKRW) : undefined} />
              <DetailRow label="Foreign amount" value={entry.cost.amountForeign ? `${(Math.round(entry.cost.amountForeign * 100) / 100).toLocaleString()} ${entry.cost.currency ?? ''}` : undefined} />
              <DetailRow label="Category" value={[entry.cost.category, entry.cost.categoryDetail].filter(Boolean).join(' › ')} />
            </DetailSection>
          )}

          {(entry.purchase ?? []).length > 0 && (
            <DetailSection title="Purchases">
              {entry.purchase!.map((p, i) => (
                <DetailRow key={i} label={`Item ${i + 1}`} value={[p.item, p.amount && p.unit ? `${formatAmount(p.amount)} ${p.unit}` : ''].filter(Boolean).join(' · ')} />
              ))}
            </DetailSection>
          )}

          {(entry.people ?? []).length > 0 && (
            <DetailSection title="People">
              {entry.people!.map((p, i) => (
                <DetailRow key={i} label={p.category ?? `Group ${i + 1}`} value={`${p.target ?? ''}${p.method ? ` (${p.method})` : ''}`} />
              ))}
            </DetailSection>
          )}

          {entry.transport && (entry.transport.from || entry.transport.to) && (
            <DetailSection title="Journey">
              <DetailRow label="From" value={entry.transport.from} />
              <DetailRow label="To" value={entry.transport.to} />
              <DetailRow label="Purpose" value={entry.transport.purpose} />
              <DetailRow label="Method" value={entry.transport.method} />
              <DetailRow label="Return type" value={entry.transport.returnType} />
            </DetailSection>
          )}

          {entry.food && ((entry.food.drinks ?? []).length > 0 || (entry.food.foods ?? []).length > 0 || (entry.food.alcohols ?? []).length > 0) && (
            <DetailSection title="Food & drink">
              <DetailRow label="Type" value={entry.food.type} />
              <DetailRow label="Carbs" value={entry.food.carbs} />
              <DetailRow label="Fat" value={entry.food.fat} />
              <DetailRow label="Spiciness" value={entry.food.spiciness} />
              {(entry.food.drinks ?? []).map((d, i) => <DetailRow key={`d${i}`} label="Drink" value={[d.item, d.ingredients?.length ? `(${d.ingredients.join(', ')})` : '', formatAmount(d.amount), d.unit, d.note].filter(Boolean).join(' ')} />)}
              {(entry.food.foods ?? []).map((f, i) => <DetailRow key={`f${i}`} label="Food" value={[f.item, f.ingredients?.length ? `(${f.ingredients.join(', ')})` : '', formatAmount(f.amount), f.unit, f.note].filter(Boolean).join(' ')} />)}
              {(entry.food.alcohols ?? []).map((a, i) => <DetailRow key={`a${i}`} label="Alcohol" value={[a.item, formatAmount(a.amount), a.unit, a.note].filter(Boolean).join(' ')} />)}
            </DetailSection>
          )}

          {entry.body && (entry.body.weight || entry.body.muscleMass || entry.body.bodyFat) && (
            <DetailSection title="Body">
              <DetailRow label="Weight" value={formatKg(entry.body.weight)} />
              <DetailRow label="Muscle mass" value={formatKg(entry.body.muscleMass)} />
              <DetailRow label="Body fat" value={formatKg(entry.body.bodyFat)} />
              <DetailRow label="Body fat %" value={formatBodyFatPercent(entry.body.bodyFatPercent)} />
            </DetailSection>
          )}

          {(entry.exercise ?? []).length > 0 && (
            <DetailSection title="Exercise">
              {entry.exercise!.map((ex, i) => (
                <DetailRow key={i} label={ex.item ?? `Exercise ${i + 1}`} value={[ex.amount ? `${formatAmount(ex.amount)} ${ex.unit ?? ''}`.trim() : '', ex.loadKg ? `${formatAmount(ex.loadKg)} kg` : '', ex.setStyle ?? ''].filter(Boolean).join(' · ') || undefined} />
              ))}
            </DetailSection>
          )}

          {entry.golf && (entry.golf.score || entry.golf.approach || entry.golf.putts) && (
            <DetailSection title="Golf">
              <DetailRow label="Score" value={entry.golf.score} />
              <DetailRow label="Approach" value={entry.golf.approach} />
              <DetailRow label="Putts" value={entry.golf.putts} />
            </DetailSection>
          )}

          {entry.income && (entry.income.gross || entry.income.net) && (
            <DetailSection title="Income">
              <DetailRow label="Before tax" value={entry.income.gross ? money(entry.income.gross) : undefined} />
              <DetailRow label="After tax" value={entry.income.net ? money(entry.income.net) : undefined} />
            </DetailSection>
          )}

          {entry.sleep?.quality && (
            <DetailSection title="Sleep">
              <DetailRow label="Quality" value={entry.sleep.quality} />
            </DetailSection>
          )}

          {entry.reading?.title && (
            <DetailSection title="Reading">
              <DetailRow label="Title" value={entry.reading.title} />
            </DetailSection>
          )}

          {entry.movie?.title && (
            <DetailSection title="Movie">
              <DetailRow label="Title" value={entry.movie.title} />
            </DetailSection>
          )}

          {entry.travel && (entry.travel.city || entry.travel.theme) && (
            <DetailSection title="Travel">
              <DetailRow label="City" value={entry.travel.city} />
              <DetailRow label="Theme" value={entry.travel.theme} />
            </DetailSection>
          )}

          {entry.bowel && (entry.bowel.amount || entry.bowel.quality) && (
            <DetailSection title="Bowel">
              <DetailRow label="Amount" value={entry.bowel.amount} />
							<DetailRow label="Quality" value={entry.bowel.quality?.join(', ')} />
              <DetailRow label="Characteristics" value={entry.bowel.characteristics?.join(', ')} />
            </DetailSection>
          )}

          {entry.notes && (
            <DetailSection title="Notes">
              <DetailRow label="Notes" value={entry.notes} />
            </DetailSection>
          )}

        </div>
      </div>
    </div>,
    document.body,
  );
}
