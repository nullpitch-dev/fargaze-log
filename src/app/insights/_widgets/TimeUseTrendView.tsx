'use client';
// src/app/insights/_widgets/TimeUseTrendView.tsx
//
// Time use — Trend (28 Nov 2026; Design §15.12). The shared grain × count
// window. A stacked AREA in HOURS PER DAY (so a day, a week and a month read
// the same way, and the full stack is 24 h — less with 수면 / 일상 업무 off;
// an area rather than bars since 28 Nov, as the other Trend views): the top 7
// categories (or activities) of the whole window, then Others, then
// Unrecorded in grey on top. The line is the recorded hours per day — the
// edge between recorded and unrecorded. The switches (Category | Activity,
// 수면, 일상 업무) are the widget's, shared with the Summary.

import { CssStackedAreaChart, type StackedAreaPoint, type StackedAreaSegmentDef } from '../_components/charts/css-chart-components';
import { Segmented } from '../_components/Segmented';
import { BUCKET_OPTIONS } from './WeightTrendView';
import { autoColorMap } from '../_lib/chart-colors';
import { colourOrder, type ColourSeconds } from '../_lib/time-use-colours';
import { formatDuration } from '../_lib/format';
import type { TrendGrain } from '@/lib/insights/trend-window';

export interface TimeUseTrendBucket {
  label: string;
  from: string;
  to: string;
  totalSeconds: number;
  recordedSeconds: number;
  sleepSeconds: number;
  workSeconds: number;
  days: number;
  /** (5 Dec) Split | Sum, and the categories' total */
  mode?: 'split' | 'sum';
  sumSeconds?: number;
  categories: { category: string; seconds: number; items: { name: string; seconds: number }[] }[];
  colourSeconds?: ColourSeconds;
}
export interface TimeUseTrend { grain: TrendGrain; buckets: TimeUseTrendBucket[] }

const TOP = 7;
const OTHERS = 'Others';
const UNRECORDED = 'Unrecorded';

/** One bucket's seconds per key — categories, or every activity on its own
 *  (a split category passes its cross activity on: "점심 · 업무"). */
function secondsOf(b: TimeUseTrendBucket, byActivity: boolean): Map<string, number> {
  const m = new Map<string, number>();
  for (const c of b.categories) {
    if (!byActivity) { m.set(c.category, (m.get(c.category) ?? 0) + c.seconds); continue; }
    const cut = c.category.indexOf(' · ');
    const suffix = cut >= 0 ? c.category.slice(cut) : '';
    for (const i of c.items) m.set(`${i.name}${suffix}`, (m.get(`${i.name}${suffix}`) ?? 0) + i.seconds);
  }
  return m;
}

export function TimeUseTrendView({ data, isDark, byActivity, grain, onGrainChange, count, onCountChange, onOpenBucket }: {
  data: TimeUseTrend | null;
  /** (28 Nov) tap a point → that bucket's full breakdown (the widget's pop-up) */
  onOpenBucket?: (index: number) => void;
  isDark: boolean;
  byActivity: boolean;
  grain: TrendGrain;
  onGrainChange: (g: TrendGrain) => void;
  count: number;
  onCountChange: (n: number) => void;
}) {
  const controls = (
    <div className="flex items-center justify-end gap-2 flex-wrap">
      <Segmented<TrendGrain> value={grain} onChange={onGrainChange}
        options={[['day', 'Day'], ['week', 'Week'], ['month', 'Month']]} />
      <Segmented<number> value={count} onChange={onCountChange}
        options={BUCKET_OPTIONS[grain].map(v => [v, String(v)]) as [number, string][]} />
    </div>
  );
  if (!data) return <div className="flex flex-col gap-3">{controls}</div>;

  const isSum = data.buckets[0]?.mode === 'sum';
  const per = data.buckets.map(b => secondsOf(b, byActivity));
  const totals = new Map<string, number>();
  per.forEach(m => m.forEach((v, k) => totals.set(k, (totals.get(k) ?? 0) + v)));
  const ranked = [...totals.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
  const top = ranked.slice(0, TOP);
  const hasOthers = ranked.length > TOP;
  // Colours ranked as if 수면 and 일상 업무 were both on (29 Nov), over the whole window.
  const colourTotals: Record<string, number> = {};
  for (const b of data.buckets) {
    const m = byActivity ? b.colourSeconds?.activities : b.colourSeconds?.categories;
    for (const [k, v] of Object.entries(m ?? {})) colourTotals[k] = (colourTotals[k] ?? 0) + (v as number);
  }
  const colors = autoColorMap(colourOrder(colourTotals, top), isDark);

  const series: StackedAreaSegmentDef[] = [
    ...top.map(k => ({ key: k, label: k, color: colors[k] })),
    ...(hasOthers ? [{ key: OTHERS, label: OTHERS, color: isDark ? '#71717a' : '#a8a29e' }] : []),
    ...(isSum ? [] : [{ key: UNRECORDED, label: UNRECORDED, color: isDark ? '#3f3f46' : '#e7e5e4' }]),
  ];
  const hoursPerDay = (sec: number, days: number) => (days > 0 ? sec / days / 3600 : 0);
  const points: StackedAreaPoint[] = data.buckets.map((b, i) => {
    const segments: Record<string, number> = {};
    let rest = 0;
    per[i].forEach((v, k) => { if (top.includes(k)) segments[k] = hoursPerDay(v, b.days); else rest += v; });
    if (hasOthers) segments[OTHERS] = hoursPerDay(rest, b.days);
    if (!isSum) segments[UNRECORDED] = hoursPerDay(Math.max(0, b.totalSeconds - b.recordedSeconds), b.days);
    return {
      label: b.label,
      // Sum (5 Dec): the line is the summed time, which can pass 24 h; no Unrecorded band.
      total: hoursPerDay(isSum ? (b.sumSeconds ?? b.recordedSeconds) : b.recordedSeconds, b.days),
      segments,
      meta: `recorded ${b.totalSeconds > 0 ? Math.round((b.recordedSeconds / b.totalSeconds) * 100) : 0}%`,
    };
  });

  const recorded = data.buckets.reduce((t, b) => t + b.recordedSeconds, 0);
  const summed = data.buckets.reduce((t, b) => t + (b.sumSeconds ?? b.recordedSeconds), 0);
  const period = data.buckets.reduce((t, b) => t + b.totalSeconds, 0);
  const days = data.buckets.reduce((t, b) => t + b.days, 0);
  const first = data.buckets[0], last = data.buckets[data.buckets.length - 1];

  return (
    <div className="flex flex-col gap-3">
      {controls}
      {first && (
        <p className="text-[11px] text-stone-400 dark:text-zinc-500 tabular-nums">
          {first.from} → {last.to} · recorded {period > 0 ? Math.round((recorded / period) * 100) : 0}%
          · {days > 0 ? formatDuration((isSum ? summed : recorded) / days) : '–'} / day{isSum ? ' summed' : ''}
        </p>
      )}
      <span className="text-[10px] uppercase tracking-wide text-stone-400 dark:text-zinc-500">
        Hours per day <span className="normal-case tracking-normal">· tap a point for its full breakdown</span>
      </span>
      <CssStackedAreaChart points={points} segmentDefs={series} isDark={isDark} mode="absolute"
        baselineZero highlightable maxXLabels={12} height={190} totalLabel={isSum ? 'Sum' : 'Recorded'} onPointClick={onOpenBucket}
        formatY={v => formatDuration(v * 3600)} />
    </div>
  );
}
