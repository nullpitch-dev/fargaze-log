'use client';

// The record form's inputs (#70 step 3). Small and plain: a text box that can suggest,
// a drop-down that keeps an old value outside its list, a number box that hands the
// text through (the server says when it isn't a number), chips, and item lists.

import { useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { keptPortal } from '@/app/_components/keptPortal';
import { useBackToClose } from '@/app/_components/useBackToClose';

// About 30 px tall (Hyoje, 8 Dec: the boxes were taller than the pills beside them; was py-1.5).
export const inputBase = 'w-full min-w-0 bg-white dark:bg-zinc-900 border border-stone-300 dark:border-zinc-600 rounded px-2 text-stone-900 dark:text-zinc-50 placeholder-stone-400 dark:placeholder-zinc-500 focus:outline-none focus:border-stone-500 dark:focus:border-zinc-400 dark:[color-scheme:dark]';
export const inputCls = `${inputBase} py-1 text-sm`;
/** A read-only box with the inputs' height (Relationship, calculated amounts). */
export const shownCls = 'rounded border border-stone-200 dark:border-zinc-700 bg-stone-100 dark:bg-zinc-800 px-2 py-1 text-sm';
export const linkBtn = 'text-xs text-stone-500 dark:text-zinc-400 hover:text-stone-800 dark:hover:text-zinc-100';
export const addBtn = 'text-xs px-2 py-1 rounded border border-dashed border-stone-300 dark:border-zinc-600 text-stone-600 dark:text-zinc-300 hover:bg-stone-50 dark:hover:bg-zinc-800';

// ── Layout ───────────────────────────────────────────────────────────────────

/** "+ Add …" as a small link at the right end of a heading line (Hyoje, 8 Dec: one kind of
 *  add control, none of them dashed boxes on the left edge). */
export function AddLink({ onClick, children, disabled }: { onClick: () => void; children: ReactNode; disabled?: boolean }) {
  return <button type="button" onClick={onClick} disabled={disabled} className={`${linkBtn} whitespace-nowrap disabled:opacity-40`}>{children}</button>;
}

export function Section({ title, onRemove, onReset, children, folded, summary, action, help }: { title: string; onRemove?: () => void; onReset?: () => void; children: ReactNode;
  /** Shown first at the right of the title line: an AddLink (8 Dec). */
  action?: ReactNode;
  /** A note behind a "?" beside the title (8 Dec: the Time section's help line). */
  help?: string;
  /** Starts folded: the title opens it (Notes, Hyoje 22 Nov). Default off. */
  folded?: boolean;
  /** Shown grey beside the title while folded (the first line of the notes). */
  summary?: string }) {
  const [open, setOpen] = useState(!folded);
  const [helpOpen, setHelpOpen] = useState(false);
  const helpBtn = help && (
    <button type="button" onClick={() => setHelpOpen(v => !v)} aria-expanded={helpOpen} aria-label="Help" title="Help"
      className="ml-2 inline-flex h-4 w-4 items-center justify-center rounded-full border border-stone-300 dark:border-zinc-600 text-[10px] font-normal normal-case tracking-normal text-stone-500 dark:text-zinc-400 align-middle">?</button>
  );
  return (
    // Denser, with titles and borders that stand out more (Hyoje, 12 Nov).
    <section className="bg-white dark:bg-zinc-900 border-[1.5px] sm:border border-stone-400 dark:border-zinc-500 rounded-lg px-3 py-2.5 sm:p-4 shadow-sm">
      <div className={`flex items-center justify-between gap-3 ${open ? 'mb-2' : ''}`}>
        {folded ? (
          <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} className="flex-1 min-w-0 flex items-baseline gap-2 text-left">
            <h2 className="shrink-0 text-xs font-semibold uppercase tracking-widest text-stone-700 dark:text-zinc-200">{open ? '▾' : '▸'} {title}</h2>
            {!open && summary && <span className="truncate text-xs text-stone-400 dark:text-zinc-500">{summary}</span>}
          </button>
        ) : (
          <h2 className="text-xs font-semibold uppercase tracking-widest text-stone-700 dark:text-zinc-200">{title}{helpBtn}</h2>
        )}
        <span className="flex items-center gap-3">
          {open && action}
          {open && onReset && <button type="button" onClick={onReset} className={linkBtn} title="Clear what was measured or paid, keep the rest">Reset</button>}
          {onRemove && <button type="button" onClick={onRemove} className={linkBtn} title="Empty this section and hide it">Remove</button>}
        </span>
      </div>
      {open && helpOpen && help && <p className="-mt-1 mb-2 text-xs text-stone-500 dark:text-zinc-400">{help}</p>}
      {open && <div className="flex flex-col gap-2.5">{children}</div>}
    </section>
  );
}

/** A labelled row. `cols` = how many boxes sit side by side from 640 px. */
export function Field({ label, note, children, group }: { label: string; note?: ReactNode; children: ReactNode;
  /** Holds pills (Choice): a plain box, not a <label> — a tap between pills would press the first. */
  group?: boolean }) {
  const Tag = group ? 'div' : 'label';
  return (
    <Tag className="flex flex-col gap-0.5 min-w-0">
      <span className="text-xs text-stone-500 dark:text-zinc-400">{label}</span>
      {children}
      {note && <span className="text-xs text-stone-400 dark:text-zinc-500">{note}</span>}
    </Tag>
  );
}

export function Row({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 ${className}`}>{children}</div>;
}

// ── Text with suggestions ────────────────────────────────────────────────────

/** Suggestions that start with the text come first, then those that contain it. */
export function filterSuggestions(all: string[], text: string, max = 8): string[] {
  const q = text.trim().toLowerCase();
  if (!q) return all.slice(0, max);
  // The exact value is listed first (typing 음료 still shows 음료 above 구매 - 음료, Hyoje
  // 8 Nov), and alone too (14 Nov: 계 showed 계란 but 계란 showed nothing — a tap on it is
  // how a finished word is added, as on the phone's keyboard Enter may not reach the box).
  const exact: string[] = [], starts: string[] = [], has: string[] = [];
  for (const v of all) {
    const l = v.toLowerCase();
    if (l === q) exact.push(v);
    else if (l.startsWith(q)) starts.push(v); else if (l.includes(q)) has.push(v);
    if (starts.length >= max) break;
  }
  const others = [...starts, ...has];
  return [...exact, ...others].slice(0, max);
}

export function Text({ value, onChange, placeholder, suggest, describe, onPick, className = '', autoFocus, onEnter, onBlur, disabled, wideList, keepOpen, clearable, small }: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  /** Values to suggest (most used first). Anything may still be typed. */
  suggest?: string[];
  /** A grey note beside a suggestion, e.g. the activity's category. */
  describe?: (v: string) => string | undefined;
  onPick?: (v: string) => void;
  className?: string;
  autoFocus?: boolean;
  onEnter?: () => void;
  /** Gets the box's text as the browser has it (a Korean syllable still being typed is in it). */
  onBlur?: (text: string) => void;
  disabled?: boolean;
  /** The suggestions take the width of the nearest positioned parent (e.g. the whole
   *  Activity : Title row, Hyoje 10 Nov) instead of the box's own. Default off. */
  wideList?: boolean;
  /** The suggestions stay open after a pick, for adding several in a row (TagInput, 13 Nov).
   *  Default off. */
  keepOpen?: boolean;
  /** An × inside the box empties it (Hyoje, 8 Dec: long places and titles). Default off. */
  clearable?: boolean;
  /** Chip height (TagInput's box, 8 Dec: as tall as the chips beside it). Default off. */
  small?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const showClear = clearable && !disabled && value !== '';
  const [hi, setHi] = useState(-1);
  const id = useId();
  const items = useMemo(() => (open && suggest ? filterSuggestions(suggest, value) : []), [open, suggest, value]);
  const pick = (v: string) => { onChange(v); onPick?.(v); setOpen(!!keepOpen); setHi(-1); };
  return (
    <div className={`${wideList ? '' : 'relative '}min-w-0 ${className}`}>
      <div className={clearable ? 'relative' : 'contents'}>
      <input
        ref={inputRef}
        value={value}
        autoFocus={autoFocus}
        onChange={e => { onChange(e.target.value); setOpen(true); setHi(-1); }}
        onFocus={() => setOpen(true)}
        onBlur={e => { setOpen(false); onBlur?.(e.currentTarget.value); }}
        onKeyDown={e => {
          if (e.key === 'ArrowDown' && items.length) { e.preventDefault(); setOpen(true); setHi(h => Math.min(items.length - 1, h + 1)); }
          else if (e.key === 'ArrowUp' && items.length) { e.preventDefault(); setHi(h => Math.max(-1, h - 1)); }
          else if (e.key === 'Enter') {
            if (hi >= 0 && items[hi]) { e.preventDefault(); pick(items[hi]); }
            else if (onEnter) { e.preventDefault(); onEnter(); if (keepOpen) setOpen(true); }
          } else if (e.key === 'Escape') setOpen(false);
        }}
        placeholder={placeholder}
        role={suggest ? 'combobox' : undefined}
        aria-expanded={suggest ? items.length > 0 : undefined}
        aria-controls={suggest ? id : undefined}
        autoComplete="off"
        // A box that takes a word on Enter asks the phone's keyboard for Done, not Next
        // (Hyoje, 8 Dec: Samsung's Next moved on and the new name was never added).
        enterKeyHint={onEnter ? 'done' : undefined}
        disabled={disabled}
        className={`${small ? `${inputBase} py-0.5 text-xs` : inputCls} ${showClear ? 'pr-7' : ''} disabled:bg-stone-100 dark:disabled:bg-zinc-800 disabled:text-stone-500 dark:disabled:text-zinc-400`}
      />
      {showClear && (
        <button type="button" aria-label="Clear" tabIndex={-1}
          onMouseDown={e => e.preventDefault()}
          onClick={() => { onChange(''); setHi(-1); inputRef.current?.focus(); }}
          className="absolute right-1 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded-full text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 text-base leading-none">×</button>
      )}
      </div>
      {items.length > 0 && (
        <ul id={id} role="listbox" className="absolute z-30 left-0 right-0 mt-1 max-h-64 overflow-auto rounded border border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-lg text-sm">
          {items.map((v, i) => (
            <li key={v} role="option" aria-selected={i === hi}
              onMouseDown={e => { e.preventDefault(); pick(v); }}
              className={`px-2 py-1.5 cursor-pointer flex justify-between gap-2 ${i === hi ? 'bg-stone-100 dark:bg-zinc-800' : 'hover:bg-stone-50 dark:hover:bg-zinc-800'}`}>
              <span className="truncate text-stone-800 dark:text-zinc-100">{v}</span>
              {describe?.(v) && <span className="shrink-0 text-xs text-stone-400 dark:text-zinc-500">{describe(v)}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ── Drop-down ────────────────────────────────────────────────────────────────

export interface Opt { value: string; label?: string }

/** A list value. An old value that is no longer in the list stays, marked. */
export function Select({ value, onChange, options, empty = '—', className = '' }: { value: string; onChange: (v: string) => void; options: (string | Opt)[]; empty?: string; className?: string }) {
  // Not the phone's own picker (Hyoje, 12 Nov: "so ugly", a full screen of radio rows): a
  // button that opens a sheet of pills — one tap, a few rows (PickerSheet).
  const opts = options.map(o => (typeof o === 'string' ? { value: o } : o));
  const missing = value !== '' && !opts.some(o => o.value === value);
  const [open, setOpen] = useState(false);
  const shown = value === '' ? '' : opts.find(o => o.value === value)?.label ?? value;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}
        className={`${inputCls} flex items-center justify-between gap-1 text-left ${missing ? 'border-red-400 dark:border-red-500' : ''} ${className}`}>
        <span className={`truncate ${value === '' ? 'text-stone-400 dark:text-zinc-500' : ''}`}>{value === '' ? empty : shown}{missing ? ' (not in the list)' : ''}</span>
        <span aria-hidden className="shrink-0 text-[10px] text-stone-400 dark:text-zinc-500">▾</span>
      </button>
      {open && (
        <PickerSheet value={value} options={opts} empty={empty} missing={missing}
          onPick={v => onChange(v)} onClose={() => setOpen(false)} />
      )}
    </>
  );
}

/** The sheet behind Select: pills in a grid sized to the longest label (4 → 1 per row), the
 *  current one filled, the empty choice first; a search box for long lists. Back closes it. */
function PickerSheet({ value, options, empty, missing, onPick, onClose }: {
  value: string; options: Opt[]; empty: string; missing: boolean; onPick: (v: string) => void; onClose: () => void;
}) {
  const dismiss = useBackToClose(onClose);
  const [q, setQ] = useState('');
  const longest = Math.max(0, ...options.map(o => [...(o.label ?? o.value)].length));
  const cols = longest <= 4 ? 4 : longest <= 8 ? 3 : longest <= 14 ? 2 : 1;
  const search = options.length > 15;
  const list = q.trim() ? options.filter(o => (o.label ?? o.value).toLowerCase().includes(q.trim().toLowerCase())) : options;
  const pick = (v: string) => dismiss(() => onPick(v));
  const pill = (on: boolean, red = false) => `shrink-0 rounded-full border px-2 py-1.5 text-sm leading-tight truncate ${on
    ? red ? 'border-red-400 bg-red-50 text-red-800 dark:border-red-500 dark:bg-red-950 dark:text-red-200' : 'border-stone-700 bg-stone-800 text-white dark:border-zinc-300 dark:bg-zinc-200 dark:text-zinc-900'
    : 'border-stone-300 text-stone-700 dark:border-zinc-600 dark:text-zinc-200 hover:bg-stone-50 dark:hover:bg-zinc-800'}`;
  if (typeof document === 'undefined') return null;
  return keptPortal(
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/40" onClick={() => dismiss()}>
      <div onClick={e => e.stopPropagation()}
        className="w-full sm:max-w-md max-h-[70dvh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 shadow-xl">
        <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-stone-300 dark:bg-zinc-600 sm:hidden" />
        {search && (
          <div className="px-3 pt-3">
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search" className={inputCls} />
          </div>
        )}
        {/* The list scrolls; each row keeps its height (Hyoje, 12 Nov: a long list — time
            zones — squeezed every row into the sheet, cutting the labels in half). */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="p-3 grid gap-2 auto-rows-max" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
            {!q && <button type="button" onClick={() => pick('')} className={`${pill(value === '')} border-dashed`}>{empty}</button>}
            {missing && !q && <button type="button" onClick={() => pick(value)} className={pill(true, true)}>{value}</button>}
            {list.map(o => (
              <button type="button" key={o.value} onClick={() => pick(o.value)} className={pill(o.value === value)}
                ref={o.value === value ? (el => { if (el && !q) el.scrollIntoView({ block: 'center' }); }) : undefined}>{o.label ?? o.value}</button>
            ))}
          </div>
        </div>
        <button type="button" onClick={() => dismiss()}
          className="border-t border-stone-200 dark:border-zinc-700 py-3 text-sm font-medium text-stone-600 dark:text-zinc-300">Cancel</button>
      </div>
    </div>,
    document.body,
  );
}

// ── Pick from a list, by typing ──────────────────────────────────────────────

/**
 * A list value found by typing (5 Nov: alcohol, cost category — "like Ingredients").
 * Shows the chosen value's label; typing filters the list (any part of the label);
 * leaving without picking goes back to the chosen value. An old value outside the
 * list shows red, as in a drop-down.
 */
export function PickText({ value, onChange, options, placeholder, clearable }: { value: string; onChange: (v: string) => void; options: Opt[]; placeholder?: string; clearable?: boolean }) {
  const [text, setText] = useState<string | null>(null);   // null = not typing
  const labelOf = (v: string) => options.find(o => o.value === v)?.label ?? options.find(o => o.value === v)?.value ?? v;
  const byLabel = useMemo(() => new Map(options.map(o => [o.label ?? o.value, o.value])), [options]);
  const labels = useMemo(() => options.map(o => o.label ?? o.value), [options]);
  const missing = value !== '' && !options.some(o => o.value === value);
  return (
    <div className="flex flex-col gap-0.5 min-w-0">
      <div className={missing && text == null ? '[&_input]:border-red-400 dark:[&_input]:border-red-500' : ''}>
        <Text
          value={text ?? labelOf(value)}
          onChange={v => setText(v)}
          suggest={labels}
          placeholder={placeholder}
          clearable={clearable}
          onPick={l => { const v = byLabel.get(l); if (v != null) onChange(v); setText(null); }}
          onEnter={() => { const v = byLabel.get((text ?? '').trim()); if (v != null) onChange(v); else if ((text ?? '').trim() === '') onChange(''); setText(null); }}
          onBlur={() => { const t = (text ?? '').trim(); if (text != null) { const v = byLabel.get(t); if (v != null) onChange(v); else if (t === '') onChange(''); } setText(null); }}
        />
      </div>
      {missing && text == null && <span className="text-xs text-red-700 dark:text-red-300">Not in the list</span>}
    </div>
  );
}

/** A note that stays folded ("+ Note") until it is wanted or already has text. */
export function NoteBox({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  if (!open && !value) {
    return <div><button type="button" onClick={() => setOpen(true)} className="text-xs text-stone-500 dark:text-zinc-400 hover:text-stone-800 dark:hover:text-zinc-100">+ Note</button></div>;
  }
  return <Text value={value} onChange={onChange} placeholder="Note" autoFocus={open && !value} />;
}

/** Ingredients with "+ Note" beside the box (food and drink, Hyoje 14 Nov): the note opens
 *  below when wanted or already written. */
export function IngredientsNote({ values, onChange, suggest, describe, known, note, onNote }: {
  values: string[]; onChange: (v: string[]) => void; suggest?: string[];
  describe?: (v: string) => string | undefined; known?: Set<string>;
  note: string; onNote: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const shown = open || !!note;
  return (
    <div className="flex flex-col gap-2">
      <TagInput values={values} onChange={onChange} suggest={suggest} describe={describe} known={known} placeholder="Add an ingredient…"
        extra={!shown && <button type="button" onClick={() => setOpen(true)} className="text-xs text-stone-500 dark:text-zinc-400 hover:text-stone-800 dark:hover:text-zinc-100 whitespace-nowrap">+ Note</button>} />
      {shown && <Text value={note} onChange={onNote} placeholder="Note" autoFocus={open && !note} />}
    </div>
  );
}

// ── Number ───────────────────────────────────────────────────────────────────

/**
 * Holds what is typed. A number goes to the form as a number; anything else goes as
 * the text, so the check can say "'7o' is not a number" instead of dropping it.
 */
export function NumberBox({ value, onChange, placeholder, suffix, className = '' }: { value: number | null | string; onChange: (v: any) => void; placeholder?: string; suffix?: string; className?: string }) {
  const shown = value == null ? '' : String(value);
  // `sent` = what this box last handed out; a different value came from outside
  // (reload, Remove) and replaces the text.
  const [st, setSt] = useState({ text: shown, sent: shown });
  if (shown !== st.sent) setSt({ text: shown, sent: shown });
  const text = st.text;
  const bad = text.trim() !== '' && !Number.isFinite(Number(text.replace(/,/g, '').trim()));
  // A narrow box (className with a width, 14 Nov) keeps its suffix tight.
  const narrow = /\bw-\d/.test(className);
  return (
    <div className={`relative ${className}`}>
      <input
        value={text}
        inputMode="decimal"
        placeholder={placeholder}
        onChange={e => {
          const t = e.target.value;
          const clean = t.replace(/,/g, '').trim();
          const out = clean === '' ? null : Number.isFinite(Number(clean)) ? Number(clean) : t;
          setSt({ text: t, sent: out == null ? '' : String(out) });
          onChange(out);
        }}
        className={`${inputCls} text-right font-mono ${suffix ? (narrow ? 'pl-1 pr-4' : 'pr-9') : narrow ? 'px-1' : ''} ${bad ? 'border-red-400 dark:border-red-500' : ''}`}
      />
      {suffix && <span className={`absolute ${narrow ? 'right-1' : 'right-2'} top-1/2 -translate-y-1/2 text-xs text-stone-400 dark:text-zinc-500 pointer-events-none`}>{suffix}</span>}
    </div>
  );
}

// ── Chips ────────────────────────────────────────────────────────────────────

const chipCls = 'inline-flex items-center gap-1 max-w-full rounded-full border px-2 py-0.5 text-xs';

/** Several values from a list, each on or off. Old values outside the list stay, marked. */
export function ToggleChips({ values, options, onChange }: { values: string[]; options: string[]; onChange: (v: string[]) => void }) {
  const extra = values.filter(v => !options.includes(v));
  return (
    <div className="flex flex-wrap gap-1.5">
      {[...options, ...extra].map(o => {
        const on = values.includes(o);
        const outside = extra.includes(o);
        return (
          <button type="button" key={o} aria-pressed={on}
            onClick={() => onChange(on ? values.filter(v => v !== o) : [...values, o])}
            className={`${chipCls} ${on
              ? outside ? 'border-red-400 bg-red-50 text-red-800 dark:border-red-500 dark:bg-red-950 dark:text-red-200' : 'border-stone-700 bg-stone-800 text-white dark:border-zinc-300 dark:bg-zinc-200 dark:text-zinc-900'
              : 'border-stone-300 text-stone-600 dark:border-zinc-600 dark:text-zinc-300 hover:bg-stone-50 dark:hover:bg-zinc-800'}`}>
            {o}{outside && ' (not in the list)'}
          </button>
        );
      })}
    </div>
  );
}

/** One choice: pills when the list is short enough to show at once (one tap; Hyoje, 12 Nov),
 *  a drop-down otherwise. Short = at most `maxPills` values, none longer than `maxLen`. */
export function Choice({ value, options, onChange, empty, maxPills = 6, maxLen = 6, cols = 3 }: {
  value: string; options: string[]; onChange: (v: string) => void; empty?: string; maxPills?: number; maxLen?: number;
  /** Pills per row at most. */ cols?: number;
}) {
  const pills = options.length > 0 && options.length <= maxPills && options.every(o => [...o].length <= maxLen);
  if (!pills) return <Select value={value} onChange={onChange} options={options} empty={empty} />;
  return <OnePills value={value} options={options} onChange={onChange} cols={Math.min(options.length, cols)} />;
}

/** One choice as small pills in a grid of `cols` columns (Hyoje, 12 Nov: Food's type and
 *  levels — one tap instead of a drop-down). A tap on the chosen one clears it; a value not
 *  in the list shows red, as in ToggleChips. */
export function OnePills({ value, options, onChange, cols = 1, fit, fill }: { value: string; options: string[]; onChange: (v: string) => void; cols?: number;
  /** Pills as wide as their words, wrapping (Food's Type, 8 Dec), instead of the grid. Default off. */
  fit?: boolean;
  /** Pills fill the height they're given (the levels beside Type, 8 Dec). Default off. */
  fill?: boolean }) {
  const all = value && !options.includes(value) ? [...options, value] : options;
  return (
    <div className={fit ? 'flex flex-wrap gap-1 [&>button]:px-1.5' : fill ? 'grid gap-1 h-full [&>button]:py-0' : 'grid gap-1'} style={fit ? undefined : { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {all.map(o => {
        const on = o === value;
        const outside = on && !options.includes(o);
        return (
          <button type="button" key={o} aria-pressed={on} onClick={() => onChange(on ? '' : o)}
            className={`rounded-full border px-1 py-1 text-xs leading-tight truncate ${on
              ? outside ? 'border-red-400 bg-red-50 text-red-800 dark:border-red-500 dark:bg-red-950 dark:text-red-200' : 'border-stone-700 bg-stone-800 text-white dark:border-zinc-300 dark:bg-zinc-200 dark:text-zinc-900'
              : 'border-stone-300 text-stone-600 dark:border-zinc-600 dark:text-zinc-300 hover:bg-stone-50 dark:hover:bg-zinc-800'}`}>
            {o}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Free values as chips: tap one to change it, × to remove it, and a box to add more
 * (with suggestions). `known` marks a chip red when it is not in that list.
 */
export function TagInput({ values, onChange, suggest, describe, known, placeholder = 'Add…', extra }: {
  values: string[];
  /** Shown after the box, on the same line (food and drink: "+ Note", 14 Nov). */
  extra?: ReactNode;
  onChange: (v: string[]) => void;
  suggest?: string[];
  describe?: (v: string) => string | undefined;
  known?: Set<string>;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState<number | null>(null);
  const [edit, setEdit] = useState('');
  const add = (v: string) => {
    const x = v.trim();
    if (x) onChange([...values, x]);
    setDraft('');
  };
  // Leaving the box keeps what was typed (8 Dec): a keyboard's Next moves to the next box
  // without an Enter, which lost a new name. A tap on a suggestion doesn't leave the box.
  const addTyped = (text: string) => { if (text.trim()) add(text); };
  const commit = () => {
    if (editing == null) return;
    const x = edit.trim();
    onChange(x ? values.map((v, i) => (i === editing ? x : v)) : values.filter((_, i) => i !== editing));
    setEditing(null);
  };
  const rest = useMemo(() => suggest?.filter(s => !values.includes(s)), [suggest, values]);
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {values.map((v, i) => editing === i ? (
        <input key={i} value={edit} autoFocus onChange={e => setEdit(e.target.value)}
          onBlur={commit} enterKeyHint="done"
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); commit(); } if (e.key === 'Escape') setEditing(null); }}
          className={`${inputCls} w-32 py-0.5 text-xs`} />
      ) : (
        <span key={i} className={`${chipCls} ${known && !known.has(v)
          ? 'border-red-400 bg-red-50 text-red-800 dark:border-red-500 dark:bg-red-950 dark:text-red-200'
          : 'border-stone-300 bg-stone-50 text-stone-800 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100'}`}>
          <button type="button" onClick={() => { setEditing(i); setEdit(v); }} className="truncate" title="Change">{v}</button>
          <button type="button" onClick={() => onChange(values.filter((_, k) => k !== i))} aria-label={`Remove ${v}`} className="text-stone-400 hover:text-stone-800 dark:text-zinc-500 dark:hover:text-zinc-100">×</button>
        </span>
      ))}
      <Text value={draft} onChange={setDraft} suggest={rest} describe={describe} onPick={add} onEnter={() => add(draft)} onBlur={addTyped}
        placeholder={placeholder} className="w-36 flex-none" keepOpen small />
      {extra}
    </div>
  );
}

// ── Item lists ───────────────────────────────────────────────────────────────

/** A list of cards (purchases, foods, exercise …): × removes one, + adds one. */
/**
 * Keys that stay with their rows (10 Dec: new rows go in at the TOP, so a row's own state —
 * an open note box, a word being typed — must not move to its neighbour). A row is the same
 * row while it is the same object; an edit replaces only its own row's object, so with the
 * length unchanged a changed row keeps the key at its place. Pure, tested.
 */
export function alignKeys<T>(prev: T[], prevKeys: number[], items: T[], next: () => number): number[] {
  const used = new Set<number>();
  const found = items.map(it => {
    for (let j = 0; j < prev.length; j++) if (!used.has(j) && prev[j] === it) { used.add(j); return prevKeys[j]; }
    return null;
  });
  return found.map((k, i) => {
    if (k !== null) return k;
    // Same length: an edit of this row (its old object is the one left unmatched here).
    if (items.length === prev.length && i < prev.length && !used.has(i)) { used.add(i); return prevKeys[i]; }
    return next();
  });
}

function useStableKeys<T>(items: T[]): number[] {
  const ref = useRef<{ items: T[]; keys: number[]; n: number }>({ items: [], keys: [], n: 0 });
  const r = ref.current;
  if (r.items !== items) {
    r.keys = alignKeys(r.items, r.keys, items, () => ++r.n);
    r.items = items;
  }
  return r.keys;
}

export function ItemList<T>({ items, onChange, blank, render, addLabel = '+ Add', noAdd }: {
  items: T[];
  onChange: (v: T[]) => void;
  blank: () => T;
  render: (item: T, set: (patch: Partial<T>) => void, i: number) => ReactNode;
  addLabel?: string;
  /** The caller shows the add link in its heading line (AddLink, 8 Dec). Default off. */
  noAdd?: boolean;
}) {
  const keys = useStableKeys(items);
  if (noAdd && !items.length) return null;
  return (
    <div className="flex flex-col gap-2">
      {items.map((it, i) => (
        <div key={keys[i]} className="relative rounded border border-stone-200 dark:border-zinc-700 bg-stone-50/60 dark:bg-zinc-800/50 p-2 pr-8">
          {render(it, patch => onChange(items.map((x, k) => (k === i ? { ...x, ...patch } : x))), i)}
          <button type="button" onClick={() => onChange(items.filter((_, k) => k !== i))} aria-label="Remove"
            className="absolute top-1.5 right-2 text-stone-400 hover:text-stone-800 dark:text-zinc-500 dark:hover:text-zinc-100 text-lg leading-none">×</button>
        </div>
      ))}
      {!noAdd && <div><button type="button" onClick={() => onChange([...items, blank()])} className={addBtn}>{addLabel}</button></div>}
    </div>
  );
}
