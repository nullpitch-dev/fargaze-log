'use client';
// src/app/calendar/_components/MonthView.tsx
//
// Month view (WBS #59). Lane placement comes from month-layout.ts; this file
// sizes and draws it. Each week row is a 7-column grid of day cells with
// absolutely positioned lanes on top: bars (all-day / 24 h+), chips (timed),
// "+N more", and the optional Reading & study row under the date numbers.
//
// FULL HEIGHT: the view fills the window below its own top edge. The week
// rows share that height equally, and each row gets as many lanes as fit
// (at least MIN_LANES; the page scrolls rather than go below that).
//
// Clicking a bar or chip opens that record; clicking a day's empty space, its
// date, the reading row or "+N more" opens the day's list. A chip shows its
// time only when a day cell is at least TIME_MIN_CELL wide (Google hides it
// on a phone for the same reason).

import React, { useEffect, useRef, useState } from 'react';
import type { CalendarEvent } from '@/lib/calendar/calendar';
import { type Placed, type ReadingCell, labelOf, layoutWeek, isoWeek } from '../_lib/month-layout';
import { useShown } from '@/lib/kept/hooks';
import {
  colorFor, textOn, lookOf, isOverdue, tintOf, inkOf, OVERDUE,
  READING_TINT_LIGHT, READING_TINT_DARK, READING_INK_LIGHT, READING_INK_DARK,
} from '../_lib/calendar-colors';

const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Columns of a row of dates up to and including today: 0 = all future, dates.length = all past. */
export function nowColOf(dates: string[], today: string): number {
  if (!dates.length || today < dates[0]) return 0;
  if (today > dates[dates.length - 1]) return dates.length;
  return dates.indexOf(today) + 1;
}

export interface MonthMetrics { headerH: number; readingH: number; laneH: number; maxLanes: number }
export const METRICS_WIDE:    MonthMetrics = { headerH: 24, readingH: 18, laneH: 18, maxLanes: 6 };
// Fold 6 cover screen (Hyoje, 10 Nov): bigger titles (11 px) on taller lanes.
export const METRICS_COMPACT: MonthMetrics = { headerH: 20, readingH: 17, laneH: 17, maxLanes: 4 };
const TIME_MIN_CELL = 110;   // px
const MIN_LANES = 2;
const DOW_H = 23;            // the Mon…Sun header strip, border included
const FRAME = 3;             // outer border (2 px) + rounding slack, so no stray scrollbar
const BOTTOM_GAP = 16;       // px left free under the grid
const WEEK_COL = { wide: 30, compact: 18 };   // the ISO week-number column

export function MonthView({
  weekDates, events, reading, showReading, month, today, tz, colors, isDark, compact, onOpenDay, onOpenEvent, onOpenDate,
}: {
  weekDates: string[][];       // the grid, Monday-first
  events: CalendarEvent[];     // filtered, reading records excluded
  reading: CalendarEvent[];    // filtered reading & study records
  showReading: boolean;
  month: string;               // YYYY-MM being shown
  today: string;               // YYYY-MM-DD in the display zone
  tz: string;
  colors: Record<string, string>;
  isDark: boolean;
  compact: boolean;
  onOpenDay: (date: string) => void;
  onOpenEvent: (e: CalendarEvent) => void;
  /** Clicking a date number opens that Day view (Google's behaviour). */
  onOpenDate?: (date: string) => void;
}) {
  const m = compact ? METRICS_COMPACT : METRICS_WIDE;
  const boxRef = useRef<HTMLDivElement>(null);
  const [boxW, setBoxW] = useState(0);
  const [avail, setAvail] = useState(0);   // px from the grid's top to the window's foot
  const onScreen = useShown();   // kept pages: no measuring while hidden; measured again when shown
  useEffect(() => {
    const el = boxRef.current;
    if (!el || !onScreen) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      setBoxW(r.width);
      setAvail(Math.floor(window.innerHeight - (r.top + window.scrollY) - BOTTOM_GAP));
    };
    measure();
    // The body observer catches the toolbar wrapping or the phone filter panel opening.
    const ro = new ResizeObserver(measure);
    ro.observe(el); ro.observe(document.body);
    window.addEventListener('resize', measure);
    return () => { ro.disconnect(); window.removeEventListener('resize', measure); };
  }, [onScreen]);
  const weekCol = compact ? WEEK_COL.compact : WEEK_COL.wide;
  const cellW = (boxW - weekCol) / 7;
  const showTime = !compact && cellW >= TIME_MIN_CELL;

  // Equal rows; each week's lanes are whatever fits under its date and reading row.
  const hasReading = weekDates.map(w => showReading
    && reading.some(e => e.startDate <= w[6] && e.endDate >= w[0]));
  const minRow = m.headerH + m.readingH + MIN_LANES * m.laneH + 4;
  const rowH = avail > 0
    ? Math.max(minRow, Math.floor((avail - DOW_H - FRAME) / weekDates.length))
    : m.headerH + m.readingH + m.maxLanes * m.laneH + 4;          // before the first measure
  // The lanes fill the whole row (Hyoje, 10 Nov: no empty strip at a day's foot): the
  // lane count is rounded, and the lanes stretch or shrink a little to fit exactly.
  const weeks = weekDates.map((w, i) => {
    const free = rowH - m.headerH - (hasReading[i] ? m.readingH : 0) - 1;
    const lanes = Math.max(MIN_LANES, Math.round(free / m.laneH));
    const laneH = Math.min(m.laneH * 1.3, free / lanes);
    return { ...layoutWeek(w, events, reading, lanes, showReading), laneH };
  });
  const time = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

  return (
    <div ref={boxRef} className="select-none border border-stone-200 dark:border-zinc-800 rounded-lg overflow-hidden bg-white dark:bg-zinc-900">
      <div className="flex border-b border-stone-200 dark:border-zinc-800">
        <div className="text-[9px] text-center py-1 text-stone-300 dark:text-zinc-600 border-r border-stone-100 dark:border-zinc-800"
          style={{ width: weekCol, flex: `0 0 ${weekCol}px` }}>{compact ? '' : 'Wk'}</div>
        <div className="flex-1 grid grid-cols-7">
          {DOW.map(d => (
            <div key={d} className="text-[10px] uppercase tracking-wide text-center py-1 text-stone-400 dark:text-zinc-500">{d}</div>
          ))}
        </div>
      </div>

      {weeks.map((w, wi) => {
        const readingH = w.reading ? m.readingH : 0;
        const height = rowH;
        const laneTop = (lane: number) => m.headerH + readingH + lane * w.laneH;
        return (
          <div key={w.dates[0]} className={`flex ${wi < weeks.length - 1 ? 'border-b border-stone-200 dark:border-zinc-800' : ''}`}
            style={{ height }}>
            <div className={`text-center tabular-nums text-stone-400 dark:text-zinc-500 border-r border-stone-100 dark:border-zinc-800 bg-stone-50/60 dark:bg-zinc-950/30 ${
              compact ? 'text-[9px]' : 'text-[10px]'}`}
              style={{ width: weekCol, flex: `0 0 ${weekCol}px`, paddingTop: 5 }}>
              {compact ? isoWeek(w.dates[0]) : `W${isoWeek(w.dates[0])}`}
            </div>
            <div className="relative flex-1 min-w-0">
            {/* Day cells: background, date number, click target */}
            <div className="absolute inset-0 grid grid-cols-7">
              {w.dates.map((d, i) => {
                const inMonth = d.startsWith(month);
                const isToday = d === today;
                return (
                  <div key={d} onClick={() => onOpenDay(d)}
                    className={`cursor-pointer ${i < 6 ? 'border-r border-stone-100 dark:border-zinc-800' : ''} ${
                      inMonth ? '' : 'bg-stone-50/70 dark:bg-zinc-950/40'} hover:bg-stone-50 dark:hover:bg-zinc-800/40`}>
                    <div className="flex justify-center" style={{ height: m.headerH, paddingTop: 3 }}>
                      <span onClick={onOpenDate ? ev => { ev.stopPropagation(); onOpenDate(d); } : undefined}
                        className={`inline-flex items-center justify-center rounded-full leading-none hover:ring-1 hover:ring-stone-300 dark:hover:ring-zinc-600 ${
                        compact ? 'text-[10px] w-4 h-4' : 'text-[11px] w-5 h-5'} ${
                        isToday ? 'bg-blue-600 text-white font-semibold'
                          : inMonth ? 'text-stone-700 dark:text-zinc-200' : 'text-stone-300 dark:text-zinc-600'}`}>
                        {Number(d.slice(8))}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {w.reading && (
              <ReadingRow cells={w.reading} dates={w.dates} top={m.headerH} height={m.readingH}
                isDark={isDark} compact={compact} onOpenDay={onOpenDay} />
            )}

            {w.bars.map(p => (
              <Bar key={`b-${p.event.id}`} p={p} top={laneTop(p.lane)} height={w.laneH}
                color={colorFor(p.event.category, colors)} compact={compact} isDark={isDark} nowCol={nowColOf(w.dates, today)}
                onClick={() => onOpenEvent(p.event)} onTouchDay={col => onOpenDay(w.dates[col])} />
            ))}

            {w.chips.map(p => (
              <Chip key={`c-${p.event.id}`} p={p} top={laneTop(p.lane)} height={w.laneH}
                color={colorFor(p.event.category, colors)} compact={compact}
                time={p.event.start ? time.format(new Date(p.event.start)) : ''} showTime={showTime}
                onClick={() => onOpenEvent(p.event)} onTouchDay={() => onOpenDay(w.dates[p.startCol])} />
            ))}

            {w.more.map((n, c) => n > 0 && (
              <button key={`m-${c}`} onClick={() => onOpenDay(w.dates[c])}
                className={`absolute text-left truncate font-medium text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-100 ${
                  compact ? 'text-[11px] px-0.5' : 'text-[11px] px-1.5'}`}
                style={{ left: `${(c / 7) * 100}%`, width: `${100 / 7}%`, top: laneTop(w.moreLane), height: w.laneH, lineHeight: `${w.laneH}px` }}>
                +{n}{compact ? '' : ' more'}
              </button>
            ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Pieces ──────────────────────────────────────────────────────────────────

/** A bar across `span` of `cols` columns. Shared with the Week / Day strip. */
/** A tap with a finger (Hyoje, 10 Nov): on the phone the month's bars are too small to aim
 *  at, so a touch anywhere in a day opens that day's list; a mouse click still opens the event. */
export function isTouch(e: React.MouseEvent): boolean {
  const t = (e.nativeEvent as any).pointerType;
  if (t) return t === 'touch' || t === 'pen';
  return typeof window !== 'undefined' && !!window.matchMedia?.('(hover: none)').matches;
}

export function Bar({ p, top, height, color, compact, onClick, onTouchDay, cols = 7, isDark, nowCol }: {
  p: Placed; top: number; height: number; color: string; compact: boolean; onClick: () => void; cols?: number;
  /** Month view: a touch opens the day under the finger (its column) instead. */
  onTouchDay?: (col: number) => void;
  isDark: boolean;
  /** Columns of this row up to and including today (0 = the row is all future, cols = all past). */
  nowCol: number;
}) {
  const span = p.endCol - p.startCol + 1;
  const e = p.event;
  const look = lookOf(e);
  const tint = tintOf(color, isDark);
  // A record still going: tinted up to today, dashed after it.
  const frac = look === 'going' ? Math.min(1, Math.max(0, (nowCol - p.startCol) / span)) : 1;
  const r = `${p.continuesBefore ? 0 : 3}px ${p.continuesAfter ? 0 : 3}px ${p.continuesAfter ? 0 : 3}px ${p.continuesBefore ? 0 : 3}px`;
  return (
    <div onClick={e => {
      e.stopPropagation();
      if (onTouchDay && isTouch(e)) {
        const box = (e.currentTarget.parentElement ?? e.currentTarget).getBoundingClientRect();
        const col = Math.min(cols - 1, Math.max(0, Math.floor(((e.clientX - box.left) / box.width) * cols)));
        onTouchDay(col);
      } else onClick();
    }}
      title={labelOf(p.event)}
      className={`absolute cursor-pointer truncate ${compact ? 'text-[11px] px-0.5' : 'text-[11px] px-1.5'}`}
      style={{
        left: `calc(${(p.startCol / cols) * 100}% + ${p.continuesBefore ? 0 : 2}px)`,
        width: `calc(${(span / cols) * 100}% - ${(p.continuesBefore ? 0 : 2) + (p.continuesAfter ? 0 : 3)}px)`,
        top: top + 1, height: height - 2, lineHeight: `${height - 2}px`,
        // Past, now and plans (calendar-colors.ts): records tinted, plans solid.
        background: look === 'plan' ? color : frac < 1 ? `linear-gradient(to right, ${tint} ${frac * 100}%, transparent ${frac * 100}%)` : tint,
        color: look === 'plan' ? textOn(color) : inkOf(isDark),
        ...(look !== 'plan' && !p.continuesBefore ? { borderLeft: `3px solid ${color}` } : {}),
        ...(isOverdue(e) ? { boxShadow: `0 0 0 1.5px ${OVERDUE}` } : {}),
        borderRadius: r,
      }}>
      {frac < 1 && (
        <span aria-hidden className="absolute inset-y-0 right-0 pointer-events-none"
          style={{ left: `${frac * 100}%`, border: `1.5px dashed ${color}`, ...(frac > 0 ? { borderLeft: 'none' } : {}), borderRadius: frac > 0 ? `0 ${p.continuesAfter ? 0 : 3}px ${p.continuesAfter ? 0 : 3}px 0` : r }} />
      )}
      <span className="relative">{p.continuesBefore ? '‹ ' : ''}{isOverdue(e) ? '! ' : ''}{labelOf(e)}</span>
    </div>
  );
}

function Chip({ p, top, height, color, compact, time, showTime, onClick, onTouchDay }: {
  p: Placed; top: number; height: number; color: string; compact: boolean; time: string; showTime: boolean;
  onClick: () => void; onTouchDay?: () => void;
}) {
  // A record: dot and text, as Google does. A plan: the solid colour (#71, Hyoje 10 Nov);
  // still to confirm: a red ring and "!". Still going: a hollow dot.
  const look = lookOf(p.event);
  const plan = look === 'plan';
  return (
    <div onClick={e => { e.stopPropagation(); if (onTouchDay && isTouch(e)) onTouchDay(); else onClick(); }}
      title={`${time} ${labelOf(p.event)}`}
      className={`absolute cursor-pointer flex items-center gap-1 rounded-sm ${plan ? '' : 'hover:bg-stone-100 dark:hover:bg-zinc-800 text-stone-700 dark:text-zinc-200'} ${
        compact ? 'text-[11px] px-0.5' : 'text-[11px] px-1.5'}`}
      style={{
        left: `calc(${(p.startCol / 7) * 100}% + ${plan ? 1 : 0}px)`, width: `calc(${100 / 7}% - ${plan ? 3 : 0}px)`,
        top: top + (plan ? 1 : 0), height: height - (plan ? 2 : 0),
        ...(plan ? { background: color, color: textOn(color) } : {}),
        ...(isOverdue(p.event) ? { boxShadow: `0 0 0 1.5px ${OVERDUE}` } : {}),
      }}>
      {!plan && (compact
        ? <span className="shrink-0 self-stretch my-[3px] rounded-full" style={{ width: 2, background: color }} />
        : <span className="shrink-0 rounded-full" style={look === 'going' ? { width: 7, height: 7, border: `1.5px solid ${color}` } : { width: 7, height: 7, background: color }} />)}
      {showTime && <span className={`shrink-0 tabular-nums ${plan ? 'opacity-80' : 'text-stone-400 dark:text-zinc-500'}`}>{time}</span>}
      <span className="truncate">{isOverdue(p.event) ? '! ' : ''}{labelOf(p.event)}</span>
    </div>
  );
}

/** The Reading & study row. Shared with the Week / Day strip. */
export function ReadingRow({ cells, dates, top, height, isDark, compact, onOpenDay }: {
  cells: ReadingCell[]; dates: string[]; top: number; height: number;
  isDark: boolean; compact: boolean; onOpenDay: (d: string) => void;
}) {
  const cols = dates.length;
  const tint = isDark ? READING_TINT_DARK : READING_TINT_LIGHT;
  const ink  = isDark ? READING_INK_DARK : READING_INK_LIGHT;
  return (
    <>
      {cells.map((c, i) => {
        if (!c.ongoing.length) return null;
        const prevOn = i > 0 && cells[i - 1].ongoing.length > 0;
        const nextOn = i < cols - 1 && cells[i + 1].ongoing.length > 0;
        const marks = [
          ...c.starts.map(e => `▶ ${labelOf(e)}`),
          ...c.finishes.map(e => `✓ ${labelOf(e)}`),
        ];
        return (
          <div key={dates[i]} onClick={e => { e.stopPropagation(); onOpenDay(dates[i]); }}
            title={c.ongoing.map(labelOf).join('\n')}
            className={`absolute cursor-pointer truncate flex items-center gap-1 ${compact ? 'text-[11px] px-0.5' : 'text-[10px] px-1.5'}`}
            style={{
              left: `${(i / cols) * 100}%`, width: `${100 / cols}%`, top, height: height - 1,
              background: tint, color: ink,
              borderTopLeftRadius: prevOn ? 0 : 3, borderBottomLeftRadius: prevOn ? 0 : 3,
              borderTopRightRadius: nextOn ? 0 : 3, borderBottomRightRadius: nextOn ? 0 : 3,
            }}>
            {marks.length
              ? <span className="truncate font-medium">{marks[0]}{marks.length > 1 ? ` +${marks.length - 1}` : ''}</span>
              : <><BookIcon /><span className="tabular-nums">{c.ongoing.length}</span></>}
          </div>
        );
      })}
    </>
  );
}

function BookIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" className="shrink-0">
      <path d="M8 3.5C6.5 2.5 4.5 2 2 2v11c2.5 0 4.5.5 6 1.5 1.5-1 3.5-1.5 6-1.5V2c-2.5 0-4.5.5-6 1.5zM8 3.5v11" />
    </svg>
  );
}

// ── Day list (the pop-up for a date) ────────────────────────────────────────

export function DayList({ date, events, reading, tz, colors, isDark, onOpenEvent, plain = false }: {
  date: string; events: CalendarEvent[]; reading: { e: CalendarEvent; day: number; of: number }[];
  tz: string; colors: Record<string, string>; isDark: boolean;
  onOpenEvent: (e: CalendarEvent) => void;
  /** Schedule view: no own scroll box, no "Nothing recorded" line. */
  plain?: boolean;
}) {
  const time = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const short = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const barsFirst = [...events].sort((a, b) => {
    const ab = a.kind === 'allDay' || (a.startDate < date) ? 0 : 1;
    const bb = b.kind === 'allDay' || (b.startDate < date) ? 0 : 1;
    return ab - bb || (a.start ?? '').localeCompare(b.start ?? '');
  });

  // Two short lines (Hyoje, 10 Nov: the title gets the room; a longer list is fine).
  const whenOf = (e: CalendarEvent): [string, string] => {
    if (e.kind === 'allDay') return e.startDate === e.endDate ? ['All day', ''] : [short(e.startDate), `– ${short(e.endDate)}`];
    if (!e.start) return ['', ''];
    const s = e.startDate < date ? `${short(e.startDate)} ${time.format(new Date(e.start))}` : time.format(new Date(e.start));
    if (!e.end || e.end === e.start) return [s, ''];
    const t = e.endDate > date ? `${short(e.endDate)} ${time.format(new Date(e.end))}` : time.format(new Date(e.end));
    return [s, `– ${t}`];
  };

  const ink = isDark ? READING_INK_DARK : READING_INK_LIGHT;
  return (
    <div className={plain ? 'flex flex-col gap-1.5' : 'flex flex-col gap-3 max-h-[70vh] overflow-y-auto -mx-1 px-1'}>
      {reading.length > 0 && (
        <div className="flex flex-col gap-0.5">
          <p className="text-[10px] uppercase tracking-wide text-stone-400 dark:text-zinc-500">Reading &amp; study</p>
          {reading.map(({ e, day, of }) => (
            <button key={e.id} onClick={() => onOpenEvent(e)}
              className="flex items-baseline gap-2 text-xs text-left rounded px-1 -mx-1 py-0.5 hover:bg-stone-100 dark:hover:bg-zinc-800">
              <span className="shrink-0 w-4 text-center" style={{ color: ink }}>
                {e.startDate === date ? '▶' : e.endDate === date ? '✓' : '·'}
              </span>
              <span className="truncate text-stone-800 dark:text-zinc-100">{labelOf(e)}</span>
              <span className="ml-auto shrink-0 tabular-nums text-[11px] text-stone-400 dark:text-zinc-500">day {day} of {of}</span>
            </button>
          ))}
        </div>
      )}
      <div className="flex flex-col gap-0.5">
        {barsFirst.length === 0 && !plain && <p className="text-xs text-stone-400 dark:text-zinc-500">Nothing recorded.</p>}
        {barsFirst.map(e => (
          <button key={e.id} onClick={() => onOpenEvent(e)}
            className="flex items-start gap-2 text-xs text-left rounded px-1 -mx-1 py-1 hover:bg-stone-100 dark:hover:bg-zinc-800">
            {/* A plan: a square in its colour (red ring: still to confirm); still going: hollow. */}
            <span className={`shrink-0 mt-[4px] ${e.plan ? 'rounded-[2px]' : 'rounded-full'}`} style={{
              width: 8, height: 8,
              ...(e.untilPlanned && !e.plan ? { border: `1.5px solid ${colorFor(e.category, colors)}` } : { background: colorFor(e.category, colors) }),
              ...(isOverdue(e) ? { boxShadow: `0 0 0 1.5px ${OVERDUE}` } : {}),
            }} />
            <span className="shrink-0 w-[76px] tabular-nums text-[11px] leading-tight text-stone-500 dark:text-zinc-400">
              <span className="block">{whenOf(e)[0]}</span>
              {whenOf(e)[1] && <span className="block">{whenOf(e)[1]}</span>}
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-[13px] leading-tight text-stone-800 dark:text-zinc-100 break-words">{labelOf(e)}{e.plan
                ? <span className={`ml-1.5 text-[10px] ${isOverdue(e) ? 'text-red-500' : 'text-stone-400 dark:text-zinc-500'}`}>{isOverdue(e) ? '! to confirm' : 'plan'}</span>
                : e.untilPlanned ? <span className="ml-1.5 text-[10px] text-stone-400 dark:text-zinc-500">going</span> : null}</span>
              {e.title && e.name && <span className="block text-[10px] text-stone-400 dark:text-zinc-500">{e.name}</span>}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
