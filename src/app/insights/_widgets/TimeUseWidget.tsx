'use client';
// src/app/insights/_widgets/TimeUseWidget.tsx
//
// Time use (Hyoje, 28 Nov 2026; Design §15.12) — Summary, and the shell for the
// Trend view (TimeUseTrendView.tsx). The switches below are shared by both.
//
// Header   recorded hours of the period (to now), coverage %, per day
// Bar      one 100% stacked bar: categories (or, on Activity, every activity — 4 Dec) in
//          colour, unrecorded grey at the end
// Switches (28 Nov) Category | Activity — the list grouped, or every activity
//          on its own (a meal keeps its cross activity: "점심 · 업무"), each
//          row in its own colour (4 Dec; was its category's), as in the Trend; 수면 on / off — off takes the sleep
//          time out of the period too, so the figures are of waking hours;
//          일상 업무 on / off — the same for the time only work was running.
// List     one row per category: hours, % of recorded, per day; tap a category
//          for its activities; 80% | 90% | 100% by the title, 90% first (Hyoje, 29 Nov /
//          4 Dec; was the first
//          6 lines + ▾): the top lines that make up that share of the recorded time
// Records  (29 Nov) a tap on an activity opens its records in a pop-up — how much of the
//          period each gave that line (less than its length when it overlapped); a tap
//          on a record opens it in the detail pane, as on Search
//
// All rules (exclusions, the even split, 평일 업무 / 휴일 근무 as background →
// 일상 업무, meals by cross activity) live in src/lib/insights/time-use.ts.

import { useEffect, useState } from 'react';
import { keptPortal } from '@/app/_components/keptPortal';
import { DetailPanel, type LogEntry } from '@/app/_components/LogDetailPanel';
import type { GlobalFilter } from '../_lib/types';
import { WidgetCard, ViewToggle } from '../_components/WidgetCard';
import { TimeUseTrendView, type TimeUseTrend } from './TimeUseTrendView';
import { DEFAULT_BUCKETS } from './WeightTrendView';
import type { TrendGrain } from '@/lib/insights/trend-window';
import { ModalShell } from '../_components/ModalShell';
import { Title } from '../_components/charts/bars';
import { useIsDark } from '../_lib/hooks';
import { buildParams } from '../_lib/date-helpers';
import { autoColorMap } from '../_lib/chart-colors';
import { colourOrder, type ColourSeconds } from '../_lib/time-use-colours';
import { formatDuration } from '../_lib/format';
import { Segmented } from '../_components/Segmented';
import type { WidgetProps, WidgetViewMode } from '../_lib/types';

import { useNames } from '../_lib/names';
import type { Names } from '@/lib/names/names';
interface Item { name: string; seconds: number }
interface Category { category: string; seconds: number; items: Item[] }
interface Summary {
  from: string;
  to: string;
  totalSeconds: number;
  recordedSeconds: number;
  sleepSeconds: number;
  workSeconds: number;
  days: number;
  records?: number;
  /** (5 Dec) Split | Sum, and the categories' total (more than recorded in Sum) */
  mode?: Mode;
  sumSeconds?: number;
  categories: Category[];
  colourSeconds?: ColourSeconds;
}
/** (5 Dec, Hyoje) Split: overlaps shared, adds up to the clock. Sum: each record's whole length. */
type Mode = 'split' | 'sum';
const MODES: [Mode, string][] = [['split', 'Split'], ['sum', 'Sum']];

/** How much of the recorded time the list shows (29 Nov): the top lines up to that share. */
type Share = 80 | 90 | 100;
const SHARES: [Share, string][] = [[80, '80%'], [90, '90%'], [100, '100%']];
/** How many of the lines (largest first) it takes to reach `pct` % of their total. */
export function linesFor(seconds: number[], pct: number): number {
  if (pct >= 100) return seconds.length;
  const total = seconds.reduce((t, x) => t + x, 0), goal = total * pct / 100;
  let sum = 0;
  for (let i = 0; i < seconds.length; i++) { sum += seconds[i]; if (sum >= goal - 1e-6) return i + 1; }
  return seconds.length;
}
const pad2 = (n: number) => String(n).padStart(2, '0');

/** The viewer's local wall clock, as the API wants it. */
function nowLocal(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** What the switches took out of the period, e.g. " (without 수면, 일상 업무)" — the user's
 *  names (names.sleep.name, names.routineWork). */
function outText(d: Summary, n: Names): string {
  const out = [d.sleepSeconds > 0 && n.sleep.name, d.workSeconds > 0 && n.routineWork].filter(Boolean);
  return out.length ? ` (without ${out.join(', ')})` : '';
}

const pctText = (v: number, t: number) => `${t > 0 ? Math.round((v / t) * 100) : 0}%`;

function Row({ label, seconds, recorded, days, frac, color, isDark, indent, onClick }: {
  label: string; seconds: number; recorded: number; days: number; frac: number; color: string;
  isDark: boolean; indent?: boolean; onClick?: () => void;
}) {
  return (
    <div role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined} onClick={onClick}
      className={`flex items-center gap-2 text-[11px] min-w-0 rounded ${indent ? 'pl-3' : ''} ${onClick ? 'cursor-pointer hover:bg-stone-50 dark:hover:bg-zinc-800' : ''}`}>
      <span className={`${indent ? 'w-[5.25rem] @[34rem]:w-[7.25rem]' : 'w-24 @[34rem]:w-32'} shrink-0 truncate text-stone-600 dark:text-zinc-300`}>{label}</span>
      <div className={`flex-1 min-w-0 h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-zinc-800' : 'bg-stone-100'}`}>
        <div className="h-full rounded-full" style={{ width: `${Math.max(2, frac * 100)}%`, background: color }} />
      </div>
      <span className="w-[4.5rem] @[34rem]:w-28 shrink-0 text-right tabular-nums whitespace-nowrap text-stone-500 dark:text-zinc-400">
        <span className="hidden @[34rem]:inline">{pctText(seconds, recorded)} (</span>{formatDuration(seconds)}<span className="hidden @[34rem]:inline">)</span>
      </span>
      <span className="w-14 shrink-0 text-right tabular-nums whitespace-nowrap text-stone-400 dark:text-zinc-500">
        {days > 0 ? formatDuration(seconds / days) : '–'}
      </span>
    </div>
  );
}

type ListBy = 'category' | 'activity';

/** Every activity on its own; a split category ("식사 · 업무") passes its cross
 *  activity on to the name, and the row keeps the category's colour. */
function flatItems(cats: Category[]): { name: string; seconds: number; category: string }[] {
  const by = new Map<string, { name: string; seconds: number; category: string }>();
  for (const c of cats) {
    const cut = c.category.indexOf(' · ');
    const suffix = cut >= 0 ? c.category.slice(cut) : '';
    for (const i of c.items) {
      const name = `${i.name}${suffix}`;
      const row = by.get(name);
      if (row) row.seconds += i.seconds;
      else by.set(name, { name, seconds: i.seconds, category: c.category });
    }
  }
  return [...by.values()].sort((a, b) => b.seconds - a.seconds);
}

/** One line of the list, for its records pop-up. */
interface Line { category?: string; name: string; label: string }

function TimeUseSummaryView({ data, isDark, listBy, onPick }: { data: Summary; isDark: boolean; listBy: ListBy; onPick?: (l: Line) => void }) {
  const names = useNames();
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [shareShown, setShareShown] = useState<Share>(90);   // 90% by default (Hyoje, 4 Dec)
  const [hover, setHover] = useState<string | null>(null);

  // Ranked as if 수면 and 일상 업무 were both on (29 Nov), so a switch doesn't move the colours.
  const colors = autoColorMap(colourOrder(data.colourSeconds?.categories, data.categories.map(c => c.category)), isDark);
  const unrecorded = Math.max(0, data.totalSeconds - data.recordedSeconds);
  const grey = isDark ? '#3f3f46' : '#e7e5e4';
  const neutral = isDark ? '#52525b' : '#a8a29e';
  const max = Math.max(1, ...data.categories.map(c => c.seconds));
  const toggle = (c: string) => setOpen(prev => {
    const n = new Set(prev); if (n.has(c)) n.delete(c); else n.add(c); return n;
  });

  if (!data.totalSeconds) return <p className="text-xs text-stone-400 dark:text-zinc-500">This period hasn’t started yet.</p>;
  // Sum (5 Dec): the bar and the % are shares of the summed time, so they agree; no Unrecorded.
  const isSum = data.mode === 'sum';
  const whole = isSum ? (data.sumSeconds ?? 0) : data.totalSeconds;   // what the bar is a share of
  const listTotal = data.sumSeconds ?? data.recordedSeconds;          // what the list's % is of

  const flat = listBy === 'activity' ? flatItems(data.categories) : [];
  // Activity colours as the Trend gives them (4 Dec): ranked as if 수면 and 일상 업무 were on.
  const actColors = listBy === 'activity'
    ? autoColorMap(colourOrder(data.colourSeconds?.activities, flat.map(f => f.name)), isDark) : {};

  // The bar: share of the WHOLE period, so the grey end is the unrecorded time. It follows the
  // Category | Activity switch (Hyoje, 4 Dec), as the list and the Trend do.
  const segs = [
    ...(listBy === 'activity'
      ? flat.map(f => ({ key: f.name, seconds: f.seconds, color: actColors[f.name] }))
      : data.categories.map(c => ({ key: c.category, seconds: c.seconds, color: colors[c.category] }))),
    ...(!isSum && unrecorded > 0 ? [{ key: 'Unrecorded', seconds: unrecorded, color: grey }] : []),
  ];
  const hovered = segs.find(s => s.key === hover);

  const flatMax = Math.max(1, ...flat.map(f => f.seconds));
  const groupSeconds = listBy === 'activity' ? flat.map(f => f.seconds) : data.categories.map(c => c.seconds);
  const shownGroups = linesFor(groupSeconds, shareShown);
  const hiddenGroups = groupSeconds.length - shownGroups;
  const lines = listBy === 'activity'
    ? flat.slice(0, shownGroups).map(f => (
        <Row key={f.name} label={f.name} seconds={f.seconds} recorded={listTotal}
          days={data.days} frac={f.seconds / flatMax} color={actColors[f.name]} isDark={isDark}
          onClick={onPick && (() => onPick({ name: f.name, label: f.name }))} />
      ))
    : data.categories.slice(0, shownGroups).flatMap(c => {
    const isOpen = open.has(c.category);
    return [
      <Row key={c.category} label={`${isOpen ? '▾' : '▸'} ${c.category}`} seconds={c.seconds}
        recorded={listTotal} days={data.days} frac={c.seconds / max}
        color={colors[c.category]} isDark={isDark} onClick={() => toggle(c.category)} />,
      ...(isOpen ? c.items.map(i => (
        <Row key={`${c.category}/${i.name}`} label={i.name} seconds={i.seconds}
          recorded={listTotal} days={data.days} frac={i.seconds / max}
          color={neutral} isDark={isDark} indent
          onClick={onPick && (() => onPick({ category: c.category, name: i.name, label: `${c.category} › ${i.name}` }))} />
      )) : []),
    ];
  });

  return (
    <div className="@container flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div className="flex flex-col">
          <span className="text-2xl font-medium text-stone-800 dark:text-zinc-100 leading-none tabular-nums">
            {formatDuration(isSum ? listTotal : data.recordedSeconds)}
          </span>
          <span className="text-xs text-stone-400 dark:text-zinc-500 mt-0.5">
            {isSum
              ? <>summed, overlaps in each · {formatDuration(data.recordedSeconds)} recorded of {formatDuration(data.totalSeconds)}{outText(data, names)}</>
              : <>recorded of {formatDuration(data.totalSeconds)}{outText(data, names)} · {pctText(data.recordedSeconds, data.totalSeconds)}</>}
          </span>
        </div>
        <div className="flex flex-col items-start @[34rem]:items-end">
          <span className="text-sm font-medium text-stone-700 dark:text-zinc-200 tabular-nums">
            {data.days > 0 ? formatDuration((isSum ? listTotal : data.recordedSeconds) / data.days) : '–'} / day
          </span>
          <span className="text-[11px] text-stone-400 dark:text-zinc-500">
            {data.from === data.to ? data.from : `${data.from} → ${data.to}`}
          </span>
        </div>
      </div>

      {/* 100% stacked bar of the whole period */}
      <div className="flex flex-col gap-1" onMouseLeave={() => setHover(null)}>
        <div className="flex h-4 w-full rounded overflow-hidden">
          {segs.map(s => (
            <div key={s.key} className="h-full" onMouseEnter={() => setHover(s.key)} onClick={() => setHover(s.key)}
              style={{ width: `${whole > 0 ? (s.seconds / whole) * 100 : 0}%`, background: s.color,
                opacity: hover && hover !== s.key ? 0.45 : 1 }} />
          ))}
        </div>
        <div className="h-4 text-[11px] text-stone-500 dark:text-zinc-400 tabular-nums">
          {hovered
            ? `${hovered.key} · ${formatDuration(hovered.seconds)} · ${pctText(hovered.seconds, whole)} of the ${isSum ? 'sum' : 'period'}`
            : isSum ? 'Each record’s whole length: time done side by side counts in each'
            : `Unrecorded ${formatDuration(unrecorded)} · ${pctText(unrecorded, data.totalSeconds)}`}
        </div>
      </div>

      {/* Categories */}
      {data.categories.length > 0 && (
        <div className="flex flex-col gap-1 min-w-0">
          <div className="flex items-center gap-2 pb-0.5">
            <div className="shrink-0 whitespace-nowrap">
              <Title>{isSum ? 'Summed time' : 'Recorded time'}</Title>
            </div>
            <Segmented<Share> value={shareShown} onChange={setShareShown} options={SHARES} compact />
            <span className="flex-1" />
            <span className="w-14 shrink-0 text-right text-[10px] text-stone-400 dark:text-zinc-500">per day</span>
          </div>
          {lines}
          {hiddenGroups > 0 && (
            <p className="text-[10px] text-stone-400 dark:text-zinc-500">+{hiddenGroups} more ({100 - shareShown}% or less)</p>
          )}
        </div>
      )}
      {data.categories.length === 0 && (
        <p className="text-xs text-stone-400 dark:text-zinc-500">No records in this period.</p>
      )}
    </div>
  );
}

// ── The records behind a line (29 Nov) ───────────────────────────────────────

interface RecordRow {
  id: string; title: string; place: string;
  start: { date: string; hour: string }; end: { date: string; hour: string };
  seconds: number; counted: number;
  /** (5 Dec) its Split share — shown in Sum when less */
  split?: number;
}
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dayText = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y) return '';
  return `${WD[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${d} ${MON[m - 1]} ${y}`;
};
const timesText = (r: RecordRow) => {
  const s = r.start.hour || 'All day';
  const e = r.end.date && r.end.date !== r.start.date ? `${dayText(r.end.date)} ${r.end.hour}`.trim() : r.end.hour;
  return e && e !== r.start.hour ? `${s}–${e}` : s;
};

function RecordsModal({ line, filter, withSleep, withWork, mode, onClose }: {
  line: Line; filter: GlobalFilter; withSleep: boolean; withWork: boolean; mode: Mode; onClose: () => void;
}) {
  const [data, setData] = useState<{ rows: RecordRow[]; counted: number; more: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pane, setPane] = useState<LogEntry | null>(null);
  useEffect(() => {
    const extra: Record<string, string> = { metric: 'timeUse.records', now: nowLocal(), name: line.name };
    if (line.category != null) extra.category = line.category;
    if (!withSleep) extra.sleep = '0';
    if (!withWork) extra.work = '0';
    if (mode === 'sum') extra.mode = 'sum';
    fetch(`/api/insights/stats?${buildParams(extra, filter)}`)
      .then(r => r.json())
      .then(d => { if (d.error) setError(d.error); else setData(d); })
      .catch(() => setError('Failed to load'));
  }, [line, filter, withSleep, withWork, mode]);
  const open = (id: string) => {
    fetch(`/api/calendar/record?id=${encodeURIComponent(id)}`)
      .then(r => r.json()).then(d => { if (!d.error) setPane(d); else setError(d.error); })
      .catch(() => setError('Could not open the record'));
  };
  return (
    <ModalShell title={line.label} onClose={onClose}>
      {error ? <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
        : !data ? <p className="text-xs text-stone-400 dark:text-zinc-500">Loading…</p>
        : (
          <div className="flex flex-col gap-2">
            <p className="text-[11px] text-stone-500 dark:text-zinc-400">
              {data.rows.length + data.more} {data.rows.length + data.more === 1 ? 'record' : 'records'} · {formatDuration(data.counted)} counted
              {data.more ? ` · newest ${data.rows.length} shown` : ''}
            </p>
            <div className="max-h-[60vh] overflow-y-auto -mx-1">
              {data.rows.map(r => (
                <button key={r.id} type="button" onClick={() => open(r.id)}
                  className="w-full flex items-start justify-between gap-3 px-1 py-1.5 rounded text-left border-t first:border-t-0 border-stone-100 dark:border-zinc-800 hover:bg-stone-50 dark:hover:bg-zinc-800">
                  <span className="flex flex-col min-w-0">
                    <span className="text-xs text-stone-700 dark:text-zinc-200 truncate">{r.title || line.name}</span>
                    <span className="text-[10px] text-stone-400 dark:text-zinc-500 truncate">
                      {dayText(r.start.date)} · {timesText(r)}{r.place ? ` · ${r.place}` : ''}
                    </span>
                  </span>
                  <span className="shrink-0 flex flex-col items-end font-mono">
                    <span className="text-[11px] text-stone-700 dark:text-zinc-200">{formatDuration(r.counted)}</span>
                    {mode === 'sum'
                      ? r.split != null && r.counted - r.split >= 60 && (
                          <span className="text-[10px] text-stone-400 dark:text-zinc-500">{formatDuration(r.split)} in Split</span>)
                      : Math.abs(r.seconds - r.counted) >= 60 && (
                          <span className="text-[10px] text-stone-400 dark:text-zinc-500">of {formatDuration(r.seconds)}</span>)}
                  </span>
                </button>
              ))}
            </div>
            <p className="text-[10px] text-stone-400 dark:text-zinc-500">
              {mode === 'sum'
                ? 'Sum: each record’s whole length in the period, even where it ran alongside others; “in Split” = its share when overlaps are split.'
                : 'Counted = what the record gave this line in the period: less than its length when it ran past the period or overlapped other records.'}
            </p>
          </div>
        )}
      {pane && typeof document !== 'undefined' && keptPortal(<DetailPanel entry={pane} onClose={() => setPane(null)} />, document.body)}
    </ModalShell>
  );
}

// The two switches are remembered on this device.
const KEEP = 'fg-time-use-view';
function kept(): { listBy: ListBy; sleep: boolean; work: boolean; mode: Mode } {
  try {
    const v = JSON.parse(localStorage.getItem(KEEP) ?? '{}');
    return { listBy: v.listBy === 'activity' ? 'activity' : 'category', sleep: v.sleep !== false, work: v.work !== false, mode: v.mode === 'sum' ? 'sum' : 'split' };
  } catch { return { listBy: 'category', sleep: true, work: true, mode: 'split' }; }
}

export function TimeUseWidget({ globalFilter }: WidgetProps) {
  const names = useNames();
  const isDark = useIsDark();
  const [listBy, setListBy] = useState<ListBy>('category');
  const [withSleep, setWithSleep] = useState(true);
  const [withWork, setWithWork] = useState(true);
  const [mode, setMode] = useState<Mode>('split');
  const [ready, setReady] = useState(false);
  useEffect(() => { const k = kept(); setListBy(k.listBy); setWithSleep(k.sleep); setWithWork(k.work); setMode(k.mode); setReady(true); }, []);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(KEEP, JSON.stringify({ listBy, sleep: withSleep, work: withWork, mode })); } catch { /* private mode */ }
  }, [listBy, withSleep, withWork, mode, ready]);
  const [data, setData] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [viewMode, setViewMode] = useState<WidgetViewMode>('summary');
  const [grain, setGrain] = useState<TrendGrain>('week');
  const [count, setCount] = useState<number>(DEFAULT_BUCKETS.week);
  const [trend, setTrend] = useState<TimeUseTrend | null>(null);
  // (28 Nov) one Trend bucket's full breakdown — the Summary layout, in a pop-up
  const [openBucket, setOpenBucket] = useState<number | null>(null);
  useEffect(() => { setOpenBucket(null); }, [trend]);
  const bucket = openBucket !== null ? trend?.buckets[openBucket] ?? null : null;
  const changeGrain = (g: TrendGrain) => { setGrain(g); setCount(DEFAULT_BUCKETS[g]); };
  // (29 Nov) the records behind a line, for the period shown (a Trend bucket's own dates)
  const [picked, setPicked] = useState<{ line: Line; filter: GlobalFilter } | null>(null);

  useEffect(() => {
    if (!ready || viewMode !== 'summary') return;
    setLoading(true);
    setError(null);
    fetch(`/api/insights/stats?${buildParams({ metric: 'timeUse.summary', now: nowLocal(), ...(!withSleep && { sleep: '0' }), ...(!withWork && { work: '0' }), ...(mode === 'sum' && { mode: 'sum' }) }, globalFilter)}`)
      .then(r => r.json())
      .then(d => {
        if (d.error) { setError(d.error); setLoading(false); return; }
        setData(d.summary ?? null);
        setLoading(false);
      })
      .catch(() => { setError('Failed to load'); setLoading(false); });
  }, [globalFilter, withSleep, withWork, mode, ready, viewMode]);

  useEffect(() => {
    if (!ready || viewMode !== 'trend') return;
    setLoading(true);
    setError(null);
    const params = buildParams({
      metric: 'timeUse.trend', grain, buckets: String(count), now: nowLocal(),
      ...(!withSleep && { sleep: '0' }), ...(!withWork && { work: '0' }), ...(mode === 'sum' && { mode: 'sum' }),
    }, globalFilter);
    fetch(`/api/insights/stats?${params}`)
      .then(r => r.json())
      .then(d => {
        if (d.error) { setError(d.error); setLoading(false); return; }
        setTrend(d.buckets ? d : null);
        setLoading(false);
      })
      .catch(() => { setError('Failed to load'); setLoading(false); });
  }, [globalFilter, withSleep, withWork, mode, ready, viewMode, grain, count]);

  return (
    <WidgetCard title="Time Use" floor={1} loading={loading} error={error}
      action={<ViewToggle value={viewMode} onChange={setViewMode} />}>
      {(viewMode === 'summary' ? data : true) && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 flex-wrap -mt-1">
            <div className="flex items-center gap-2 flex-wrap">
              <Segmented<ListBy> value={listBy} onChange={setListBy}
                options={[['category', 'Category'], ['activity', 'Activity']]} />
              <Segmented<Mode> value={mode} onChange={setMode} options={MODES} />
            </div>
            <div className="flex items-center gap-3">
              {([[names.sleep.name, withSleep, setWithSleep], [names.routineWork, withWork, setWithWork]] as const).map(([label, on, set]) => (
                <label key={label} className="flex items-center gap-1.5 text-xs text-stone-600 dark:text-zinc-300 cursor-pointer select-none">
                  <input type="checkbox" checked={on} onChange={e => set(e.target.checked)}
                    className="accent-stone-700 dark:accent-zinc-300" />
                  {label}
                </label>
              ))}
            </div>
          </div>
          {viewMode === 'summary'
            ? data && <TimeUseSummaryView data={data} isDark={isDark} listBy={listBy}
                onPick={line => setPicked({ line, filter: globalFilter })} />
            : <TimeUseTrendView data={trend} isDark={isDark} byActivity={listBy === 'activity'}
                grain={grain} onGrainChange={changeGrain} count={count} onCountChange={setCount}
                onOpenBucket={setOpenBucket} />}
        </div>
      )}
      {bucket && (
        <ModalShell title={`${bucket.label} · ${bucket.from === bucket.to ? bucket.from : `${bucket.from} → ${bucket.to}`}`}
          onClose={() => setOpenBucket(null)}
          actions={
            <div className="flex items-center gap-1">
              {[[-1, '‹', 'Previous'], [1, '›', 'Next']].map(([step, sign, name]) => {
                const to = (openBucket ?? 0) + (step as number);
                const ok = !!trend && to >= 0 && to < trend.buckets.length;
                return (
                  <button key={name as string} type="button" aria-label={name as string} disabled={!ok}
                    onClick={() => ok && setOpenBucket(to)}
                    className="w-7 h-7 rounded text-sm text-stone-500 dark:text-zinc-400 hover:bg-stone-100 dark:hover:bg-zinc-800 disabled:opacity-30">
                    {sign}
                  </button>
                );
              })}
            </div>
          }>
          <div className="max-h-[70vh] overflow-y-auto -mx-1 px-1">
            <TimeUseSummaryView data={bucket} isDark={isDark} listBy={listBy}
              onPick={line => setPicked({ line, filter: { ...globalFilter, timeMode: 'period', timePeriod: '', dateFrom: bucket.from, dateTo: bucket.to } })} />
          </div>
        </ModalShell>
      )}
      {picked && (
        <RecordsModal line={picked.line} filter={picked.filter} withSleep={withSleep} withWork={withWork} mode={mode}
          onClose={() => setPicked(null)} />
      )}
    </WidgetCard>
  );
}
