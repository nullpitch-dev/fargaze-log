'use client';
// src/app/calendar/_components/TimeGridView.tsx
//
// Week (7 columns) and Day (1 column) views (WBS #59), Google Calendar's
// layout:
//   header  weekday + date; clicking a date opens that Day view
//   strip   the Reading & study row, then bars (all-day and 24 h+ records),
//           at most STRIP_LANES lanes, then "+N more" (opens the day's list)
//   grid    24 hours in the display zone, scrolling; pieces from
//           time-layout.ts, overlapping ones side by side; a red line at the
//           current time in today's column
//
// Like the Month view it fills the window below its own top edge; only the
// hours scroll. On first show the grid scrolls to an hour before now when
// today is in view, otherwise to 07:00. Header and strip reserve the
// scrollbar's width (scrollbar-gutter) so their columns line up with the grid.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { CalendarEvent } from '@/lib/calendar/calendar';
import { layoutWeek, labelOf, isBar, isoWeek } from '../_lib/month-layout';
import { layoutDay, nowMinutes, stepFor, type Piece } from '../_lib/time-layout';
import { colorFor, textOn, lookOf, isOverdue, tintOf, inkOf, OVERDUE } from '../_lib/calendar-colors';
import { Bar, ReadingRow, nowColOf } from './MonthView';
import { useShown } from '@/lib/kept/hooks';

const STRIP_LANES = 3;
const BOTTOM_GAP = 16;
const MIN_GRID = 240;          // px of hours always visible; the page scrolls below this
const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface Metrics { hourH: number; gutter: number; laneH: number; readingH: number }
const WIDE:    Metrics = { hourH: 48, gutter: 52, laneH: 18, readingH: 18 };
// Fold 6 cover screen (Hyoje, 10 Nov): bigger titles (11 px), taller all-day lanes and short events.
const COMPACT: Metrics = { hourH: 40, gutter: 30, laneH: 17, readingH: 17 };

export function TimeGridView({
  dates, events, reading, showReading, today, tz, colors, isDark, compact,
  onOpenDay, onOpenDate, onOpenEvent, pinned = false,
}: {
  /** In a panel that stays put while the page scrolls (Today's side calendar): measured from
   *  the top of the screen, not of the page (27 Nov: scrolled, the grid was cut short). */
  pinned?: boolean;
  dates: string[];
  events: CalendarEvent[];     // filtered, reading excluded
  reading: CalendarEvent[];
  showReading: boolean;
  today: string;
  tz: string;
  colors: Record<string, string>;
  isDark: boolean;
  compact: boolean;
  onOpenDay: (date: string) => void;     // the day's list
  onOpenDate: (date: string) => void;    // the Day view
  onOpenEvent: (e: CalendarEvent) => void;
}) {
  const m = compact ? COMPACT : WIDE;
  const n = dates.length;
  const time = useMemo(() => new Intl.DateTimeFormat('en-GB',
    { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }), [tz]);

  // ── Full height ──
  const boxRef = useRef<HTMLDivElement>(null);
  const [avail, setAvail] = useState(0);
  const measureOn = useShown();   // kept pages: no measuring while hidden; measured again when shown
  useEffect(() => {
    const el = boxRef.current;
    if (!el || !measureOn) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      setAvail(Math.floor(window.innerHeight - (pinned ? r.top : r.top + window.scrollY) - BOTTOM_GAP));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    window.addEventListener('resize', measure);
    // Pinned: its top moves while the page scrolls until it sticks, so measure on scroll too.
    let raf = 0;
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; measure(); }); };
    if (pinned) window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      ro.disconnect(); window.removeEventListener('resize', measure);
      if (pinned) window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [pinned, measureOn]);

  // ── Now, refreshed every minute ──
  const [nowMs, setNowMs] = useState(() => Date.now());
  const onScreen = useShown();   // a hidden kept page (§15.24) doesn't tick
  useEffect(() => {
    if (!onScreen) return;
    setNowMs(Date.now());
    const id = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => clearInterval(id);
  }, [onScreen]);

  // ── Layout ──
  const strip = useMemo(
    () => layoutWeek(dates, events.filter(isBar), reading, STRIP_LANES, showReading),
    [dates, events, reading, showReading]);
  // One line of a title, in minutes at this scale: what layering needs to show it.
  const labelMin = (compact ? 15 : 14) / (m.hourH / 60);
  const minMinutes = (compact ? 15 : 8) / (m.hourH / 60);   // the least height a block is drawn
  const days = useMemo(() => dates.map(d => layoutDay(events, d, tz, labelMin, minMinutes)), [dates, events, tz, labelMin, minMinutes]);

  const readingH = strip.reading ? m.readingH : 0;
  const stripH = readingH + strip.lanesUsed * m.laneH + (strip.lanesUsed || readingH ? 4 : 6);

  // ── First scroll ──
  const scrollRef = useRef<HTMLDivElement>(null);
  const scrolled = useRef(false);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || scrolled.current) return;
    const nowCol = dates.indexOf(today);
    const mins = nowCol >= 0 ? (nowMinutes(Date.now(), today, tz) ?? 7 * 60) - 60 : 7 * 60;
    el.scrollTop = Math.max(0, (mins / 60) * m.hourH);
    scrolled.current = true;
  }, [dates, today, tz, m.hourH]);

  // ── Hidden events (Hyoje, 12 Nov): a small ▲ / ▼ on a day with events above or below
  // what the grid shows; a tap scrolls to the nearest one. ──
  const [shown, setShown] = useState<{ top: number; h: number }>({ top: 0, h: 0 });
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !measureOn) return;
    let raf = 0;
    const read = () => { raf = 0; setShown({ top: el.scrollTop, h: el.clientHeight }); };
    const on = () => { if (!raf) raf = requestAnimationFrame(read); };
    read();
    el.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => { el.removeEventListener('scroll', on); window.removeEventListener('resize', on); if (raf) cancelAnimationFrame(raf); };
  }, [measureOn]);
  const toPx = (min: number) => (min / 60) * m.hourH;
  const hidden = days.map(ps => {
    if (!shown.h) return { above: [] as number[], below: [] as number[] };
    const above = ps.filter(p => toPx(p.bottom) <= shown.top + 2).map(p => toPx(p.top));
    const below = ps.filter(p => toPx(p.top) >= shown.top + shown.h - 2).map(p => toPx(p.top));
    return { above, below };
  });
  const scrollTo = (y: number) => scrollRef.current?.scrollTo({ top: Math.max(0, y - 24), behavior: 'smooth' });
  const marker = 'pointer-events-auto ml-auto mr-1 rounded-full px-1.5 text-[10px] leading-4 tabular-nums bg-stone-200/90 text-stone-700 dark:bg-zinc-700/90 dark:text-zinc-100 shadow-sm';

  const gutterStyle = { width: m.gutter, flex: `0 0 ${m.gutter}px` };
  const reserve: React.CSSProperties = { scrollbarGutter: 'stable', overflowY: 'hidden' };

  return (
    <div ref={boxRef}
      className="select-none border border-stone-200 dark:border-zinc-800 rounded-lg overflow-hidden bg-white dark:bg-zinc-900 flex flex-col"
      style={avail > 0 ? { height: Math.max(avail, MIN_GRID + 80) } : { height: 640 }}>

      {/* Header; the gutter carries the ISO week number */}
      <div className="flex border-b border-stone-200 dark:border-zinc-800" style={reserve}>
        <div style={gutterStyle} className="flex items-end justify-center pb-2">
          <span className={`tabular-nums text-stone-400 dark:text-zinc-500 ${compact ? 'text-[9px]' : 'text-[11px]'}`}>
            W{isoWeek(dates[0])}
          </span>
        </div>
        <div className="flex-1 grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
          {dates.map(d => {
            const dow = DOW[(new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7];
            const isToday = d === today;
            return (
              <button key={d} onClick={() => onOpenDate(d)}
                className="flex flex-col items-center py-1 hover:bg-stone-50 dark:hover:bg-zinc-800/40">
                <span className={`text-[10px] uppercase tracking-wide ${isToday ? 'text-blue-600 dark:text-blue-400' : 'text-stone-400 dark:text-zinc-500'}`}>{dow}</span>
                <span className={`inline-flex items-center justify-center rounded-full ${compact ? 'w-6 h-6 text-xs' : 'w-8 h-8 text-lg'} ${
                  isToday ? 'bg-blue-600 text-white font-semibold' : 'text-stone-700 dark:text-zinc-200'}`}>
                  {Number(d.slice(8))}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Strip: reading + bars */}
      <div className="flex border-b border-stone-200 dark:border-zinc-800" style={reserve}>
        <div style={gutterStyle} />
        <div className="flex-1 relative" style={{ height: stripH }}>
          <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
            {dates.map((d, i) => (
              <div key={d} onClick={() => onOpenDay(d)}
                className={`cursor-pointer hover:bg-stone-50 dark:hover:bg-zinc-800/40 ${i < n - 1 ? 'border-r border-stone-100 dark:border-zinc-800' : ''} border-l-0`} />
            ))}
          </div>
          {strip.reading && (
            <ReadingRow cells={strip.reading} dates={dates} top={1} height={m.readingH}
              isDark={isDark} compact={compact} onOpenDay={onOpenDay} />
          )}
          {strip.bars.map(p => (
            <Bar key={p.event.id} p={p} cols={n} top={1 + readingH + p.lane * m.laneH} height={m.laneH}
              color={colorFor(p.event.category, colors)} compact={compact} isDark={isDark} nowCol={nowColOf(dates, today)} onClick={() => onOpenEvent(p.event)} />
          ))}
          {strip.more.map((k, c) => k > 0 && (
            <button key={c} onClick={() => onOpenDay(dates[c])}
              className={`absolute text-left truncate font-medium text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-100 ${compact ? 'text-[11px] px-0.5' : 'text-[11px] px-1.5'}`}
              style={{ left: `${(c / n) * 100}%`, width: `${100 / n}%`, top: 1 + readingH + strip.moreLane * m.laneH, height: m.laneH, lineHeight: `${m.laneH}px` }}>
              +{k}{compact ? '' : ' more'}
            </button>
          ))}
        </div>
      </div>

      {/* Hours. `isolate`: the grid's own layers (records stacked by start time, the now
          line z-900, the ▲ / ▼ z-950) stay inside it, under Copy recent, the record pane and
          other pop-ups (Hyoje, 22 Nov). */}
      <div className="relative isolate flex-1 min-h-0 flex flex-col">
      {(['above', 'below'] as const).map(side => hidden.some(x => x[side].length) && (
        <div key={side} className={`absolute left-0 right-0 z-[950] flex pointer-events-none ${side === 'above' ? 'top-1' : 'bottom-1'}`} style={reserve}>
          <div style={gutterStyle} />
          <div className="flex-1 grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
            {hidden.map((x, i) => (
              <div key={i} className="flex">
                {x[side].length > 0 && (
                  <button type="button" className={marker}
                    aria-label={`${x[side].length} more ${side === 'above' ? 'earlier' : 'later'}`}
                    onClick={() => scrollTo(side === 'above' ? Math.max(...x[side]) : Math.min(...x[side]) - shown.h / 2)}>
                    {side === 'above' ? '▲' : '▼'}{x[side].length > 1 ? ` ${x[side].length}` : ''}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
      <div ref={scrollRef} className="flex-1 overflow-y-auto" style={{ scrollbarGutter: 'stable' }}>
        <div className="flex relative" style={{ height: 24 * m.hourH }}>
          <div className="relative" style={gutterStyle}>
            {Array.from({ length: 23 }, (_, i) => i + 1).map(h => (
              <span key={h} className={`absolute right-1.5 -translate-y-1/2 tabular-nums text-stone-400 dark:text-zinc-500 ${compact ? 'text-[9px]' : 'text-[10px]'}`}
                style={{ top: h * m.hourH }}>
                {compact ? String(h).padStart(2, '0') : `${String(h).padStart(2, '0')}:00`}
              </span>
            ))}
          </div>
          <div className="flex-1 relative grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
            {/* hour lines */}
            <div className="absolute inset-0 pointer-events-none">
              {Array.from({ length: 23 }, (_, i) => i + 1).map(h => (
                <div key={h} className="absolute left-0 right-0 border-t border-stone-100 dark:border-zinc-800" style={{ top: h * m.hourH }} />
              ))}
            </div>
            {dates.map((d, i) => (
              <DayColumn key={d} pieces={days[i]} m={m} colors={colors} isDark={isDark} compact={compact}
                narrow={n > 1} time={time} last={i === n - 1} onOpenEvent={onOpenEvent}
                nowMin={d === today ? nowMinutes(nowMs, d, tz) : null} when={d < today ? 'past' : d > today ? 'future' : 'today'} />
            ))}
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}

function DayColumn({ pieces, m, colors, isDark, compact, narrow, time, last, nowMin, when, onOpenEvent }: {
  pieces: Piece[]; m: Metrics; colors: Record<string, string>; isDark: boolean; compact: boolean;
  narrow: boolean; time: Intl.DateTimeFormat; last: boolean; nowMin: number | null;
  when: 'past' | 'today' | 'future';
  onOpenEvent: (e: CalendarEvent) => void;
}) {
  const px = (min: number) => (min / 60) * m.hourH;
  const edge = isDark ? '#18181b' : '#ffffff';
  return (
    <div className={`relative ${last ? '' : 'border-r border-stone-100 dark:border-zinc-800'}`}>
      {pieces.map(p => {
        const color = colorFor(p.event.category, colors);
        const h = px(p.bottom - p.top);
        const e = p.event;
        const range = e.start
          ? (e.end && e.end !== e.start ? `${time.format(new Date(e.start))} – ${time.format(new Date(e.end))}` : time.format(new Date(e.start)))
          : '';
        // Columns and layering (time-layout.ts, 24 Nov). A covered title sits below what covers it.
        const step = stepFor(pieces, narrow ? 10 : 5);        // % of the day's width per depth (smaller: Hyoje, 11 Nov); smaller still on a deep day (24 Nov)
        // Its column(s) (24 Nov), indented a step per layer inside them.
        const left = p.colLeft + p.depth * step;
        const width = p.colWidth - p.depth * step;
        const below = p.labelTop > p.top;
        const twoLines = !compact && !below && px(p.labelRoom) >= 30;
        // Past, now and plans (calendar-colors.ts): records tinted, plans solid, a record
        // still going tinted up to now and dashed after it.
        const look = lookOf(e);
        const tint = tintOf(color, isDark);
        const frac = look !== 'going' || when === 'past' ? 1 : when === 'future' ? 0
          : nowMin === null ? 1 : Math.min(1, Math.max(0, (nowMin - p.top) / Math.max(1, p.bottom - p.top)));
        return (
          <div key={e.id} onClick={() => onOpenEvent(e)}
            title={`${range} ${labelOf(e)}`}
            className={`absolute cursor-pointer overflow-hidden rounded-[3px] leading-tight ${compact ? 'text-[11px] px-0.5' : narrow ? 'text-[10px] px-1' : 'text-[11px] px-1.5'}`}
            style={{
              top: px(p.top) + 0.5, height: Math.max(h - 1, compact ? 15 : 8),
              left: `calc(${left}% + 1px)`, width: `calc(${width}% - 3px)`, zIndex: p.z + 1,
              background: look === 'plan' ? color : frac < 1 ? `linear-gradient(to bottom, ${tint} ${frac * 100}%, transparent ${frac * 100}%)` : tint,
              color: look === 'plan' ? textOn(color) : inkOf(isDark),
              ...(look !== 'plan' ? { borderLeft: `3px solid ${color}` } : {}),
              boxShadow: isOverdue(e) ? `0 0 0 1px ${edge}, 0 0 0 2.5px ${OVERDUE}` : `0 0 0 1px ${edge}`,
              borderTopLeftRadius: p.continuesBefore ? 0 : undefined, borderTopRightRadius: p.continuesBefore ? 0 : undefined,
              borderBottomLeftRadius: p.continuesAfter ? 0 : undefined, borderBottomRightRadius: p.continuesAfter ? 0 : undefined,
            }}>
            {frac < 1 && (
              <span aria-hidden className="absolute left-0 right-0 bottom-0 pointer-events-none"
                style={{ top: `${frac * 100}%`, border: `1.5px dashed ${color}`, borderLeft: 'none', ...(frac > 0 ? { borderTop: 'none' } : {}) }} />
            )}
            {below ? (
              <div className="truncate" style={{ marginTop: px(p.labelTop - p.top), lineHeight: '14px' }}>
                {!compact && !narrow && <span className="opacity-80 tabular-nums mr-1">{e.start ? time.format(new Date(e.start)) : ''}</span>}
                {isOverdue(e) ? '! ' : ''}{labelOf(e)}
              </div>
            ) : twoLines ? (
              <>
                <div className="truncate font-medium pt-0.5">{isOverdue(e) ? '! ' : ''}{labelOf(e)}</div>
                <div className="truncate opacity-80 tabular-nums">{range}</div>
              </>
            ) : (
              <div className="truncate" style={{ lineHeight: `${Math.min(Math.max(h - 1, compact ? 15 : 8), 16)}px` }}>
                {!compact && !narrow && <span className="opacity-80 tabular-nums mr-1">{e.start ? time.format(new Date(e.start)) : ''}</span>}
                {isOverdue(e) ? '! ' : ''}{labelOf(e)}
              </div>
            )}
          </div>
        );
      })}
      {nowMin !== null && (
        <div className="absolute left-0 right-0 pointer-events-none z-[900]" style={{ top: px(nowMin) }}>
          <div className="relative border-t-2 border-red-500">
            <span className="absolute -left-1 -top-[5px] w-2 h-2 rounded-full bg-red-500" />
          </div>
        </div>
      )}
    </div>
  );
}
