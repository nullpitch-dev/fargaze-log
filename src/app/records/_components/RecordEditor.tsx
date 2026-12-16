'use client';

// /records/<id> — edit one record (#70 step 3, Design §15.6). Agreed with Hyoje, 5 Nov:
//   - English labels (the app is meant to be global; the data stays as written)
//   - checked as you type: each change is sent to the preview half a second after the
//     last key; problems block Save, warnings don't
//   - after Save or Delete, a result screen with Undo (until the freeze, 14 Nov 2026, it
//     also listed the lines to repeat in the sheet, with Mark repeated)
//   - items don't move; people are cards with name chips (free text, suggestions)
//   - one column with a sticky Save bar on narrow screens; the check beside the form
//     from 1024 px
// Later the same day: Relationship is not typed — it follows People like the sheet's
// formula in G; the time boxes use the device's time picker; each line of the Check
// card has an × that puts that part back as it was (a removed section comes back the
// same way); the result screen points to Record changes for later.
// The weekday is never typed: the system works it out from the date.
//
// #71 (8 Nov): the same form makes new records and adjusts plans (mode 'new' / 'plan',
// Design §15.7). Those modes check through /api/entry/check, open the activity's field
// groups (groups.ts rulesFor), offer a Place picker with a Detail box ("회사 - 회의실 1"),
// save without a change-list entry and go back to the entry home with a toast.

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { closeModalThen } from '@/app/_components/useBackToClose';
import { useRouter } from 'next/navigation';
import type { RecordForm, FormFood, FormAlcohol, FormItem, FormExercise } from '@/lib/records/form';
import { mealTotalText } from '@/lib/records/meal';
import { added as addedShare, even as evenShares, removed as removedShare, togglePin, typed as typedShare } from '@/lib/records/portions';
import { currencyDecimals, currencySymbol, formatMoney } from '@/lib/format/money';
import type { FormOptions } from '@/lib/records/formOptions';
import { AddLink, Choice, Field, IngredientsNote, ItemList, NoteBox, NumberBox, PickText, Row, Section, Select, TagInput, Text, ToggleChips, OnePills, addBtn, inputCls, shownCls } from './fields';
import { PeopleEditor, withNewGroup } from './PeopleEditor';
import { RepeatField, ScopeDialog, describe, sameSchedule, scheduleOf, type Schedule } from './RepeatPicker';
import { OverlapBlock, checkOverlaps, ownChoice, questionsKey, type OverlapChoice, type OverlapInfo } from './OverlapBlock';
import { ChangeTable, type Line, type Plain } from './ChangeTable';
import { relationshipOf } from '@/lib/records/relationship';
import { rulesFor, type EntryGroup } from '@/lib/entry/groups';
import { addMinutes, localNow, zoneCodeFor, zoneFits, type ZoneRow } from '@/lib/entry/time';
import { RESETTABLE, resetSection, type ResettableSection } from '@/lib/entry/forms';
import { CALENDARS, DEFAULT_CALENDAR, calendarLabel } from '@/lib/gcal/calendars';
import { useKeptDraftUrl, useShown } from '@/lib/kept/hooks';
import { keptStore } from '@/lib/kept/store';
import { cleanNotify, notifyLabel, notifyOf, wants, type NotifyKey } from '@/lib/notify/alerts';
import { mergeEdit } from '@/lib/records/mergeEdit';
import { dropOutbox, editKey, fetchWithin, readWithin, getOutbox, isNoSignal, outboxOn, putOutbox, seemsOffline } from '@/lib/offline/outbox';

import { DEFAULT_NAMES, type Names } from '@/lib/names/names';
import { forgetDetails } from '@/app/_components/detailsCache';
// ── Types ────────────────────────────────────────────────────────────────────

interface Loaded { id: string; form: RecordForm; updatedAt: string; category: string | null; tab: string | null; findRow: string; noSheet?: boolean; needsDetails?: boolean }
interface Check { problems: string[]; warnings: string[]; tab: string; findRow: string; moveTo: string | null; lines: Line[]; changes: Plain[]; kind?: 'record' | 'plan' }
export type EditorMode = 'edit' | 'new' | 'plan';
interface EntryOptions { groups: EntryGroup[]; activities: { name: string; category: string; groups?: { required?: string[]; shown?: string[] } }[]; labels: string[]; zones: ZoneRow[]; /** 3 Dec; absent in rules kept on the phone before then */ names?: Names }

/** Presets are deferred (Hyoje, 10 Nov): Copy recent covers the need for now. */
const PRESETS_ON = false;
/** Minutes between two form points, or null. */
function minutesBetween(a: RecordForm['start'], b: RecordForm['start']): number | null {
  if (!a.date || !a.hour || !b.date || !b.hour) return null;
  const t = (p: RecordForm['start']) => { const [y, m, d] = p.date.split('-').map(Number); const [h, mi] = p.hour.split(':').map(Number); return Date.UTC(y, m - 1, d, h, mi); };
  return Math.round((t(b) - t(a)) / 60000);
}

/** An entry group (groups.ts) → the editor's section. */
const GROUP_SECTION: Record<string, Optional | 'place' | 'notes' | null> = {
  place: 'place', notes: 'notes', cost: 'cost', purchase: 'purchase', meal: 'food', foods: 'food', drinks: 'food', alcohols: 'food',
  people: 'people', transport: 'transport', bowel: 'bowel', body: 'body', sleep: 'sleep', exercise: 'exercise',
  reading: 'reading', movie: 'movie', golf: 'golf', income: 'income', travel: 'travel',
};
/** Sleep quality pills, worst to best (names.sleepQuality, the order of insights/sleep.ts);
 *  any other value used before follows. */
const sleepOptions = (used: string[], q: Names['sleepQuality']) => {
  const order = [q.bad, q.ok, q.good];
  const seen = [...new Set(used.map(x => x.trim()).filter(Boolean))];
  return [...order, ...seen.filter(x => !order.includes(x))];
};
/** "회사 - 회의실 1" → ["회사", "회의실 1"]: the place and its detail (67.8). */
const splitPlace = (v: string): [string, string] => { const i = v.indexOf(' - '); return i < 0 ? [v, ''] : [v.slice(0, i), v.slice(i + 3)]; };
// Kept as typed — no trimming while typing (Hyoje, 22 Nov: a space could not be typed);
// buildRecord tidies on save (tidyPlace).
const joinPlace = (a: string, b: string) => (b ? `${a} - ${b}` : a);
interface Result {
  kind: 'saved' | 'deleted';
  /** Made in the entry app (#71): not in the sheet, nothing to repeat there. */
  noSheet?: boolean;
  changeId: string;
  tab: string; findRow: string; moveTo: string | null; lines: Line[]; changes: Plain[];
  sheetDone: boolean;
  /** After Undo. When the change had been repeated, the undo is its own entry, with its own tick. */
  undone: null | { sheetNeeded: boolean; changeId: string; sheetDone: boolean; tab: string; findRow: string; moveTo: string | null; lines: Line[]; changes: Plain[] };
}

type Optional = 'people' | 'transport' | 'cost' | 'purchase' | 'food' | 'exercise' | 'body' | 'sleep' | 'bowel' | 'golf' | 'reading' | 'movie' | 'travel' | 'income';
const OPTIONAL: { key: Optional; title: string }[] = [
  { key: 'people', title: 'People' },
  { key: 'transport', title: 'Journey' },   // 'Journey' on screen (Hyoje, 7 Nov); 'transport' in the data
  { key: 'cost', title: 'Cost' },
  { key: 'purchase', title: 'Purchases' },
  { key: 'food', title: 'Food & drink' },
  { key: 'exercise', title: 'Exercise' },
  { key: 'body', title: 'Body' },
  { key: 'sleep', title: 'Sleep' },
  { key: 'bowel', title: 'Bowel' },
  { key: 'golf', title: 'Golf' },
  { key: 'reading', title: 'Reading' },
  { key: 'movie', title: 'Movie' },
  { key: 'travel', title: 'Travel' },
  { key: 'income', title: 'Income' },
];

const filled = (o: Record<string, unknown>) => Object.values(o).some(v => (Array.isArray(v) ? v.length > 0 : v != null && v !== ''));

function hasData(f: RecordForm, k: Optional): boolean {
  switch (k) {
    case 'people': return f.people.length > 0;
    case 'transport': return filled(f.transport);
    case 'cost': return filled(f.cost);
    case 'purchase': return f.purchase.length > 0;
    // The Whole meal tick alone is not content (8 Dec: a new form opened Food & drink).
    case 'food': { const { wholeMeal: _w, ...rest } = f.food; return filled(rest); }
    case 'exercise': return f.exercise.length > 0;
    case 'body': return filled(f.body);
    case 'sleep': return filled(f.sleep);
    case 'bowel': return filled(f.bowel);
    case 'golf': return filled(f.golf);
    case 'reading': return filled(f.reading);
    case 'movie': return filled(f.movie);
    case 'travel': return filled(f.travel);
    case 'income': return filled(f.income);
  }
}

function cleared(f: RecordForm, k: Optional): RecordForm {
  switch (k) {
    case 'people': return { ...f, people: [] };
    case 'transport': return { ...f, transport: { from: '', to: '', purpose: '', method: '', returnType: '' } };
    case 'cost': return { ...f, cost: { amountKRW: null, amountForeign: null, currency: '', categoryDetail: '', category: '' } };
    case 'purchase': return { ...f, purchase: [] };
    case 'food': return { ...f, food: { type: '', carbs: '', fat: '', spiciness: '', drinks: [], foods: [], alcohols: [] } };
    case 'exercise': return { ...f, exercise: [] };
    case 'body': return { ...f, body: { weight: null, muscleMass: null, bodyFat: null, bodyFatPercent: null } };
    case 'sleep': return { ...f, sleep: { quality: '' } };
    case 'bowel': return { ...f, bowel: { amount: '', quality: [], characteristics: [] } };
    case 'golf': return { ...f, golf: { score: null, approach: null, putts: null } };
    case 'reading': return { ...f, reading: { title: '' } };
    case 'movie': return { ...f, movie: { title: '' } };
    case 'travel': return { ...f, travel: { city: '', theme: '' } };
    case 'income': return { ...f, income: { gross: null, net: null } };
  }
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
function weekdayText(date: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) return '';
  const t = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return Number.isNaN(t.getTime()) ? '' : WEEKDAYS[t.getUTCDay()];
}

/** '9:05' → '09:05' for the time picker; '' when the stored text isn't a time. */
function pickerTime(hour: string): string | null {
  if (!hour) return '';
  const m = /^(\d{1,2}):(\d{2})$/.exec(hour.trim());
  return m && +m[1] < 24 && +m[2] < 60 ? `${m[1].padStart(2, '0')}:${m[2]}` : null;
}

/** Put one part of the form back as it was ('activity.title', 'start', 'food.foods' …). */
function putBack(form: RecordForm, orig: RecordForm, part: string): RecordForm {
  const next: any = structuredClone(form);
  const parts = part === 'cost.category' || part === 'cost.categoryDetail' ? ['cost.category', 'cost.categoryDetail']
    : part === 'cost.amounts' ? ['cost.amountKRW', 'cost.amountForeign', 'cost.currency'] : [part];
  for (const p of parts) {
    const keys = p.split('.');
    let from: any = orig, to: any = next;
    for (const k of keys.slice(0, -1)) { from = from?.[k]; to = to?.[k]; }
    const last = keys[keys.length - 1];
    if (to && from && last in from) to[last] = structuredClone(from[last]);
  }
  return next;
}

// Whole meal portions (Hyoje, 7 Nov): each food carries a `portion` (%) on the page only —
// never saved, and left out of the change check. Amount = whole × portion ÷ all portions.
type Portioned = FormFood & { portion?: number | string | null; pinned?: boolean };
const round1 = (x: number) => Math.round(x * 10) / 10;
/** 'YYYY-MM-DD' ± days, and the days from one to the other (14 Nov: End follows Start). */
const addDays = (date: string, n: number) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400_000);
/** A date that looks finished (1900–2199): not 0002 on the way to 2027 (29 Nov). */
const realDate = (d: string) => /^(19|20|21)\d\d-\d\d-\d\d$/.test(d);
const minutesOf = (hour: string) => { const m = /^(\d{1,2}):(\d{2})/.exec(hour); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
const round3 = (x: number) => Math.round(x * 1000) / 1000;
/** JSON without the page-only portions. */
export const formJson = (v: unknown) => JSON.stringify(v, (k, x) => (k === 'portion' || k === 'pinned' ? undefined : x));

/** Ticking Whole meal: portions from the foods' own amounts (equal when those can't tell),
 *  the whole = their sum. `safe` = nothing typed would be lost (one unit, amounts that add up). */
function wholeFrom(foods: FormFood[], servingUnit: string): { foods: Portioned[]; whole: { amount: number | null; unit: string }; safe: boolean } {
  const shares = portionsFromAmounts(foods);
  const out: Portioned[] = foods.map((x, i) => ({ ...x, portion: shares[i] ?? 100 / foods.length }));
  const units = [...new Set(out.map(x => x.unit.trim()).filter(Boolean))];
  const nums = out.map(x => Number(String(x.amount).replace(/,/g, '')));
  const sum = out.length && nums.every(n => Number.isFinite(n) && String(out[0].amount).trim() !== '') ? nums.reduce((a, b) => a + b, 0) : null;
  // Unit: the foods' own one; none yet → servings (인분; Hyoje, 12 Nov; can be changed); mixed → empty.
  return { foods: out, whole: { amount: sum != null ? round3(sum) : null, unit: units.length === 1 ? units[0] : units.length ? '' : servingUnit }, safe: !out.length || (sum != null && units.length <= 1) };
}

function shareWhole(foods: Portioned[], w: { amount: any; unit: string }): Portioned[] {
  const n = foods.length;
  // Only a food without a portion yet gets an equal share; an emptied box stays empty while
  // it is typed into (Hyoje, 11 Nov: the last digit couldn't be deleted).
  const withP = foods.map(x => (x.portion === undefined ? { ...x, portion: n ? 100 / n : null } : x));
  const sum = withP.reduce((a, x) => a + (typeof x.portion === 'number' ? x.portion : 0), 0);
  return withP.map(x => ({
    ...x,
    amount: typeof w.amount === 'number' && sum > 0 && typeof x.portion === 'number' ? String(round3(w.amount * x.portion / sum)) : '',
    unit: w.unit,
  }));
}

/** Each food's share of the meal from its own amount (the tick off): 0–100, or null. */
function portionsFromAmounts(foods: FormFood[]): (number | null)[] {
  const nums = foods.map(x => (String(x.amount).trim() === '' ? NaN : Number(String(x.amount).replace(/,/g, ''))));
  const sum = nums.reduce((a, b) => a + b, 0);
  return nums.map(v => (foods.length > 1 && Number.isFinite(sum) && sum > 0 ? (v / sum) * 100 : null));
}

const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const blankItem = (): FormItem => ({ item: '', amount: '', unit: '' });
const blankFood = (): FormFood => ({ item: '', amount: '', unit: '', note: '', ingredients: [] });
const blankAlcohol = (): FormAlcohol => ({ item: '', amount: '', unit: '', note: '' });
const blankExercise = (): FormExercise => ({ item: '', amount: null, unit: '', loadKg: null, setStyle: '' });

const btn = 'px-3 py-1.5 rounded text-sm border disabled:opacity-40 disabled:cursor-not-allowed';
const primary = `${btn} border-stone-800 bg-stone-800 text-white hover:bg-stone-700 dark:border-zinc-200 dark:bg-zinc-200 dark:text-zinc-900 dark:hover:bg-white`;
const secondary = `${btn} border-stone-300 text-stone-700 hover:bg-stone-50 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-800`;
const danger = `${btn} border-red-300 text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-950`;

// ── Page ─────────────────────────────────────────────────────────────────────

/** A heading inside a section — Foods, Drinks, Alcohol … (Hyoje, 12 Nov: stand out more). */
const subhead = 'text-xs font-semibold text-stone-700 dark:text-zinc-200';

// Kept on the phone between visits (25 Nov, speed): the pickers' lists and the field rules.
const KEPT_OPTIONS = 'fg-kept-form-options';
const KEPT_RULES = 'fg-kept-entry-rules';
function readKept<T>(key: string): T | null {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) as T : null; } catch { return null; }
}
function keep(key: string, v: unknown) {
  try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* full or private: next time waits */ }
}

export function RecordEditor({ id, mode = 'edit', initial, presetId, copied, stampId, refusal }: { id: string; mode?: EditorMode; initial?: RecordForm; presetId?: string; copied?: boolean; stampId?: string;
  /** Opened from the outbox after the server refused it (offline, #71 step 3): why. */
  refusal?: { error?: string; problems?: string[] } }) {
  const router = useRouter();
  // A save here may change any record's Split: the detail pane asks afresh (6 Dec).
  useEffect(() => { forgetDetails(); }, []);
  const entryMode = mode !== 'edit';
  // No signal while checking a new entry (#71 step 3): it may be saved on the phone after the
  // phone's own checks; the server checks it again when it is sent.
  const [checkOffline, setCheckOffline] = useState(false);
  const [entryOpts, setEntryOpts] = useState<EntryOptions | null>(null);
  // (3 Dec) The user's names come with the rules; rules kept on the phone before then have none.
  const names = entryOpts?.names ?? DEFAULT_NAMES;
  // A clock for the Now button's colour on a copy (27 Nov) and on a plan (29 Nov). Every 5 s
  // (was 20 s), so it turns red within seconds of the start minute passing.
  const colourNow = (mode === 'new' && !!copied) || mode === 'plan';
  const [clock, setClock] = useState(() => Date.now());
  const onScreen = useShown();   // a kept draft (§15.26) hidden behind a menu page doesn't tick
  useEffect(() => {
    if (!colourNow || !onScreen) return;
    setClock(Date.now());
    const t = setInterval(() => setClock(Date.now()), 5_000);
    return () => clearInterval(t);
  }, [colourNow, onScreen]);
  const [laterOpen, setLaterOpen] = useState(false);
  // Planned end (Hyoje, 10 Nov): shown read-only ("Planned until 12:00 ✎ ×") until ✎.
  const [plannedOpen, setPlannedOpen] = useState(false);
  // What it was when ✎ opened it: ↶ puts it back and closes (Hyoje, 10 Nov).
  const [plannedSnap, setPlannedSnap] = useState<RecordForm['plannedEnd'] | null>(null);
  // The last start date that looked real (29 Nov): see setPoint.
  const goodStart = useRef<string | null>(null);
  // End / Planned end dates the app filled in from a typed time (2 Dec): worked out again
  // while the time changes. A date chosen by hand, or a loaded record's, is never touched.
  const autoDate = useRef<{ end: boolean; plannedEnd: boolean }>({ end: false, plannedEnd: false });
  const [bowelMore, setBowelMore] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const ingredientCache = useRef(new Map<string, string[]>());
  const allIngredients = useRef<Record<string, Record<string, string[]>> | null>(null);
  const repriced = useRef(false);
  const [presetBox, setPresetBox] = useState<null | { name: string; kind: 'open' | 'moment' | 'length'; minutes: string; error: string; saved: boolean }>(null);
  const [rec, setRec] = useState<Loaded | null>(null);
  const [opts, setOpts] = useState<FormOptions | null>(null);
  const [form, setForm] = useState<RecordForm | null>(null);
  const [added, setAdded] = useState<Set<Optional>>(new Set());
  // Removed by hand (13 Nov): a section the activity shows by default (its 'shown' groups) stays
  // hidden after Remove until it is added again.
  const [removed, setRemoved] = useState<Set<Optional>>(new Set());
  const [loadError, setLoadError] = useState('');
  const [reload, setReload] = useState(0);
  const [check, setCheck] = useState<{ for: string; data: Check } | null>(null);
  const [checkError, setCheckError] = useState('');
  const [saving, setSaving] = useState(false);
  // Repeats (24 Nov, as Google Calendar): the schedule chosen on the form; on a repeating
  // plan, its rule as loaded, and the "This event / This and following / All events" question.
  const [repeat, setRepeat] = useState<Schedule | null>(null);
  const [rule, setRule] = useState<any | null>(null);
  // Edit (25 Nov): the repeat a record came from (shown, not changed here), and what making a
  // record repeat did (shown with Saved).
  const [fromRule, setFromRule] = useState<any | null>(null);
  const [repeatNote, setRepeatNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const [scopeAsk, setScopeAsk] = useState<null | 'save' | 'delete'>(null);
  const [saveError, setSaveError] = useState<{ text: string; problems?: string[]; conflict?: boolean } | null>(null);
  // Overlaps (5 Dec, §15.17): the questions for this span, and the answers for records in (b).
  const [overlapInfo, setOverlapInfo] = useState<OverlapInfo | null>(null);
  // Cross activity of a new record (§15.25, Hyoje 16 Dec): a running 여행(기간) / 출장(기간), else
  // the record before's — taken from the overlap check's answer until the field is changed by hand.
  const [crossTouched, setCrossTouched] = useState(false);
  const crossSuggested = overlapInfo?.cross ?? null;
  useEffect(() => {
    const v = crossSuggested?.value;
    if (mode !== 'new' || crossTouched || !v) return;
    setForm(prev => (prev && prev.activity.crossActivity !== v ? { ...prev, activity: { ...prev.activity, crossActivity: v } } : prev));
  }, [mode, crossTouched, crossSuggested?.value]);
  const [overlapOthers, setOverlapOthers] = useState<Record<string, OverlapChoice>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [resultError, setResultError] = useState('');
  /** The whole-meal amount, when that box is ticked. */
  const [whole, setWhole] = useState<{ amount: any; unit: string } | null>(null);
  // The saved tick (food.wholeMeal) always follows the one on screen (8 Dec). Above the early
  // returns: a hook below them breaks the page (rules of hooks).
  useEffect(() => {
    setForm(prev => (prev && (whole != null) !== (prev.food.wholeMeal === true) ? { ...prev, food: { ...prev.food, wholeMeal: whole != null } } : prev));
  }, [whole, form?.food.wholeMeal]);
  /** The entry app's cost starts in the home currency (names.homeCurrency) until KRW is picked (Hyoje, 11 Nov). */
  const [krwPicked, setKrwPicked] = useState(false);
  /** A rate typed for this record (undefined = the starting rate). */
  const [rateOverride, setRateOverride] = useState<number | string | null | undefined>(undefined);

  // Load the record and the pickers' values.
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        // Speed (25 Nov): the pickers' lists and the field rules change rarely, so the copy kept
        // on this phone from last time is used at once and the fresh one swapped in when it
        // comes. Only a first visit (nothing kept) waits for them.
        const keptO = opts ? null : readKept<FormOptions>(KEPT_OPTIONS);
        const keptE = entryOpts ? null : readKept<any>(KEPT_RULES);
        if (keptO) setOpts(keptO);
        if (keptE) setEntryOpts(keptE);
        const fresh = async <T,>(url: string, key: string, set: (v: T) => void) => {
          const x = await fetch(url);
          const b = await x.json().catch(() => ({}));
          if (!x.ok) throw new Error(b.error ?? `HTTP ${x.status}`);
          keep(key, b);
          if (live) set(b);
          return b as T;
        };
        const oJob = opts ? null : fresh<FormOptions>('/api/records/options', KEPT_OPTIONS, setOpts);
        const eJob = entryOpts ? null : fresh<any>('/api/entry/rules', KEPT_RULES, setEntryOpts);
        oJob?.catch(() => {}); eJob?.catch(() => {});
        // The record's repeat (edit), alongside the rest.
        const fromJob = mode === 'edit'
          // (11 Dec fix) At most ~4 s: with a weak signal and no saved copy this used to wait for
          // the network for good, and the form never opened (Hyoje's In progress round).
          ? readWithin(`/api/entry/repeats?record=${encodeURIComponent(id)}`, 4500).then(x => x.json()).then(x => x?.rule ?? null).catch(() => null)
          : Promise.resolve(null);
        // (11 Dec) An edit saved on the phone and not sent yet: it opens as it was left, and
        // opens even when the phone has no copy of the record.
        const pend = mode === 'new' ? null : getOutbox(editKey(id));
        const [r] = await Promise.all([
          mode === 'new' ? Promise.resolve(null) : readWithin(mode === 'plan' ? `/api/entry/plans/${id}` : `/api/records/${id}`, 8000)
            .catch(e => { if (pend) return null; throw e; }),
          keptO ? null : oJob,
          keptE ? null : eJob,
        ]);
        let rb: any = mode === 'new' ? { id, form: initial, updatedAt: '', category: null, tab: null, findRow: '' }
          : r ? await r.json().catch(() => ({})) : { id, form: pend!.body.base, updatedAt: '', state: 'open', category: null, tab: null, findRow: '' };
        if (r && !r.ok && !(pend && r.status >= 500)) throw new Error(rb.error ?? `HTTP ${r.status}`);
        if (r && !r.ok) rb = { id, form: pend!.body.base, updatedAt: '', state: 'open', category: null, tab: null, findRow: '' };
        if (mode === 'plan') {
          if (rb.state !== 'open') throw new Error(rb.state === 'done' ? 'This plan is a record now: open it from Now or the Calendar.' : 'This plan was deleted.');
          rb = { ...rb, category: null, tab: null, findRow: '' };
        }
        if (!live) return;
        // Whole meal starts ticked in the entry app (Hyoje, 11 Nov) when nothing typed would be
        // lost; an existing record opens ticked when it was saved that way (8 Dec,
        // food.wholeMeal) and nothing would be lost. The record's own form stays the
        // baseline (portions are page-only).
        // The waiting edit on top of the record as the phone has it now (End sent since, …):
        // the same merge the server does, so saving again never undoes a change made since.
        const src = pend ? mergeEdit(rb.form, pend.body.base, pend.body.form) : rb.form;
        let form0 = src, whole0: { amount: any; unit: string } | null = null;
        if (src?.food && (mode !== 'edit' || src.food.wholeMeal)) {
          const rulesNow: EntryOptions | null = keptE ?? (eJob ? await eJob.catch(() => null) : null);
          const w = wholeFrom(src.food.foods ?? [], (rulesNow?.names ?? DEFAULT_NAMES).servingUnit);
          if (w.safe) { whole0 = w.whole; form0 = { ...src, food: { ...src.food, foods: shareWhole(w.foods, w.whole) } }; }
        }
        // A repeating plan: its repeat, shown on the form (24 Nov).
        let rule0: any = null;
        if (mode === 'plan' && rb.repeatId) {
          // At most ~4.5 s (11 Dec): with a weak signal and no saved copy it waited for good.
          const rr = await readWithin(`/api/entry/repeats/${rb.repeatId}`, 4500).then(x => x.json()).catch(() => null);
          rule0 = rr?.rule ?? null;
        }
        const from0: any = await fromJob;
        if (!live) return;
        setRule(rule0); setRepeat(scheduleOf(rule0)); setFromRule(from0);
        setOpenKey(form0 ? formJson({ ...form0, food: { ...form0.food, wholeMeal: whole0 != null } }) : '');
        setRec(rb); setForm(form0); setAdded(new Set()); setRemoved(new Set()); setRateOverride(undefined); setWhole(whole0); setCheck(null); setSaveError(null); setLoadError(''); setKrwPicked(false);
      } catch (e: any) {
        if (live) setLoadError(isNoSignal(e) ? 'No signal, and this one isn\'t saved on the phone yet. Open Now once with a signal first.' : String(e.message ?? e));
      }
    })();
    return () => { live = false; };
    // opts: loaded once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, reload]);

  const formKey = useMemo(() => (form ? formJson(form) : ''), [form]);
  const origKey = useMemo(() => (rec ? JSON.stringify(rec.form) : ''), [rec]);
  // (11 Dec fix) What the form sets by itself on opening isn't a change: a plan opens like a new
  // entry, with Whole meal ticked when nothing would be lost (11 Nov), and the saved tick
  // follows it — every plan (수면, 저녁 준비 …) asked "Leave without saving?" unchanged.
  const [openKey, setOpenKey] = useState('');
  const changed = !!form && !result && formKey !== origKey && formKey !== openKey;
  // A new entry or a plan is checked (and can be saved) as it is: confirming a plan unchanged is fine.
  const dirty = entryMode ? !!form && !result : changed;

  // Check as you type: half a second after the last change.
  const seq = useRef(0);
  useEffect(() => {
    if (!dirty || !form) return;
    const n = ++seq.current;
    const t = setTimeout(async () => {
      try {
        const r = await fetchWithin(entryMode ? '/api/entry/check' : `/api/records/${id}/preview`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: formJson(mode === 'plan' ? { form, planId: id } : { form }),
        }, 8000);
        const b = await r.json().catch(() => ({}));
        if (n !== seq.current) return;
        if (!r.ok) { setCheckError(b.error ?? `HTTP ${r.status}`); return; }
        setCheckError(''); setCheckOffline(false);
        setCheck({ for: formJson(form), data: entryMode ? { problems: b.problems ?? [], warnings: b.warnings ?? [], tab: '', findRow: '', moveTo: null, lines: [], changes: [], kind: b.kind } : b });
      } catch (e: any) {
        if (n !== seq.current) return;
        if (outboxOn() && isNoSignal(e)) { setCheckOffline(true); setCheckError(''); return; }   // any form (11 Dec)
        setCheckError(String(e.message ?? e));
      }
    }, 500);
    return () => clearTimeout(t);
  }, [dirty, form, id, entryMode, mode]);

  const current = check && check.for === formKey ? check.data : null;

  // A start still to come makes a plan (in the entry app): a plan has no End, only a
  // planned end. Worked out here from the phone's clock, so the form changes at once.
  // In the edit form: a record still going whose start moves ahead goes back to Coming up
  // (Hyoje, 17 Nov), so it shows as a plan too.
  const wasGoing = mode === 'edit' && !!rec?.form?.start?.hour && !rec?.form?.end?.hour;
  // (v4.50, Hyoje 6 Dec) All day = all day or sometime that day (Done / Done now decide): a new one for today is a plan, a plan
  // stays one whatever its date, and an all-day record moved to a later day goes back.
  const allDayForm = !!form && !form.start.hour && !form.end.hour;
  const planning = (() => {
    if (!form?.start.date) return false;
    if (mode === 'plan' && allDayForm) return true;
    if (!entryMode && !wasGoing && !(mode === 'edit' && allDayForm)) return false;
    const l = localNow(Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/London');
    const k = (d: string, h: string) => `${d} ${(h || '').padStart(5, '0')}`;
    if (form.start.hour) return k(form.start.date, form.start.hour) > k(l.date, l.hour);
    return mode === 'new' ? form.start.date >= l.date : form.start.date > l.date;
  })();
  // An End typed before the start moved ahead becomes the planned end (one before the new
  // start is simply dropped: an all-day record's End was its own old day).
  useEffect(() => {
    if (!planning || !form || (!form.end.date && !form.end.hour)) return;
    const stale = !form.end.hour && !!form.end.date && form.end.date < form.start.date;
    setForm({ ...form, plannedEnd: form.plannedEnd.date || form.plannedEnd.hour || stale ? form.plannedEnd : form.end, end: { date: '', hour: '', timezone: '' } });
  }, [planning, form]);
  const checking = dirty && !current && !checkError && !checkOffline;
  // Offline (#71 step 3): the phone's own checks — an activity from the list and a start date.
  // Everything else is checked by the server when the entry is sent.
  const offlineProblems = useMemo(() => {
    if (!checkOffline || !form) return [];
    const out: string[] = [];
    const a = form.activity.name.trim();
    if (!a) out.push('Activity is needed');
    else if (entryOpts && !entryOpts.activities.some(x => x.name === a)) out.push(`${a} isn’t in Activities`);
    if (!form.start.date) out.push('Start date is needed');
    return out;
  }, [checkOffline, form, entryOpts]);
  const offlineReady = checkOffline && !current && offlineProblems.length === 0;
  // Edit (25 Nov): a record made to repeat can be saved with nothing else changed.
  const repeatOnly = mode === 'edit' && !!repeat && !fromRule && !changed && !!form && !result;
  // (5 Dec, §15.17) Only an answer for another record in Overlaps changed: saved on its own.
  const othersOnly = mode === 'edit' && !changed && !!form && !result
    && !!overlapInfo?.during.some(d => overlapOthers[d.id] && overlapOthers[d.id] !== d.stored);
  const canSave = (dirty && !saving && (current ? current.problems.length === 0 : offlineReady)) || ((repeatOnly || othersOnly) && !saving);

  // Unsaved changes: ask before leaving (closing the tab, or a link in the app) — not when
  // leaving because it was just saved: with no signal the move to Home is a full page load,
  // which asked "Leave site?" (Hyoje, 12 Nov).
  const leaving = useRef(false);
  /** After a save: Home replaces the form in history, so Back doesn't reopen it (12 Nov). */
  // A pop-up still open (the This / All events question): close it through Back first, so the
  // page's own entry is the one replaced — else the form stays behind it (25 Nov).
  const leaveTo = (href: string) => { leaving.current = true; letDraftGo(); closeModalThen(() => router.replace(href)); };
  // Back skips a record already saved or deleted here (Hyoje, 24 Nov: edit, save, go to
  // Today, Back → the edit form again). The page's history entry is marked when it is
  // done; coming back to a marked entry steps back once more.
  const markDone = () => { try { window.history.replaceState({ ...window.history.state, fgDone: id }, ''); } catch { /* none */ } };
  useEffect(() => {
    if (mode === 'edit' && window.history.state?.fgDone === id && window.history.length > 1) window.history.back();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  /** Opened from the Calendar (13 Nov): ?back=/calendar?… — saving returns there instead of Today. */
  const backTo = (): string | null => {
    if (typeof window === 'undefined') return null;
    const b = new URLSearchParams(window.location.search).get('back');
    return b && b.startsWith('/') && !b.startsWith('//') ? b : null;
  };
  // A kept draft (§15.26, Hyoje 16 Dec): with unsaved changes, the menu bar takes you away and the
  // form waits (a chip in the bar brings it back); any other link asks, as before. While it
  // waits, opening another form asks to discard it.
  const draftUrl = useKeptDraftUrl();
  const draftLabel = form?.activity.name.trim() || form?.activity.title.trim() || (mode === 'new' ? 'New record' : 'Record');
  const letDraftGo = () => { if (draftUrl) keptStore.dropDraft(draftUrl); };
  useEffect(() => {
    if (draftUrl) keptStore.draftIs(draftUrl, changed && !leaving.current, draftLabel);
  }, [draftUrl, changed, draftLabel]);
  useEffect(() => {
    if (!changed) return;
    const onUnload = (e: BeforeUnloadEvent) => { if (leaving.current) return; e.preventDefault(); e.returnValue = ''; };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a || a.target === '_blank' || a.getAttribute('href')?.startsWith('#')) return;
      if (a.dataset.keptDraft) return;                                   // the chip: back to this form
      if (!onScreen) return;   // waiting behind a menu page: another form asks in the shell (FormSlot)
      if (draftUrl && a.closest('nav')) return;                          // the menu bar: kept
      if (!window.confirm('Leave without saving? Your changes will be lost.')) { e.preventDefault(); e.stopPropagation(); }
      else letDraftGo();
    };
    window.addEventListener('beforeunload', onUnload);
    document.addEventListener('click', onClick, true);
    return () => { window.removeEventListener('beforeunload', onUnload); document.removeEventListener('click', onClick, true); };
  }, [changed, onScreen, draftUrl, draftLabel]);   // eslint-disable-line react-hooks/exhaustive-deps

  // Copy recent: a foreign amount is priced at the Exchange rates list's rate (Hyoje, 8 Nov).
  useEffect(() => {
    if (repriced.current || mode !== 'new' || !copied || !form || !opts) return;
    repriced.current = true;
    const c = form.cost;
    const r = opts.rates.find(x => x.currency === c.currency)?.rateKRW;
    if (c.currency && typeof c.amountForeign === 'number' && typeof r === 'number') {
      setForm({ ...form, cost: { ...c, amountKRW: Math.round(c.amountForeign * r) } });
    }
  }, [mode, copied, form, opts]);

  // A food or drink typed in full: its ingredients from the latest record with it, while empty (Hyoje, 10 Nov).
  const foodNames = form ? JSON.stringify([form.food.foods.map(x => [x.item, x.ingredients.length]), form.food.drinks.map(x => [x.item, x.ingredients.length])]) : '';
  useEffect(() => {
    if (!form || !opts) return;
    const known = { foods: new Set(opts.used.foodItems), drinks: new Set(opts.used.drinkItems) };
    const wanted: { kind: 'foods' | 'drinks'; i: number; item: string }[] = [];
    for (const kind of ['foods', 'drinks'] as const) {
      form.food[kind].forEach((x, i) => { const it = x.item.trim(); if (it && !x.ingredients.length && known[kind].has(it)) wanted.push({ kind, i, item: it }); });
    }
    if (!wanted.length) return;
    let live = true;
    const t = setTimeout(async () => {
      const found: { kind: 'foods' | 'drinks'; i: number; item: string; ingredients: string[] }[] = [];
      for (const w of wanted) {
        const key = `${w.kind}\u0001${w.item}`;
        let ing = ingredientCache.current.get(key);
        if (!ing) {
          try {
            const r = await fetch(`/api/entry/ingredients?${new URLSearchParams({ kind: w.kind, item: w.item })}`);
            const b = await r.json().catch(() => ({}));
            ing = Array.isArray(b.ingredients) ? b.ingredients : [];
          } catch {
            // No signal (#71 step 3): the whole list the phone keeps (saved by Home).
            if (!allIngredients.current) {
              allIngredients.current = await fetch('/api/entry/ingredients?all=1').then(r => r.json()).catch(() => ({}));
            }
            ing = allIngredients.current?.[w.kind]?.[w.item] ?? [];
          }
          ingredientCache.current.set(key, ing!);
        }
        if (ing!.length) found.push({ ...w, ingredients: ing! });
      }
      if (!live || !found.length) return;
      setForm(cur => {
        if (!cur) return cur;
        const food = { ...cur.food, foods: [...cur.food.foods], drinks: [...cur.food.drinks] };
        for (const x of found) {
          const row = food[x.kind][x.i];
          if (row && row.item.trim() === x.item && !row.ingredients.length) food[x.kind][x.i] = { ...row, ingredients: x.ingredients };
        }
        return { ...cur, food };
      });
    }, 500);
    return () => { live = false; clearTimeout(t); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [foodNames, opts]);

  const goBack = useCallback(() => {
    if (changed && !window.confirm('Leave without saving? Your changes will be lost.')) return;
    letDraftGo();
    // Opened from the Calendar: Cancel goes back there too (13 Nov).
    // Replaced, as saving does (25 Nov, Hyoje: New › Cancel › Back showed the New form — Cancel
    // added Today on top of the form instead of in its place).
    if (entryMode) { leaveTo(backTo() ?? '/entry'); return; }
    if (window.history.length > 1) router.back(); else router.push('/calendar');
  }, [changed, router, entryMode]);

  const lookups = useMemo(() => {
    if (!opts) return null;
    const actCat = new Map(opts.activities.map(a => [a.name, a.category]));
    const lvl1 = new Map(opts.ingredients.map(i => [i.level2, i.level1]));
    return {
      actCat,
      activityNames: opts.activities.map(a => a.name),
      zones: opts.zones.map(z => ({ value: z.code, label: `${z.code} (UTC${z.offset >= 0 ? '+' : ''}${z.offset}) ${z.city}` })),
      costs: opts.costs.map(c => ({ value: `${c.category}\u0000${c.categoryDetail}`, label: `${c.category} › ${c.categoryDetail}` })),
      lvl1,
      ingredientNames: opts.ingredients.map(i => i.level2),
      ingredientSet: new Set(opts.ingredients.map(i => i.level2)),
      alcoholItems: [...new Set(opts.alcohols.map(a => a.item))],
      alcoholUnits: (item: string) => opts.alcohols.filter(a => a.item === item).map(a => a.unit),
    };
  }, [opts]);

  // ── Save / delete / undo / tick ─────────────────────────────────────────────

  // ── Repeats (24 Nov) ──────────────────────────────────────────────────────────

  /** The rule the server keeps, from the form and the schedule: the start's time, the length
   *  from the planned end (or End), the zone's IANA name. */
  const ruleBody = (fm: RecordForm, sc: Schedule, from: string) => {
    const zone = entryOpts?.zones?.find(z => z.code === fm.start.timezone);
    const iana = zone?.ianaTimezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/London';
    const until = fm.plannedEnd.date || fm.plannedEnd.hour ? fm.plannedEnd : fm.end;
    let minutes: number | null = null;
    if (fm.start.hour && until.hour) {
      const at = (p: { date: string; hour: string }) => {
        const [y, m, d] = (p.date || fm.start.date).split('-').map(Number);
        const [h, mi] = p.hour.split(':').map(Number);
        return Date.UTC(y, m - 1, d, h, mi) / 60000;
      };
      minutes = Math.max(0, Math.round(at(until) - at(fm.start)));
    } else if (!fm.start.hour && until.date) {
      minutes = (Math.round((Date.parse(until.date) - Date.parse(fm.start.date)) / 86400000) + 1) * 1440;
    }
    const { start: _s, end: _e, plannedEnd: _p, ...rest } = fm;
    return {
      name: fm.activity.title.trim() || fm.activity.name.trim(), form: rest,
      allDay: !fm.start.hour, startTime: fm.start.hour || null, minutes, iana,
      freq: sc.freq, interval: sc.interval, weekdays: sc.weekdays, monthDay: sc.monthDay,
      monthWeek: sc.monthWeek, monthWeekday: sc.monthWeekday, monthShift: sc.monthShift, monthShort: sc.monthShort,
      lunar: sc.lunar, lunarMonth: sc.lunarMonth, lunarDay: sc.lunarDay,
      from, until: sc.until, count: sc.count, mode: sc.mode,
    };
  };
  const post = async (url: string, method: string, b: unknown) => {
    const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: formJson(b) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.error ?? `HTTP ${r.status}`), { problems: j.problems, conflict: r.status === 409 });
    return j;
  };
  /** Runs one of the repeat saves; leaves for Today with a word on how it went. */
  async function repeatStep(fn: () => Promise<string>) {
    if (navigator.onLine === false || seemsOffline()) { setSaveError({ text: 'Repeats need a signal: try again once there is one (or save it without repeating).' }); return; }
    setSaving(true); setSaveError(null);
    // fn() first, always (24 Nov: `backTo() ?? await fn()` skipped the change itself whenever
    // the form was opened from the Calendar — nothing was saved or deleted).
    try { const done = await fn(); leaveTo(backTo() ?? done); }
    catch (e: any) { setSaveError({ text: String(e.message ?? e), problems: e.problems, conflict: !!e.conflict }); }
    finally { setSaving(false); }
  }
  /** The plan's own date (its occurrence): what "this and following" counts from. */
  const occurrence = rec?.form?.start?.date ?? '';
  async function saveRepeating(scope: 'one' | 'following' | 'all') {
    const fm = form;
    if (!fm || !rec) return;
    if (scope === 'one') { await save(fm, true); return; }
    await repeatStep(async () => {
      if (!repeat) {
        // "Does not repeat" on a repeating plan: this one is kept as a single plan, the
        // repeat ends before it (or stops) — and its later plans go.
        const b = await post(`/api/entry/plans/${id}`, 'PUT', { form: fm, updatedAt: rec.updatedAt });
        await post(`/api/entry/repeats/${rule._id}`, 'DELETE', { scope, at: occurrence, keepId: b.kind === 'plan' ? id : null });
        return `/entry?${new URLSearchParams({ saved: b.kind, id: b.id ?? id, from: 'repeat' })}`;
      }
      // Ends before this plan's own date: the whole repeat ends then — "this and following"
      // from here would start after its own end (24 Nov: Ends on 29 Nov, set on a 1 Dec plan).
      if (scope === 'following' && repeat.until && repeat.until < fm.start.date) scope = 'all';
      const b = scope === 'following'
        ? await post(`/api/entry/repeats/${rule._id}/split`, 'POST', { ...ruleBody(fm, repeat, fm.start.date), planId: id, updatedAt: rec.updatedAt, planForm: fm })
        : await post(`/api/entry/repeats/${rule._id}`, 'PUT', { ...ruleBody(fm, repeat, rule.from), planId: id, updatedAt: rec.updatedAt, planForm: fm });
      return `/entry?${new URLSearchParams({ saved: b.kind ?? 'plan', id: b.id ?? id, from: 'repeat' })}`;
    });
  }

  /** (§15.17) On Save: the questions again — if others appeared while the form was open, show
   *  them first (null = stop). Then the form's own choice: as shown, '' when nothing ran. */
  async function withOverlap(fm: RecordForm): Promise<RecordForm | null> {
    if (planning || !fm.start.hour) return fm;
    let info = overlapInfo;
    try {
      const fresh = await checkOverlaps(fm, id, mode === 'new' ? 8000 : 5000);
      if (questionsKey(fresh) !== questionsKey(overlapInfo)) {
        setOverlapInfo(fresh);
        if (fresh.atStart.top.length || fresh.during.length) {
          setSaveError({ text: 'Overlaps changed while the form was open: check them in Time, then save again.' });
          return null;
        }
      }
      info = fresh;
    } catch { /* no signal: decided later by the usual rule */ return fm; }
    if (!info?.applies || !info.atStart.top.length) return { ...fm, overlap: '' };
    const own = ownChoice(fm.overlap, info.atStart.inferred);   // any of the three (5 Dec fix)
    return { ...fm, overlap: own };
  }
  /** (§15.17) After a save: the answers for records that started during this one. */
  async function saveOtherOverlaps() {
    const set = (overlapInfo?.during ?? []).filter(d => overlapOthers[d.id] && overlapOthers[d.id] !== d.stored)
      .map(d => ({ id: d.id, overlap: overlapOthers[d.id] }));
    if (!set.length) return;
    await fetch('/api/entry/overlaps', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ set }) }).catch(() => {});
  }

  async function save(override?: RecordForm, plain = false) {
    const fm0 = override ?? form;
    if (!rec || !fm0 || (!override && !canSave) || saving) return;
    const fm = await withOverlap(fm0);
    if (!fm) return;
    // Repeats (24 Nov): a repeating plan asks which ones; a new entry or a plan made to repeat
    // saves its repeat too.
    if (!plain && mode === 'plan' && rule) {
      if (!repeat || !sameSchedule(repeat, scheduleOf(rule)) || repeat.mode !== scheduleOf(rule)?.mode || formKey !== origKey) { setScopeAsk('save'); return; }
    }
    if (!plain && mode === 'plan' && !rule && repeat) {
      await repeatStep(async () => {
        await post('/api/entry/repeats', 'POST', { ...ruleBody(fm, repeat, fm.start.date), adopt: { planId: id, updatedAt: rec.updatedAt, planForm: fm } });
        return `/entry?${new URLSearchParams({ saved: 'plan', id, from: 'repeat' })}`;
      });
      return;
    }
    if (!plain && mode === 'new' && repeat) {
      await repeatStep(async () => {
        if (planning) {
          await post('/api/entry/repeats', 'POST', ruleBody(fm, repeat, fm.start.date));
          return `/entry?${new URLSearchParams({ saved: 'plan', id, from: 'repeat' })}`;
        }
        // Started now or earlier: the record as usual, then the repeat — today's occurrence
        // counted as done by it.
        const b = await post('/api/entry/records', 'POST', { id, form: fm, presetId, stampId });
        try {
          await post('/api/entry/repeats', 'POST', { ...ruleBody(fm, repeat, fm.start.date), doneAs: b.kind === 'record' ? { date: fm.start.date, recordId: b.id ?? id } : undefined });
        } catch (e: any) {
          return `/entry?${new URLSearchParams({ saved: b.kind, id: b.id ?? id, from: 'repeatfail', why: String(e.message ?? e) })}`;
        }
        return `/entry?${new URLSearchParams({ saved: b.kind, id: b.id ?? id, from: 'repeat' })}`;
      });
      return;
    }
    setSaving(true); setSaveError(null);
    // (11 Dec, §15.20) An edit or a plan change with no signal (or a weak one: ~5 s) waits in
    // the outbox like a new entry; the server merges only the fields changed here.
    const queueEdit = () => {
      putOutbox({
        id: editKey(id), kind: 'edit', url: mode === 'plan' ? `/api/entry/plans/${id}` : `/api/records/${id}`, method: 'PUT',
        body: JSON.parse(formJson({ form: fm, base: rec.form })),
        label: [fm.activity.name.trim(), fm.activity.title.trim()].filter(Boolean).join(' · ') || 'Edit',
        when: `${fm.start.date} ${fm.start.hour}`.trim(),
        edit: { target: id, plan: mode === 'plan' },
      });
      setSaving(false);
      leaveTo(backTo() ?? `/entry?queued=${editKey(id)}`);
    };
    // Not a repeat (a repeating plan, or a repeat being added): those need a signal.
    const canQueue = outboxOn() && (mode === 'plan' ? !rule && !repeat : mode === 'edit' && !(repeat && !fromRule));
    if (canQueue && (navigator.onLine === false || seemsOffline())) { queueEdit(); return; }
    const putWithin = (url: string, body: unknown) => (canQueue
      ? fetchWithin(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: formJson(body) }, 5000)
      : fetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: formJson(body) }));
    if (entryMode) {
      // No signal (#71 step 3): a new entry waits in the outbox on the phone and is sent,
      // under the same ID, once there is one.
      const queue = () => {
        putOutbox({
          id, kind: 'entry', url: '/api/entry/records', method: 'POST',
          body: JSON.parse(formJson({ id, form: fm, presetId, stampId })),
          label: [fm.activity.name.trim(), fm.activity.title.trim()].filter(Boolean).join(' · ') || 'New entry',
          when: `${fm.start.date} ${fm.start.hour}`.trim(),
        });
        leaveTo(backTo() ?? `/entry?queued=${id}`);
      };
      if (mode === 'new' && outboxOn() && navigator.onLine === false) { setSaving(false); queue(); return; }
      try {
        const r = mode === 'new'
          ? await (outboxOn() ? fetchWithin('/api/entry/records', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: formJson({ id, form: fm, presetId, stampId }) }, 12000)
            : fetch('/api/entry/records', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: formJson({ id, form: fm, presetId, stampId }) }))
          : await putWithin(`/api/entry/plans/${id}`, { form: fm, updatedAt: rec.updatedAt });
        const b = await r.json().catch(() => ({}));
        if (!r.ok) { setSaveError({ text: b.error ?? `HTTP ${r.status}`, problems: b.problems, conflict: r.status === 409 }); return; }
        if (mode === 'new') dropOutbox(id);   // reopened from the outbox and saved with a signal
        else dropOutbox(editKey(id));          // a waiting edit, saved with a signal
        if (b.kind === 'record') await saveOtherOverlaps();
        const saved = new URLSearchParams({ saved: b.kind, id: b.id ?? id });
        if (mode === 'plan') saved.set('from', 'plan');
        leaveTo(backTo() ?? `/entry?${saved}`);
      } catch (e: any) {
        if (mode === 'new' && outboxOn() && isNoSignal(e)) { queue(); return; }
        if (mode === 'plan' && canQueue && isNoSignal(e)) { queueEdit(); return; }
        setSaveError({ text: String(e.message ?? e) });
      } finally {
        setSaving(false);
      }
      return;
    }
    // Edit + a repeat (25 Nov): the record (if changed), then the repeat from its date, the
    // record counting as that day's occurrence (doneAs). Needs a signal.
    const makeRepeat = mode === 'edit' && !!repeat && !fromRule && !planning;
    if (makeRepeat && (navigator.onLine === false || seemsOffline())) {
      setSaving(false); setSaveError({ text: 'Repeats need a signal: try again when you have one.' }); return;
    }
    const addRepeat = async () => {
      try {
        const rb = await post('/api/entry/repeats', 'POST', { ...ruleBody(fm, repeat!, fm.start.date), doneAs: { date: fm.start.date, recordId: id } });
        const made = typeof rb?.made === 'number' ? rb.made : null;
        setRepeatNote({ text: `Repeats ${describe(repeat, fm.start.date).replace(/^./, c => c.toLowerCase())}${made != null ? ` — ${made} ${made === 1 ? 'plan' : 'plans'} made` : ''}. Change or stop it from any of its plans.` });
      } catch (e: any) {
        setRepeatNote({ text: `The repeat wasn't made: ${String(e.message ?? e)}`, bad: true });
      }
    };
    try {
      if (othersOnly && !makeRepeat) {
        await saveOtherOverlaps();
        markDone();
        setResult({ kind: 'saved', noSheet: true, changeId: '', tab: '', findRow: '', moveTo: null, lines: [], changes: [], sheetDone: true, undone: null, repeatOnly: true, overlapsOnly: true } as any);
        window.scrollTo({ top: 0 });
        return;
      }
      if (makeRepeat && !changed) {
        // Nothing else changed: the repeat alone.
        await addRepeat();
        markDone();
        setResult({ kind: 'saved', noSheet: true, changeId: '', tab: '', findRow: '', moveTo: null, lines: [], changes: [], sheetDone: true, undone: null, repeatOnly: true } as any);
        window.scrollTo({ top: 0 });
        return;
      }
      const r = await putWithin(`/api/records/${id}`, { form: fm, updatedAt: rec.updatedAt });
      const b = await r.json().catch(() => ({}));
      if (!r.ok) { setSaveError({ text: b.error ?? `HTTP ${r.status}`, problems: b.problems, conflict: r.status === 409 }); return; }
      dropOutbox(editKey(id));   // a waiting edit, saved with a signal
      // Back to Coming up (17 Nov): the record is a plan now, so Today shows it there.
      if (b.toPlan) { leaveTo(backTo() ?? `/entry?${new URLSearchParams({ saved: 'plan', id: b.planId, from: 'moved' })}`); return; }
      await saveOtherOverlaps();
      if (makeRepeat) await addRepeat();
      markDone();
      setResult({ kind: 'saved', noSheet: !!b.noSheet, changeId: b.changeId, tab: b.tab, findRow: b.findRow, moveTo: b.moveTo, lines: b.lines, changes: b.changes ?? [], sheetDone: !!b.noSheet, undone: null });
      window.scrollTo({ top: 0 });
    } catch (e: any) {
      if (canQueue && !makeRepeat && isNoSignal(e)) { queueEdit(); return; }
      setSaveError({ text: String(e.message ?? e) });
    } finally {
      setSaving(false);
    }
  }

  async function removeRepeating(scope: 'one' | 'following' | 'all') {
    if (scope === 'one') { await remove(true); return; }
    await repeatStep(async () => {
      await post(`/api/entry/repeats/${rule._id}`, 'DELETE', { scope, at: occurrence, planId: id, updatedAt: rec?.updatedAt });
      return `/entry?${new URLSearchParams({ deleted: id, from: 'repeat' })}`;
    });
  }

  async function remove(plain = false) {
    if (!rec) return;
    if (mode === 'plan' && rule && !plain) { setScopeAsk('delete'); return; }
    if (mode === 'plan') {
      setSaving(true); setSaveError(null);
      try {
        const r = await fetch(`/api/entry/plans/${id}`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ updatedAt: rec.updatedAt }) });
        const b = await r.json().catch(() => ({}));
        if (!r.ok) { setSaveError({ text: b.error ?? `HTTP ${r.status}`, conflict: r.status === 409 }); return; }
        leaveTo(backTo() ?? `/entry?deleted=${id}`);
      } finally {
        setSaving(false);
      }
      return;
    }
    if (!window.confirm('Delete this record?\n\nIt goes to the trash; Undo on the next screen puts it back.')) return;
    setSaving(true); setSaveError(null);
    try {
      const r = await fetch(`/api/records/${id}`, {
        method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ updatedAt: rec.updatedAt }),
      });
      const b = await r.json().catch(() => ({}));
      if (!r.ok) { setSaveError({ text: b.error ?? `HTTP ${r.status}`, conflict: r.status === 409 }); return; }
      markDone();
      setResult({ kind: 'deleted', noSheet: !!b.noSheet, changeId: b.changeId, tab: b.tab, findRow: b.findRow, moveTo: null, lines: b.lines, changes: [], sheetDone: !!b.noSheet, undone: null });
      window.scrollTo({ top: 0 });
    } catch (e: any) {
      setSaveError({ text: String(e.message ?? e) });
    } finally {
      setSaving(false);
    }
  }

  async function undo() {
    if (!result) return;
    if (!window.confirm(result.kind === 'saved' ? 'Undo this edit? The record goes back to how it was.' : 'Undo the delete? The record comes back.')) return;
    setBusy(true); setResultError('');
    try {
      const r = await fetch(`/api/admin/changes/${result.changeId}/undo`, { method: 'POST' });
      const b = await r.json().catch(() => ({}));
      if (!r.ok) { setResultError(b.error ?? `HTTP ${r.status}`); return; }
      if (result.noSheet) { setResult({ ...result, undone: { sheetNeeded: false, changeId: b.changeId, sheetDone: true, tab: '', findRow: '', moveTo: null, lines: [], changes: [] } }); return; }
      setResult({ ...result, undone: { sheetNeeded: !!b.sheetNeeded, changeId: b.changeId, sheetDone: false, tab: b.tab, findRow: b.findRow, moveTo: b.moveTo ?? null, lines: b.lines ?? [], changes: b.changes ?? [] } });
    } finally {
      setBusy(false);
    }
  }

  // ── Result screen ───────────────────────────────────────────────────────────

  if (result) {
    const gone = result.kind === 'deleted' && !result.undone;
    const u = result.undone;
    return (
      <div className="flex flex-col flex-1 px-4 py-6 max-w-3xl mx-auto w-full gap-4">
        <div>
          <h1 className="text-lg font-semibold text-stone-800 dark:text-zinc-100">
            {result.undone ? (result.kind === 'saved' ? 'Edit undone' : 'Delete undone') : result.kind === 'saved' ? 'Saved' : 'Deleted'}
          </h1>
          <p className="text-sm text-stone-600 dark:text-zinc-300 mt-1">
            {u ? 'The record is back as it was.' : (result as any).overlapsOnly ? 'The record is unchanged; the other records’ overlaps are saved.' : (result as any).repeatOnly ? 'The record is unchanged.' : result.kind === 'saved' ? 'The record is saved.' : 'The record is in the trash.'}
          </p>
          {repeatNote && (
            <p className={`text-sm mt-1 ${repeatNote.bad ? 'text-red-600 dark:text-red-400' : 'text-stone-600 dark:text-zinc-300'}`}>↻ {repeatNote.text}</p>
          )}
        </div>
        {/* Nothing to repeat in the sheet since the freeze (14 Nov 2026): just Undo. */}
        {!u && !(result as any).repeatOnly && (
          <div><button onClick={undo} disabled={busy} className={secondary}>{result.kind === 'saved' ? 'Undo this edit' : 'Undo the delete'}</button></div>
        )}
        {resultError && <p className="text-sm text-red-700 dark:text-red-300">{resultError}</p>}

        <div className="flex flex-wrap gap-2">
          {!gone && <button onClick={() => { setResult(null); setReload(n => n + 1); }} className={secondary}>Open the record</button>}
          <Link href="/entry" className={secondary}>Now</Link>
          {/* (5 Dec, Hyoje) Opened from the Calendar: back to that view and date. */}
          <Link href={backTo()?.startsWith('/calendar') ? backTo()! : '/calendar'} className={secondary}>Calendar</Link>
          <Link href="/search" className={secondary}>Search</Link>
        </div>
      </div>
    );
  }

  // ── Form ────────────────────────────────────────────────────────────────────

  if (loadError) {
    return (
      <div className="px-4 py-8 max-w-3xl mx-auto w-full">
        <p className="text-sm text-red-700 dark:text-red-300">{loadError}</p>
        <button onClick={() => setReload(n => n + 1)} className={`${secondary} mt-3`}>Try again</button>
      </div>
    );
  }
  if (!rec || !form || !opts || !lookups) {
    return <div className="px-4 py-8 max-w-3xl mx-auto w-full text-sm text-stone-500 dark:text-zinc-400">Loading…</div>;
  }

  const f = form;
  // Where the cross activity came from (§15.25), while it is still the suggestion.
  const crossHint = mode === 'new' && !crossTouched && crossSuggested && f && f.activity.crossActivity === crossSuggested.value
    ? crossSuggested.from === 'period' ? `From ${crossSuggested.period}` : crossSuggested.from === 'previous' ? 'As the record before' : ''
    : '';
  const set = <K extends keyof RecordForm>(k: K, v: RecordForm[K]) => setForm(prev => (prev ? { ...prev, [k]: v } : prev));
  const patch = <K extends keyof RecordForm>(k: K, p: Partial<RecordForm[K]>) => setForm(prev => (prev ? { ...prev, [k]: { ...(prev[k] as object), ...p } } : prev));
  // A 이동 record always has its journey: shown, and no Remove (Hyoje, 7 Nov).
  const journeyNeeded = lookups.actCat.get(f.activity.name.trim()) === names.transportCategory;
  // The activity's field rules (shown / required). A new entry or a plan always; an existing
  // record (14 Dec, Hyoje: a started 체중 lost its Body card) when saving will insist on the
  // required groups — still open (as loaded or as now), or flagged as needing details — the
  // same test as the server's (records/edit.ts). A finished record opens as it is.
  const isOpenForm = (x: RecordForm | undefined) => !!(x?.start.hour?.trim() && !x?.end.hour?.trim());
  const rulesApply = entryMode || isOpenForm(rec.form) || isOpenForm(f) || !!rec.needsDetails;
  const rules = rulesApply && entryOpts ? rulesFor(f.activity.name.trim(), entryOpts.activities) : null;
  const ruleSections = new Set((rules?.shown ?? []).map(k => GROUP_SECTION[k]).filter(Boolean));
  const requiredSections = new Set((rules?.required ?? []).map(k => GROUP_SECTION[k]).filter(Boolean));
  const req = (k: string) => (requiredSections.has(k as any) ? ' · required' : '');
  const shown = (k: Optional) => added.has(k) || hasData(f, k) || (k === 'transport' && journeyNeeded) || (ruleSections.has(k) && !removed.has(k));
  const hide = (k: Optional) => {
    setForm(prev => (prev ? cleared(prev, k) : prev));
    setAdded(s => { const n = new Set(s); n.delete(k); return n; });
    setRemoved(s => new Set(s).add(k));
  };
  const ref = (name: string) => opts.ref[name] ?? [];
  const category = lookups.actCat.get(f.activity.name.trim());
  const used = opts.used;
  // Place suggestions by use alone (Hyoje, 5 Dec): place labels (집, 회사 …) are values records
  // hold, so they rank by use like any name; they are no longer put first just for being labels.
  const placeSuggest = used.places;
  const removeBtn = (k: Optional) => (requiredSections.has(k) ? undefined : () => hide(k));
  // Reset on each card of a copied record (Hyoje, 9 Nov): clears that card's amounts / scores.
  const resetBtn = (k: ResettableSection) => (mode === 'new' && copied && RESETTABLE.includes(k) ? () => setForm(resetSection(f, k)) : undefined);

  // Whole meal: one amount for all the foods, shared evenly — as the sheet's 'A+B' with one
  // amount, which the migration divides (Hyoje, 7 Nov). Off when a record opens.
  const setWholeMeal = (w: { amount: any; unit: string }, foods: Portioned[] = f.food.foods) => {
    setWhole(w);
    patch('food', { foods: shareWhole(foods, w) });
  };
  const toggleWhole = (on: boolean) => {
    if (!on) { setWhole(null); patch('food', { foods: f.food.foods.map((x: Portioned) => { const y = { ...x }; delete y.portion; delete y.pinned; return y; }) }); return; }
    const w = wholeFrom(f.food.foods, names.servingUnit);
    setWholeMeal(w.whole, w.foods);
  };
  const fatKg = (weight: unknown, pct: unknown) =>
    typeof weight === 'number' && typeof pct === 'number' ? Math.round(weight * pct / 10) / 10 : null;

  // Journey: Return type belongs to a 귀가 trip to 집 only (Design §15.7).
  const needsReturn = (t: RecordForm['transport']) =>
    t.purpose === names.purpose.home && (t.to.trim() === names.home || t.to.trim().startsWith(`${names.home} - `));
  const patchTrip = (part: Partial<RecordForm['transport']>) => {
    const next = { ...f.transport, ...part };
    patch('transport', needsReturn(next) ? part : { ...part, returnType: '' });
  };

  // Cost: the rate for a foreign amount.
  const latestRate = (cur: string) => opts.rates.find(r => r.currency === cur)?.rateKRW ?? null;
  const saved = rec.form.cost;
  const impliedRate = !entryMode && saved.currency && Number(saved.amountForeign) > 0 && Number(saved.amountKRW) > 0
    ? Math.round((Number(saved.amountKRW) / Number(saved.amountForeign)) * 100) / 100 : null;
  // The currency shown: the form's, or in the entry app the home currency (names) while no amount is
  // typed and KRW wasn't picked. It goes into the form with the first amount typed.
  // (6 Dec) The edit form too: a cost with no amount yet (e.g. a record ended with details to come).
  const cur = f.cost.currency || (!krwPicked && f.cost.amountKRW == null && f.cost.amountForeign == null
    && opts.currencies.includes(names.homeCurrency) ? names.homeCurrency : '');
  const rate: any = rateOverride !== undefined ? rateOverride
    : (cur === saved.currency && impliedRate != null ? impliedRate : latestRate(cur));
  // Rounded to the base currency's own decimals (10 Dec): whole won, pence for pounds.
  const baseStep = 10 ** currencyDecimals(names.baseCurrency);
  const krw = (foreign: unknown, r: unknown) =>
    typeof foreign === 'number' && typeof r === 'number' && Number.isFinite(foreign * r) ? Math.round(foreign * r * baseStep) / baseStep : null;
  const setCurrency = (cur: string) => {
    if (!cur) { setRateOverride(undefined); setKrwPicked(true); patch('cost', { currency: '', amountForeign: null }); return; }
    const r = latestRate(cur);
    setRateOverride(r);
    patch('cost', { currency: cur, amountKRW: krw(f.cost.amountForeign, r) });
  };

  // Now / Later / End now (Hyoje, 9 Nov): the phone's time, in the list's zone code for it.
  // Copy recent (Hyoje, 27 Nov): the copied start keeps the source's time, so Start's Now
  // stands out until the start is now — red when that time has passed (a plan needs a later
  // date), blue when it is still to come (fine for a plan). The same minute as now: plain
  // (a start is kept to the minute, so 10:30 is "now" until 10:31:00, then red).
  // A plan opened in its form (Hyoje, 29 Nov) is coloured the same way.
  const startVsNow = ((): 'past' | 'future' | null => {   // not a hook: after the early returns
    if (!colourNow || !form?.start?.date) return null;
    const [y, mo, d] = form.start.date.split('-').map(Number);
    if (!y || !mo || !d) return null;
    const hm = /^(\d{1,2}):(\d{2})/.exec(form.start.hour ?? '');
    if (!hm) {   // all day: by the date alone
      const today = localNow(Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/London', Date.now()).date;
      return form.start.date < today ? 'past' : form.start.date > today ? 'future' : null;
    }
    const zoneOff = entryOpts?.zones.find(z => z.code === form.start.timezone)?.offsetUTC;
    const off = typeof zoneOff === 'number' ? zoneOff : -new Date().getTimezoneOffset() / 60;
    const startMin = Math.floor((Date.UTC(y, mo - 1, d, Number(hm[1]), Number(hm[2])) - off * 3_600_000) / 60_000);
    const nowMin = Math.floor(clock / 60_000);
    return startMin < nowMin ? 'past' : startMin > nowMin ? 'future' : null;
  })();
  const startNowCls = startVsNow === 'past' ? '!border-solid !border-red-500 !text-red-600 dark:!border-red-400 dark:!text-red-400'
    : startVsNow === 'future' ? '!border-solid !border-blue-500 !text-blue-600 dark:!border-blue-400 dark:!text-blue-400' : '';
  const nowPoint = (plusMinutes = 0): RecordForm['start'] => {
    const iana = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/London';
    const l = localNow(iana, Date.now() + plusMinutes * 60_000);
    return { ...l, timezone: (entryOpts && zoneCodeFor(iana, l.date, l.hour, entryOpts.zones)) || f.start.timezone || '' };
  };
  const setStart = (p: RecordForm['start']) => {
    // Moving the start keeps the length when there is an end, and the planned length.
    const keep = (to: RecordForm['end']) => {
      const len = minutesBetween(f.start, to);
      return len != null && len >= 0 ? { ...addMinutes(p.date, p.hour, len), timezone: to.timezone || p.timezone } : to;
    };
    setForm({ ...f, start: p, end: keep(f.end), plannedEnd: keep(f.plannedEnd) });
    setLaterOpen(false);
  };
  const endNowAndSave = () => {
    const next = { ...f, end: nowPoint() };
    setForm(next);
    save(next);
  };
  const planHappened = async (how: 'onTime' | 'done') => {
    if (!rec) return;
    setSaving(true); setSaveError(null);
    try {
      const r = await fetch(`/api/entry/plans/${id}/confirm`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ updatedAt: rec.updatedAt, how }) });
      const b = await r.json().catch(() => ({}));
      if (!r.ok) { setSaveError({ text: b.error ?? `HTTP ${r.status}`, problems: b.problems, conflict: r.status === 409 }); return; }
      leaveTo(backTo() ?? `/entry?${new URLSearchParams({ saved: 'record', id: b.recordId, from: 'plan' })}`);
    } finally {
      setSaving(false);
    }
  };

  // An end typed without a zone takes the start's zone (Hyoje, 8 Nov); it can still be changed.
  const setPoint = (which: 'start' | 'end' | 'plannedEnd', p: Partial<RecordForm['start']>) => {
    // Dates follow the start (Hyoje, 14 Nov): a new start date moves End's and Planned end's
    // dates by the same number of days; a time typed into an End with no date takes the
    // start's date (the next day when that would end before the start, e.g. 23:00 → 1:00).
    // Typing a date by keyboard (Hyoje, 29 Nov) hands over a date at every key, with years such
    // as 0002, 0020, 0202 on the way to 2027, and the ends jumped by each of those. So the ends
    // follow only a real-looking date (1900–2199), measured from the last real-looking start.
    // (2 Dec) A date the app filled in is worked out again at every change of the time: Chrome
    // hands over 15:02 on the way to 15:22, and against a 15:20 start that made it tomorrow.
    // (2 Dec) A zone code that can't be right on the new date or time takes its summer / winter
    // partner (GMT ↔ BST); one that fits is left alone (`fitZone`).
    if (which === 'start' && p.date && p.date !== f.start.date) {
      const from = realDate(f.start.date) ? f.start.date : goodStart.current;
      if (!realDate(p.date)) {
        if (from) goodStart.current = from;
        setForm({ ...f, start: { ...f.start, ...p } });
        return;
      }
      goodStart.current = p.date;
      const shift = from ? daysBetween(from, p.date) : null;
      const follow = (x: RecordForm['end']) =>
        x.date && shift != null ? fitZone({ ...x, date: addDays(x.date, shift) })
        : !x.date && x.hour ? fitZone({ ...x, date: p.date! })
        : x;
      setForm({ ...f, start: fitZone({ ...f.start, ...p }), end: follow(f.end), plannedEnd: follow(f.plannedEnd) });
      return;
    }
    if (which === 'start') {
      const start = fitZone({ ...f.start, ...p });
      // A new start time: an end date the app filled in is worked out again.
      const again = (k: 'end' | 'plannedEnd', x: RecordForm['end']) =>
        autoDate.current[k] && x.hour && start.date ? fitZone({ ...x, date: endDateFor(start, x.hour) }) : x;
      setForm({ ...f, start, end: again('end', f.end), plannedEnd: again('plannedEnd', f.plannedEnd) });
      return;
    }
    let q = p;
    if (p.date) autoDate.current[which] = false;           // a date chosen by hand stays
    else if (p.hour && f.start.date && (!f[which].date || autoDate.current[which])) {
      q = { ...q, date: endDateFor(f.start, p.hour) };
      autoDate.current[which] = true;
    }
    const zoned = !f[which].timezone && f.start.timezone && (q.date || q.hour) ? { ...q, timezone: f.start.timezone } : q;
    const point = fitZone({ ...f[which], ...zoned });
    // An End typed in takes the planned end away (Hyoje, 24 Nov): it has done its job.
    if (which === 'end' && (point.date || point.hour) && (f.plannedEnd.date || f.plannedEnd.hour) && !planning) {
      setForm({ ...f, end: point, plannedEnd: { date: '', hour: '', timezone: '' } });
      setPlannedOpen(false);
      return;
    }
    setForm({ ...f, [which]: point });
  };
  /** An end time's date: the start's, or the next day when it would end before the start. */
  const endDateFor = (start: RecordForm['start'], hour: string) => {
    const a = minutesOf(start.hour), b = minutesOf(hour);
    return start.hour && a != null && b != null && b < a ? addDays(start.date, 1) : start.date;
  };
  /** (2 Dec) Summer time: a point whose zone code can't be right on its date and time (GMT on
   *  a July day in London) takes the code of the same place that is (BST). A code that fits —
   *  either of the two in the hour the clocks go back — is kept. Codes are as in Zones. */
  const fitZone = (x: RecordForm['start']): RecordForm['start'] => {
    const zones = entryOpts?.zones;
    const row = zones?.find(z => z.code === x.timezone);
    if (!zones || !row?.ianaTimezone || !realDate(x.date)) return x;
    const hour = minutesOf(x.hour) != null ? x.hour : '12:00';
    try { if (zoneFits(row.ianaTimezone, x.date, hour, row.offsetUTC)) return x; } catch { return x; }
    const code = zoneCodeFor(row.ianaTimezone, x.date, hour, zones);
    return code ? { ...x, timezone: code } : x;
  };
  const clearPlanned = () => { patch('plannedEnd', { date: '', hour: '', timezone: '' }); setPlannedOpen(false); };
  const openPlanned = () => { setPlannedSnap({ ...f.plannedEnd }); setPlannedOpen(true); };
  const cancelPlanned = () => { if (plannedSnap) patch('plannedEnd', plannedSnap); setPlannedOpen(false); };
  const point = (which: 'start' | 'end' | 'plannedEnd') => {
    const p = f[which];
    const wd = weekdayText(p.date);
    return (
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <span className="text-xs text-stone-500 dark:text-zinc-400">{which === 'start' ? 'Start' : which === 'end' ? 'End' : 'Planned end'}{wd ? ` · ${wd.slice(0, 3)}` : ''}</span>
          <span className="flex-1" />
          {which === 'plannedEnd' ? (
            <span className="flex items-center gap-1.5">
              {!planning && plannedOpen && <>
                <button type="button" className={addBtn} onClick={() => setPlannedOpen(false)} aria-label="Done: keep the planned end" title="Done">✓</button>
                <button type="button" className={addBtn} onClick={cancelPlanned} aria-label="Cancel: put the planned end back" title="Cancel">↶</button>
              </>}
              {(p.date || p.hour) && <button type="button" className={addBtn} onClick={clearPlanned} aria-label="Remove the planned end" title="Remove">×</button>}
            </span>
          ) : nowLater(which)}
        </div>
        {/* date and time get the room; the zone box shows its code (GMT) on a narrow phone */}
        <div className="grid grid-cols-[minmax(0,125fr)_minmax(0,88fr)_minmax(0,60fr)] sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)] gap-1.5">
          <input type="date" value={p.date} onChange={e => setPoint(which, { date: e.target.value })} aria-label={`${which} date`} className={`${inputCls} min-w-0 px-1 text-[13px] sm:text-sm`} />
          {pickerTime(p.hour) != null
            ? <input type="time" value={pickerTime(p.hour)!} onChange={e => setPoint(which, { hour: e.target.value })} aria-label={`${which} time`} className={`${inputCls} font-mono min-w-0 px-1 text-[13px] sm:text-sm`} />
            : <input value={p.hour} onChange={e => setPoint(which, { hour: e.target.value })} placeholder="H:mm" aria-label={`${which} time`} className={`${inputCls} font-mono min-w-0 px-1 text-[13px] sm:text-sm`} />}
          <Select value={p.timezone} onChange={v => patch(which, { timezone: v })} options={lookups.zones} empty="Zone"
            className="min-w-0 max-sm:appearance-none max-sm:px-1 max-sm:text-center max-sm:text-[13px]" />
        </div>
      </div>
    );
  };
  const nowLater = (which: 'start' | 'end') => (
    <span className="flex items-center gap-1.5">
      {/* = Start (13 Nov): no duration, for a moment's activity recorded afterwards */}
      {which === 'end' && (
        <button type="button" className={addBtn} disabled={!f.start.date}
          onClick={() => patch('end', { date: f.start.date, hour: f.start.hour, timezone: f.start.timezone })}
          aria-label="End at the start time (no duration)" title="End at the start time (no duration)">= Start</button>
      )}
      <button type="button" className={which === 'start' ? `${addBtn} ${startNowCls}` : addBtn}
        title={which === 'start' && startVsNow === 'past' ? `The ${mode === 'plan' ? 'planned' : 'copied'} start has passed: Now sets it to now`
          : which === 'start' && startVsNow === 'future' ? `The ${mode === 'plan' ? 'planned' : 'copied'} start is still to come: Now sets it to now` : undefined}
        onClick={() => (which === 'start' ? setStart(nowPoint()) : setPoint('end', nowPoint()))}>Now</button>
      {which === 'start' && (
        <span className="relative">
          <button type="button" className={addBtn} aria-expanded={laterOpen} onClick={() => setLaterOpen(v => !v)}>Later ▾</button>
          {laterOpen && (
            <span className="absolute right-0 top-full mt-1 z-30 flex gap-1 rounded border border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-1 shadow">
              {[10, 30, 60].map(m => (
                <button key={m} type="button" className="px-2 py-1 rounded text-xs whitespace-nowrap text-stone-700 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800" onClick={() => setStart(nowPoint(m))}>
                  {m < 60 ? `${m} min` : '1 hour'}
                </button>
              ))}
            </span>
          )}
        </span>
      )}
    </span>
  );

  const wholeOn = whole != null;
  // Food, drink and alcohol rows (14 Nov): short boxes so a row fits a narrow phone.
  // Unit 48 px (14 Nov: more room for the food's name); alcohol's unit is a drop-down with ▾,
  // so it keeps 56 px.
  const amtW = 'w-12 shrink-0', unitW = 'w-12 shrink-0', selectW = 'w-14 shrink-0', pctW = 'w-12 shrink-0';
  const foodShares = portionsFromAmounts(f.food.foods);
  const mealTotal = mealTotalText(f.food.foods);
  const portionSum = f.food.foods.reduce((a, x) => a + (typeof (x as Portioned).portion === 'number' ? Number((x as Portioned).portion) : 0), 0);
  // "+ Add a food / drink" in the subheading line (8 Dec): the same as the list's own add.
  const addFoodRow = (kind: 'drinks' | 'foods') => {
    const v = [blankFood(), ...f.food[kind]];   // on top (Hyoje, 10 Dec: the link is at the top)
    // Ticked: the new food's equal share comes from the unpinned others (11 Dec, portions.ts).
    patch('food', { [kind]: kind === 'foods' && whole ? shareWhole(addedShare(v as Portioned[], 0), whole) : v } as any);
  };
  // Whole meal portions with pins (11 Dec): typing pins; the unpinned share the rest.
  const setFoods = (v: Portioned[]) => patch('food', { foods: whole ? shareWhole(v, whole) : v });
  const typePortion = (i: number, v: any) => setFoods(typedShare(f.food.foods as Portioned[], i, v));
  const pinPortion = (i: number) => setFoods(togglePin(f.food.foods as Portioned[], i));
  const foodRows = (kind: 'drinks' | 'foods') => (
    <ItemList<FormFood>
      items={f.food[kind]}
      onChange={v => patch('food', { [kind]: kind === 'foods' && whole
        // A food removed: the unpinned ones fill the gap (11 Dec).
        ? shareWhole(v.length < f.food.foods.length ? removedShare(v as Portioned[]) : v, whole) : v } as any)}
      blank={blankFood}
      noAdd
      render={(x, setX, i) => (
        <div className="flex flex-col gap-2">
          {/* One row even on a narrow phone (Hyoje, 14 Nov): the name takes the room; amount,
              unit and portion are short (0.5 · 인분 · 25%). */}
          <div className="relative flex gap-1.5">
            <Text value={x.item} onChange={v => setX({ item: v })} suggest={kind === 'drinks' ? used.drinkItems : used.foodItems} placeholder={kind === 'drinks' ? 'Drink' : 'Food'} className="flex-1" wideList />
            <Text value={x.amount} onChange={v => setX({ amount: v })} placeholder="Amt" disabled={kind === 'foods' && wholeOn} className={amtW} />
            <Text value={x.unit} onChange={v => setX({ unit: v })} suggest={used.foodUnits} placeholder="Unit" disabled={kind === 'foods' && wholeOn} className={unitW} wideList />
            {kind === 'foods' && (wholeOn
              ? <div className="relative shrink-0">
                  {/* Pinned shows what was typed; unpinned rounded (11 Dec). */}
                  <NumberBox value={typeof (x as Portioned).portion === 'number' && !(x as Portioned).pinned ? Math.round((x as Portioned).portion as number) : (x as Portioned).portion ?? null}
                    onChange={v => typePortion(i, v)} placeholder="%" suffix="%" className={pctW} />
                  <button type="button" onClick={() => pinPortion(i)} data-testid="pin"
                    aria-label={(x as Portioned).pinned ? 'Release this portion' : 'Pin this portion'} aria-pressed={!!(x as Portioned).pinned}
                    title={(x as Portioned).pinned ? 'Pinned: other changes leave it alone. Tap to release.' : 'Pin: keep this portion when others change'}
                    className={`absolute -top-2 -left-2 z-10 flex h-5 w-5 items-center justify-center rounded-full border text-[9px] leading-none ${(x as Portioned).pinned
                      ? 'border-blue-700 bg-blue-700 text-white dark:border-teal-400 dark:bg-teal-400 dark:text-zinc-900'
                      : 'border-stone-300 bg-white text-stone-400 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-500'}`}>
                    <svg viewBox="0 0 16 16" width="9" height="9" aria-hidden fill="currentColor"><path d="M10.5 1.5 14.5 5.5 12 6.5 9.5 9l.5 4-1.5 1.5-3-3L2 15l-1-1 3.5-3.5-3-3L3 6l4 .5L9.5 4z" /></svg>
                  </button>
                </div>
              : <div title="Portion: this food's share of the meal" className={`${pctW} shrink-0 rounded border border-stone-200 dark:border-zinc-700 bg-stone-100 dark:bg-zinc-800 px-1 py-1 text-sm text-right font-mono text-stone-500 dark:text-zinc-400`}>
                  {foodShares[i] != null ? `${Math.round(foodShares[i]!)}%` : '—'}
                </div>)}
          </div>
          <IngredientsNote values={x.ingredients} onChange={v => setX({ ingredients: v })} suggest={lookups.ingredientNames}
            describe={v => lookups.lvl1.get(v)} known={lookups.ingredientSet} note={x.note} onNote={v => setX({ note: v })} />
        </div>
      )}
    />
  );

  const problems = current?.problems ?? [];
  const warnings = current?.warnings ?? [];
  const hidden = OPTIONAL.filter(o => !shown(o.key));

  const checkPanel = (
    <div id="check" className="bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 rounded-lg p-4 shadow-sm flex flex-col gap-3 min-w-0">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-stone-500 dark:text-zinc-400">Check</h2>
      {!dirty && <p className="text-sm text-stone-500 dark:text-zinc-400">No changes yet. Each change is checked as you type.</p>}
      {entryMode && current && (
        <p className="text-sm text-stone-700 dark:text-zinc-200">{current.kind === 'plan'
          ? 'Starts later: it will be saved as a plan, and wait in To confirm once its start has passed.'
          : 'Will be saved as a record.'}</p>
      )}
      {checking && <p className="text-sm text-stone-500 dark:text-zinc-400">Checking…</p>}
      {refusal && (
        <div className="text-sm rounded border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950 text-red-800 dark:text-red-200 px-3 py-2">
          <p>Saved on the phone with no signal, but not saved when it was sent. Fix it and save again.</p>
          {refusal.problems?.length ? <ul className="list-disc ml-5 mt-1">{refusal.problems.map((x, i) => <li key={i}>{x}</li>)}</ul> : null}
        </div>
      )}
      {checkError && <p className="text-sm text-red-700 dark:text-red-300">The check failed: {checkError}</p>}
      {current && (
        <>
          {problems.length > 0 && (
            <div>
              <p className="text-sm font-medium text-red-700 dark:text-red-300">{problems.length === 1 ? 'Fix this to save' : `Fix these ${problems.length} to save`}</p>
              <ul className="mt-1 list-disc pl-5 text-sm text-red-700 dark:text-red-300 space-y-0.5">{problems.map((p, i) => <li key={i}>{p}</li>)}</ul>
            </div>
          )}
          {warnings.length > 0 && (
            <div>
              <p className="text-sm font-medium text-amber-800 dark:text-amber-300">To know (saving is still fine)</p>
              <ul className="mt-1 list-disc pl-5 text-sm text-amber-800 dark:text-amber-300 space-y-0.5">{warnings.map((p, i) => <li key={i}>{p}</li>)}</ul>
            </div>
          )}
          {current.lines.length > 0 && !rec.noSheet && (
            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium text-stone-700 dark:text-zinc-200">For the sheet, after saving</p>
              <ChangeTable tab={current.tab} findRow={current.findRow} moveTo={current.moveTo} lines={current.lines} changes={current.changes} cellsOpen={false}
                onPutBack={part => { if (part === 'cost.amounts') setRateOverride(undefined); if (part === 'food.foods') setWhole(null); setForm(prev => (prev ? putBack(prev, rec.form, part) : prev)); }} />
              <p className="text-xs text-stone-400 dark:text-zinc-500">× puts that part back as it was.</p>
            </div>
          )}
        </>
      )}
    </div>
  );

  const status = !dirty ? <span className="text-stone-500 dark:text-zinc-400">No changes yet</span>
    : checkError ? <span className="text-red-700 dark:text-red-300">The check failed</span>
    : checkOffline && !current ? (offlineProblems.length
      ? <span className="text-red-700 dark:text-red-300">No signal · {offlineProblems[0]}</span>
      : <span className="text-amber-700 dark:text-amber-300">No signal · saves on the phone, checked when sent</span>)
    : checking ? <span className="text-stone-500 dark:text-zinc-400">Checking…</span>
    : problems.length ? <a href="#check" className="text-red-700 dark:text-red-300 underline">{plural(problems.length, 'problem')}: can’t save yet</a>
    : entryMode ? <span className="text-stone-700 dark:text-zinc-200">Ready{current!.kind === 'plan' ? ' · a plan' : ''}{warnings.length ? <a href="#check" className="text-amber-700 dark:text-amber-300 underline"> · {plural(warnings.length, 'note')}</a> : null}</span>
    : <span className="text-stone-700 dark:text-zinc-200">Ready · <a href="#check" className="underline">{plural((current!.changes?.length || current!.lines.length), 'change')}</a>{warnings.length ? <a href="#check" className="text-amber-700 dark:text-amber-300 underline"> · {plural(warnings.length, 'note')}</a> : null}</span>;

  return (
    <div className="flex flex-col flex-1 w-full pb-24">
      {scopeAsk && (
        <ScopeDialog title={scopeAsk === 'save' ? 'Edit recurring event' : 'Delete recurring event'}
          withOne={scopeAsk === 'delete' || (!!repeat && sameSchedule(repeat, scheduleOf(rule)) && repeat.mode === scheduleOf(rule)?.mode)}
          onClose={() => setScopeAsk(null)}
          onPick={sc => { const ask = scopeAsk; setScopeAsk(null); void (ask === 'save' ? saveRepeating(sc) : removeRepeating(sc)); }} />
      )}
      <div className="px-4 pt-6 max-w-6xl mx-auto w-full">
        <button onClick={goBack} className="text-xs text-stone-500 dark:text-zinc-400 hover:text-stone-800 dark:hover:text-zinc-100">← Back</button>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="text-lg font-semibold text-stone-800 dark:text-zinc-100">{mode === 'new' ? 'New' : mode === 'plan' ? 'Plan' : 'Edit record'}</h1>
          {mode === 'edit' && <span className="text-xs text-stone-500 dark:text-zinc-400"><span className="font-mono break-all">{rec.findRow}</span></span>}
          {mode === 'plan' && <span className="text-xs text-stone-500 dark:text-zinc-400">Change anything; a start time that has passed makes it a record. All day stays a plan until Done.</span>}
          {mode === 'plan' && (
            <span className="flex flex-wrap gap-2 mt-1">
              <button onClick={() => planHappened('done')} disabled={saving} className={secondary}>Done as planned</button>
              <button onClick={() => planHappened('onTime')} disabled={saving} className={secondary}>Started as planned</button>
            </span>
          )}
        </div>
      </div>

      <div className="px-3 sm:px-4 py-3 sm:py-4 max-w-6xl mx-auto w-full grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] gap-3 sm:gap-4 items-start">
        <div className="flex flex-col gap-3 sm:gap-4 min-w-0">
          {saveError && (
            <div className="rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950 p-3 text-sm text-red-800 dark:text-red-200">
              <p>{saveError.text}</p>
              {saveError.problems && <ul className="mt-1 list-disc pl-5">{saveError.problems.map((p, i) => <li key={i}>{p}</li>)}</ul>}
              {saveError.conflict && (
                <button onClick={() => { if (window.confirm('Reload the record? Your changes here will be lost.')) setReload(n => n + 1); }} className={`${secondary} mt-2 bg-white dark:bg-zinc-900`}>Reload the record</button>
              )}
            </div>
          )}

          <Section title="Activity" action={!(infoOpen || f.activity.additionalInfo.trim()) && <AddLink onClick={() => setInfoOpen(true)}>+ Additional info</AddLink>}>
            {/* Denser on the Fold 6 outer screen (Hyoje, 9 Nov): pairs share a row everywhere. */}
            {/* relative: the activity suggestions use the whole row, Title included (Hyoje, 10 Nov). */}
            <div className="relative grid grid-cols-[minmax(0,3fr)_minmax(0,7fr)] gap-3">
              <Field label="Activity" note={f.activity.name.trim() ? (category ? category : 'Not in Activities') : undefined}>
                <Text value={f.activity.name} onChange={v => patch('activity', { name: v })} suggest={lookups.activityNames} describe={v => lookups.actCat.get(v)} wideList />
              </Field>
              <Field label="Title"><Text value={f.activity.title} onChange={v => patch('activity', { title: v })} clearable /></Field>
            </div>
            {(infoOpen || f.activity.additionalInfo.trim()) && <Field label="Additional info"><Text value={f.activity.additionalInfo} onChange={v => patch('activity', { additionalInfo: v })} clearable /></Field>}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Cross activity" group>
                <Choice value={f.activity.crossActivity} onChange={v => { setCrossTouched(true); patch('activity', { crossActivity: v }); }} options={ref('activity.crossActivity')} cols={2} />
                {crossHint && <span className="text-[11px] text-stone-400 dark:text-zinc-500">{crossHint}</span>}
              </Field>
              <Field label="Relationship">
                <div aria-readonly data-testid="relationship" className={`${shownCls} text-stone-600 dark:text-zinc-300`}>{relationshipOf(f.people, names)}</div>
              </Field>
            </div>
          </Section>

          <Section title="Time" help={planning
              ? 'A plan: the planned end is when it should end. End is set when it happens.'
              : 'No times = all day. A start time without an end time = still going (an open record).'}
            action={!planning && !plannedOpen && !(f.plannedEnd.date || f.plannedEnd.hour) && !f.end.hour && (entryMode || !f.end.date || !!f.start.hour)
              && <AddLink onClick={openPlanned}>+ Planned end</AddLink>}>
            {point('start')}
            {planning ? point('plannedEnd') : point('end')}
            {!planning && (plannedOpen ? point('plannedEnd') : f.plannedEnd.date || f.plannedEnd.hour ? (
              <div className="flex items-center gap-2 text-sm text-stone-600 dark:text-zinc-300">
                <span>Planned until {f.plannedEnd.date && f.plannedEnd.date !== f.start.date ? `${weekdayText(f.plannedEnd.date)?.slice(0, 3) ?? ''} ${f.plannedEnd.date.slice(8).replace(/^0/, '')} ` : ''}{f.plannedEnd.hour}</span>
                <button type="button" className={addBtn} onClick={openPlanned} aria-label="Change the planned end">✎</button>
                <button type="button" className={addBtn} onClick={clearPlanned} aria-label="Remove the planned end">×</button>
              </div>
            ) : null)}
            {/* Repeat and the Google Calendar tick share a row (8 Dec). */}
            <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
            {/* Repeats, as Google Calendar (24 Nov): New form and plans. */}
            {entryMode && <RepeatField value={repeat} onChange={setRepeat} date={f.start.date} disabled={saving} />}
            {/* A record (25 Nov): made to repeat from its date — it counts as the first; one that
                came from a repeat shows it, changed from its plans. */}
            {mode === 'edit' && !planning && (fromRule
              ? <div className="flex flex-col gap-0.5">
                  <RepeatField value={scheduleOf(fromRule)} onChange={() => {}} date={fromRule.from} disabled />
                  <span className="text-xs text-stone-400 dark:text-zinc-500">From a repeat: change or stop it from one of its plans.</span>
                </div>
              : <RepeatField value={repeat} onChange={setRepeat} date={f.start.date} disabled={saving} />)}
            {/* Google Calendar (§15.9, Hyoje 26 Nov): sent to the chosen calendar — Family for now. */}
            <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-2">
              <CalendarTick value={f.calendar ?? ''} onChange={v => set('calendar', v)} disabled={saving} />
              {/* Notifications (§15.23, Hyoje 14 Dec): per plan, Off unless ticked; only a plan with a time. */}
              {planning && !!f.start.hour && <NotifyChip value={cleanNotify(f.notify)} onChange={v => set('notify', v)} disabled={saving} />}
            </div>
            </div>
            {/* Overlaps (5 Dec, §15.17): what ran at its start, and what started during it. */}
            {/* Always asked: a plan too, for its cross activity (§15.25) — shown only for a record. */}
            <OverlapBlock form={f} selfId={id} value={f.overlap ?? ''} onChange={v => set('overlap', v)}
              others={overlapOthers} onOthers={setOverlapOthers} info={overlapInfo} onInfo={setOverlapInfo} disabled={saving}
              onEndAt={p => set('end', p)} quiet={planning} />

          </Section>

          <Section title={`Place${req('place')}`}>
            {/* Place + Detail in every mode (Hyoje, 17 Nov: the edit form had no Detail box). */}
            <div className="grid grid-cols-[minmax(0,6fr)_minmax(0,4fr)] gap-3">
              <Field label="Place">
                <Text value={splitPlace(f.location.activity)[0]} onChange={v => patch('location', { activity: joinPlace(v, splitPlace(f.location.activity)[1]) })}
                  suggest={placeSuggest} clearable />
              </Field>
              <Field label="Detail">
                <Text value={splitPlace(f.location.activity)[1]} onChange={v => patch('location', { activity: joinPlace(splitPlace(f.location.activity)[0], v) })} clearable />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Online"><Text value={f.location.online} onChange={v => patch('location', { online: v })} suggest={used.online} clearable /></Field>
              <Field label="Someone else’s place"><Text value={f.location.other} onChange={v => patch('location', { other: v })} suggest={used.places} clearable /></Field>
            </div>
          </Section>

          {shown('people') && (
            <Section title={`People${req('people')}`} onRemove={removeBtn('people')} action={<AddLink onClick={() => set('people', withNewGroup(f.people))}>+ Add a group</AddLink>}>
              <PeopleEditor people={f.people} onChange={v => set('people', v)} methods={ref('people.method')} categories={ref('people.category')} names={used.people} />
            </Section>
          )}

          {shown('transport') && (
            <Section title={`Journey${req('transport')}`} onRemove={journeyNeeded ? undefined : removeBtn('transport')}>
              {/* One row each on the phone too (Hyoje, 12 Nov). Return type only for 귀가 to 집, the one
                  case Journeys reads it (6 Dec: no longer also when a record has one); a change to the
                  journey that leaves another case clears it. */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                <Field label="From"><Text value={f.transport.from} onChange={v => patchTrip({ from: v })} suggest={placeSuggest} clearable /></Field>
                <Field label="To"><Text value={f.transport.to} onChange={v => patchTrip({ to: v })} suggest={placeSuggest} clearable /></Field>
              </div>
              {(() => {
                const needReturn = needsReturn(f.transport);
                return (
                  <div className={`grid gap-2.5 sm:gap-3 ${needReturn ? 'grid-cols-3' : 'grid-cols-2'}`}>
                    <Field label="Purpose" group><Choice value={f.transport.purpose} onChange={v => patchTrip({ purpose: v })} options={ref('transport.purpose')} cols={2} /></Field>
                    <Field label="Method" group><Choice value={f.transport.method} onChange={v => patchTrip({ method: v })} options={ref('transport.method')} cols={2} /></Field>
                    {needReturn && <Field label="Return type" group><Choice value={f.transport.returnType} onChange={v => patch('transport', { returnType: v })} options={ref('transport.returnType')} cols={1} maxLen={8} /></Field>}
                  </div>
                );
              })()}
            </Section>
          )}

          {shown('cost') && (
            <Section title={`Cost${req('cost')}`} onRemove={removeBtn('cost')} onReset={resetBtn('cost')}>
              <Field label="Category">
                <PickText value={f.cost.category || f.cost.categoryDetail ? `${f.cost.category}\u0000${f.cost.categoryDetail}` : ''}
                  onChange={v => { const [category = '', categoryDetail = ''] = v ? v.split('\u0000') : []; patch('cost', { category, categoryDetail }); }}
                  options={lookups.costs} placeholder="Type to search, e.g. dinner out" clearable />
              </Field>
              {/* The currency decides which amount is typed (Hyoje, 5 Nov): none → KRW;
                  a currency → the foreign amount, and KRW = foreign × rate. The rate starts
                  from the Exchange rates list (or, for a saved cost, from its own amounts) and
                  may be changed for this record; it is not saved. */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Field label="Currency"><Select value={cur} onChange={setCurrency} options={opts.currencies} empty={`— (${names.baseCurrency})`} /></Field>
                {cur ? (
                  <>
                    <Field label={`Amount (${cur})`}><NumberBox value={f.cost.amountForeign} onChange={v => patch('cost', { currency: cur, amountForeign: v, amountKRW: krw(v, rate) })} /></Field>
                    <Field label={`Rate (${currencySymbol(names.baseCurrency)} per 1 ${cur})`}><NumberBox value={rate} onChange={v => { setRateOverride(v); patch('cost', { amountKRW: krw(f.cost.amountForeign, v) }); }} /></Field>
                    <Field label={`Amount (${names.baseCurrency})`} note="Calculated">
                      <div className={`${shownCls} text-right font-mono text-stone-600 dark:text-zinc-300`}>
                        {f.cost.amountKRW != null && f.cost.amountKRW !== ('' as any) ? formatMoney(Number(f.cost.amountKRW), names.baseCurrency) : '—'}
                      </div>
                    </Field>
                  </>
                ) : (
                  <Field label={`Amount (${names.baseCurrency})`}><NumberBox value={f.cost.amountKRW} onChange={v => patch('cost', { amountKRW: v })} suffix={currencySymbol(names.baseCurrency)} /></Field>
                )}
              </div>
            </Section>
          )}

          {shown('purchase') && (
            <Section title={`Purchases${req('purchase')}`} onRemove={removeBtn('purchase')} onReset={resetBtn('purchase')}
              action={<AddLink onClick={() => set('purchase', [blankItem(), ...f.purchase])}>+ Add an item</AddLink>}>
              <ItemList<FormItem> items={f.purchase} onChange={v => set('purchase', v)} blank={blankItem} noAdd
                render={(x, setX) => (
                  <div className="grid grid-cols-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)] gap-2">
                    <Text value={x.item} onChange={v => setX({ item: v })} suggest={used.purchaseItems} placeholder="Item" className="col-span-2 sm:col-span-1" clearable />
                    <Text value={x.amount} onChange={v => setX({ amount: v })} placeholder="Amount" />
                    <Text value={x.unit} onChange={v => setX({ unit: v })} suggest={used.purchaseUnits} placeholder="Unit" />
                  </div>
                )} />
            </Section>
          )}

          {shown('food') && (
            <Section title={`Food & drink${req('food')}`} onRemove={removeBtn('food')} onReset={resetBtn('food')}>
              {/* Lower (Hyoje, 8 Dec): Type and its two rows of pills on the left (pills as wide as
                  their words); Carbs / Fat / Spicy as three short rows on the right, from the top. */}
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                <div className="flex flex-col gap-1"><span className={subhead}>Type</span>
                  <OnePills value={f.food.type} options={ref('food.type')} onChange={v => patch('food', { type: v })} fit /></div>
                {/* Rows share Type's height (Hyoje, 8 Dec: bottom in line with 음료/간식 · 음주). */}
                <div className="grid grid-cols-[auto_6rem] grid-rows-3 items-stretch gap-x-2 gap-y-1 [&>span]:self-center">
                  {(['carbs', 'fat', 'spiciness'] as const).map(k => (
                    <Fragment key={k}><span className={subhead}>{k === 'carbs' ? 'Carbs' : k === 'fat' ? 'Fat' : 'Spicy'}</span>
                      <OnePills value={f.food[k]} options={ref('nutrient_level')} onChange={v => patch('food', { [k]: v })} cols={Math.max(1, ref('nutrient_level').length)} fill /></Fragment>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  {/* The whole meal's amount with the tick off too (Hyoje, 8 Dec), beside the heading so
                      the tick and the add link keep their places. */}
                  <span className="min-w-0 flex items-baseline gap-2"><span className={subhead}>Foods</span>
                    {!wholeOn && mealTotal && <span className="truncate text-xs text-stone-500 dark:text-zinc-400" data-testid="meal-total">{mealTotal}</span>}</span>
                  <span className="shrink-0 flex items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 text-xs text-stone-600 dark:text-zinc-300 cursor-pointer">
                    <input type="checkbox" checked={wholeOn} onChange={e => toggleWhole(e.target.checked)} className="accent-stone-700 dark:accent-zinc-300" />
                    Whole meal
                  </label>
                  <AddLink onClick={() => addFoodRow('foods')}>+ Add</AddLink>
                  </span>
                </div>
                {whole && (
                  <div className="grid grid-cols-3 gap-2 rounded border border-stone-200 dark:border-zinc-700 p-2">
                    <Field label="Whole meal">
                      <NumberBox value={whole.amount} onChange={v => setWholeMeal({ ...whole, amount: v })} placeholder="Amount" />
                    </Field>
                    <Field label="Unit"><Text value={whole.unit} onChange={v => setWholeMeal({ ...whole, unit: v })} suggest={used.foodUnits} placeholder="Unit" /></Field>
                    {/* The portions' total (Hyoje, 8 Dec; was a note under the amount): red unless 100%. */}
                    <Field label="Portions" note={f.food.foods.length > 1
                      ? <button type="button" onClick={() => setFoods(evenShares(f.food.foods as Portioned[]))} className="text-stone-500 hover:text-stone-800 underline-offset-2 hover:underline dark:text-zinc-400 dark:hover:text-zinc-100">Even</button>
                      : undefined}>
                      <div data-testid="portion-total" title={Math.abs(portionSum - 100) < 0.05 ? undefined : 'Each food gets its share of this total'}
                        className={`${shownCls} text-right font-mono ${f.food.foods.length && Math.abs(portionSum - 100) >= 0.05 ? 'text-red-700 dark:text-red-400 border-red-300 dark:border-red-700' : 'text-stone-600 dark:text-zinc-300'}`}>
                        {f.food.foods.length ? `${round1(portionSum)}%` : '—'}
                      </div>
                    </Field>
                  </div>
                )}
                {foodRows('foods')}
              </div>
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2"><span className={subhead}>Drinks</span><AddLink onClick={() => addFoodRow('drinks')}>+ Add</AddLink></div>
                {foodRows('drinks')}
              </div>
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2"><span className={subhead}>Alcohol</span><AddLink onClick={() => patch('food', { alcohols: [blankAlcohol(), ...f.food.alcohols] })}>+ Add</AddLink></div>
                <ItemList<FormAlcohol> items={f.food.alcohols} onChange={v => patch('food', { alcohols: v })} blank={blankAlcohol} noAdd
                  render={(x, setX) => (
                    <div className="flex flex-col gap-2">
                      <div className="flex gap-1.5">
                        <div className="flex-1 min-w-0"><PickText value={x.item} onChange={v => setX({ item: v, unit: lookups.alcoholUnits(v).includes(x.unit) ? x.unit : '' })} options={lookups.alcoholItems.map(a => ({ value: a }))} placeholder="Alcohol" /></div>
                        <Text value={x.amount} onChange={v => setX({ amount: v })} placeholder="Amt" className={amtW} />
                        <div className={selectW}><Select value={x.unit} onChange={v => setX({ unit: v })} options={lookups.alcoholUnits(x.item)} empty="Unit" /></div>
                      </div>
                      <NoteBox value={x.note} onChange={v => setX({ note: v })} />
                    </div>
                  )} />
              </div>
            </Section>
          )}

          {shown('exercise') && (
            <Section title={`Exercise${req('exercise')}`} onRemove={removeBtn('exercise')} onReset={resetBtn('exercise')}
              action={<AddLink onClick={() => set('exercise', [blankExercise(), ...f.exercise])}>+ Add an exercise</AddLink>}>
              <ItemList<FormExercise> items={f.exercise} onChange={v => set('exercise', v)} blank={blankExercise} noAdd
                render={(x, setX) => (
                  <div className="grid grid-cols-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)] gap-2">
                    <Text value={x.item} onChange={v => setX({ item: v })} suggest={used.exerciseItems} placeholder="Exercise" className="col-span-2 sm:col-span-1" />
                    <NumberBox value={x.amount} onChange={v => setX({ amount: v })} placeholder="Amount" />
                    <Text value={x.unit} onChange={v => setX({ unit: v })} suggest={used.exerciseUnits} placeholder="Unit" />
                    <NumberBox value={x.loadKg} onChange={v => setX({ loadKg: v })} placeholder="Load" suffix="kg" />
                    <Text value={x.setStyle} onChange={v => setX({ setStyle: v })} suggest={used.setStyles} placeholder="Set style" className="sm:col-span-2" />
                  </div>
                )} />
            </Section>
          )}

          {shown('body') && (
            <Section title={`Body${req('body')}`} onRemove={removeBtn('body')} onReset={resetBtn('body')}>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {/* The scale gives weight, muscle mass and body fat %; body fat (kg) is
                    weight × % (Hyoje, 7 Nov). A saved value stays until weight or % change. */}
                <Field label="Weight"><NumberBox value={f.body.weight} onChange={v => patch('body', { weight: v, bodyFat: fatKg(v, f.body.bodyFatPercent) })} suffix="kg" /></Field>
                <Field label="Muscle mass"><NumberBox value={f.body.muscleMass} onChange={v => patch('body', { muscleMass: v })} suffix="kg" /></Field>
                <Field label="Body fat"><NumberBox value={f.body.bodyFatPercent} onChange={v => patch('body', { bodyFatPercent: v, bodyFat: fatKg(f.body.weight, v) })} suffix="%" /></Field>
                <Field label="Body fat" note="Calculated">
                  <div className={`${shownCls} text-right font-mono text-stone-600 dark:text-zinc-300`}>
                    {f.body.bodyFat != null && (f.body.bodyFat as any) !== '' ? `${f.body.bodyFat} kg` : '—'}
                  </div>
                </Field>
              </div>
            </Section>
          )}

          {shown('sleep') && (
            <Section title={`Sleep${req('sleep')}`} onRemove={removeBtn('sleep')} onReset={resetBtn('sleep')}>
              {/* Pills (Hyoje, 17 Nov: it is always 나쁨, 보통 or 좋음); the values used before,
                  worst to best; more than six → the picker. */}
              <Field label="Quality"><Choice value={f.sleep.quality} options={sleepOptions(used.sleep, names.sleepQuality)} onChange={v => patch('sleep', { quality: v })} /></Field>
            </Section>
          )}

          {shown('bowel') && (
            <Section title={`Bowel${req('bowel')}`} onRemove={removeBtn('bowel')} onReset={resetBtn('bowel')}>
              <div className="flex flex-col gap-1"><span className={subhead}>Amount</span>
                {/* pills like Quality, but one choice (a tap on the chosen one clears it) */}
                <ToggleChips values={f.bowel.amount ? [f.bowel.amount] : []} options={opts.bowel.amount}
                  onChange={v => patch('bowel', { amount: v.filter(x => x !== f.bowel.amount)[0] ?? '' })} /></div>
              <div className="flex flex-col gap-1"><span className={subhead}>Quality</span>
                <ToggleChips values={f.bowel.quality} onChange={v => patch('bowel', { quality: v })}
                  options={bowelMore ? opts.bowel.quality : opts.bowel.quality.filter(o => !names.bowelFolded.includes(o) || f.bowel.quality.includes(o))} /></div>
              <div className="flex flex-col gap-1"><span className={subhead}>Characteristics</span>
                <ToggleChips values={f.bowel.characteristics} onChange={v => patch('bowel', { characteristics: v })}
                  options={bowelMore ? opts.bowel.characteristics : opts.bowel.characteristics.filter(o => !names.bowelFolded.includes(o) || f.bowel.characteristics.includes(o))} /></div>
              {!bowelMore && [...opts.bowel.quality, ...opts.bowel.characteristics].some(o => names.bowelFolded.includes(o) && !f.bowel.characteristics.includes(o) && !f.bowel.quality.includes(o)) && (
                <div><button type="button" className="text-xs text-stone-500 dark:text-zinc-400 underline" onClick={() => setBowelMore(true)}>More</button></div>
              )}
            </Section>
          )}

          {shown('golf') && (
            <Section title={`Golf${req('golf')}`} onRemove={removeBtn('golf')} onReset={resetBtn('golf')}>
              <div className="grid grid-cols-3 gap-3">
                <Field label="Score"><NumberBox value={f.golf.score} onChange={v => patch('golf', { score: v })} /></Field>
                <Field label="Approach"><NumberBox value={f.golf.approach} onChange={v => patch('golf', { approach: v })} /></Field>
                <Field label="Putts"><NumberBox value={f.golf.putts} onChange={v => patch('golf', { putts: v })} /></Field>
              </div>
            </Section>
          )}

          {shown('reading') && (
            <Section title={`Reading${req('reading')}`} onRemove={removeBtn('reading')}>
              <Field label="Book title"><Text value={f.reading.title} onChange={v => patch('reading', { title: v })} /></Field>
            </Section>
          )}

          {shown('movie') && (
            <Section title={`Movie${req('movie')}`} onRemove={removeBtn('movie')}>
              <Field label="Movie title"><Text value={f.movie.title} onChange={v => patch('movie', { title: v })} /></Field>
            </Section>
          )}

          {shown('travel') && (
            <Section title={`Travel${req('travel')}`} onRemove={removeBtn('travel')}>
              <Row>
                <Field label="City"><Text value={f.travel.city} onChange={v => patch('travel', { city: v })} suggest={used.cities} /></Field>
                <Field label="Theme"><Text value={f.travel.theme} onChange={v => patch('travel', { theme: v })} suggest={used.themes} /></Field>
              </Row>
            </Section>
          )}

          {shown('income') && (
            <Section title={`Income${req('income')}`} onRemove={removeBtn('income')} onReset={resetBtn('income')}>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Before tax"><NumberBox value={f.income.gross} onChange={v => patch('income', { gross: v })} suffix={currencySymbol(names.baseCurrency)} /></Field>
                <Field label="After tax"><NumberBox value={f.income.net} onChange={v => patch('income', { net: v })} suffix={currencySymbol(names.baseCurrency)} /></Field>
              </div>
            </Section>
          )}

          {hidden.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-stone-500 dark:text-zinc-400 mr-1">Add a section:</span>
              {hidden.map(o => (
                <button key={o.key} type="button" onClick={() => { setAdded(s => new Set(s).add(o.key)); setRemoved(s => { const n = new Set(s); n.delete(o.key); return n; }); }} className={addBtn}>+ {o.title}</button>
              ))}
            </div>
          )}

          {/* Folded (Hyoje, 22 Nov); the first line shows while folded. */}
          <Section title="Notes" onReset={resetBtn('notes')} folded summary={f.notes.split('\n')[0].trim()}>
            <textarea value={f.notes} onChange={e => set('notes', e.target.value)} rows={3} className={`${inputCls} resize-y`} />
          </Section>

          {mode === 'new' && PRESETS_ON && (
            <div className="flex flex-col gap-2">
              {!presetBox ? (
                <div><button type="button" className={addBtn} onClick={() => setPresetBox({ name: f.activity.title.trim() || f.activity.name.trim(), kind: f.end.date ? 'length' : 'open', minutes: '', error: '', saved: false })}>Save as preset…</button></div>
              ) : presetBox.saved ? (
                <p className="text-sm text-stone-600 dark:text-zinc-300">Preset “{presetBox.name}” saved: it is on the home screen now. (This entry is not saved yet.)</p>
              ) : (
                <Section title="Save as preset">
                  <p className="text-xs text-stone-500 dark:text-zinc-400">Keeps the activity and everything filled in here, but not the times. A tap on the home screen opens this form filled in.</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <Field label="Name"><Text value={presetBox.name} onChange={v => setPresetBox({ ...presetBox, name: v, error: '' })} /></Field>
                    <Field label="Time">
                      <Select value={presetBox.kind} onChange={v => setPresetBox({ ...presetBox, kind: (v || 'length') as any, error: '' })}
                        options={[{ value: 'open', label: 'Starts now, stays open' }, { value: 'moment', label: 'A moment (start = end)' }, { value: 'length', label: 'Now, for a usual length' }]} />
                    </Field>
                    {presetBox.kind === 'length' && <Field label="Usual length"><Text value={presetBox.minutes} onChange={v => setPresetBox({ ...presetBox, minutes: v, error: '' })} placeholder="minutes" /></Field>}
                  </div>
                  {presetBox.error && <p className="text-sm text-red-700 dark:text-red-300">{presetBox.error}</p>}
                  <div className="flex gap-2">
                    <button type="button" className={primary} onClick={async () => {
                      const r = await fetch('/api/entry/presets', { method: 'POST', headers: { 'Content-Type': 'application/json' },
                        body: formJson({ name: presetBox.name, form: f, time: { kind: presetBox.kind, minutes: presetBox.minutes } }) });
                      const b = await r.json().catch(() => ({}));
                      setPresetBox(r.ok ? { ...presetBox, saved: true } : { ...presetBox, error: b.error ?? `HTTP ${r.status}` });
                    }}>Save preset</button>
                    <button type="button" className={secondary} onClick={() => setPresetBox(null)}>Cancel</button>
                  </div>
                </Section>
              )}
            </div>
          )}

          {mode !== 'new' && (
            <div className="flex justify-end">
              <button onClick={() => remove()} disabled={saving} className={danger}>{mode === 'plan' ? 'Delete this plan' : 'Delete this record'}</button>
            </div>
          )}
        </div>

        <div className="lg:sticky lg:top-[calc(var(--top-bar,0px)+1rem)]">{checkPanel}</div>
      </div>

      {/* Save bar */}
      <div className="fixed bottom-0 inset-x-0 z-40 border-t border-stone-200 dark:border-zinc-700 bg-white/95 dark:bg-zinc-900/95 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 py-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          {/* the status gets a line of its own on a narrow phone, above the three buttons */}
          <div className="basis-full sm:basis-auto sm:flex-1 min-w-0 text-sm truncate">{status}</div>
          <span className="flex-1 sm:hidden" />
          <button onClick={goBack} className={secondary}>Cancel</button>
          {/* Not for a start still to come (17 Nov): it is going back to Coming up. */}
          {!planning && <button onClick={endNowAndSave} disabled={saving} className={secondary} title="Set the end to now and save">End now</button>}
          <button onClick={() => save()} disabled={!canSave} className={primary}>{saving ? 'Saving…' : (entryMode && current?.kind === 'plan') || (!entryMode && planning) ? 'Save plan' : 'Save'}</button>
        </div>
      </div>
    </div>
  );
}

/** Notifications (§15.23): a small chip ("🔔 Off" … "🔔 Start · 10 min") opening two ticks. */
function NotifyChip({ value, onChange, disabled }: { value: NotifyKey; onChange: (v: NotifyKey) => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);
  const on = value !== '';
  const tick = (k: 'start' | 'before', v: boolean) =>
    onChange(notifyOf(k === 'start' ? v : wants(value, 'start'), k === 'before' ? v : wants(value, 'before')));
  return (
    <div ref={box} className="relative">
      <button type="button" data-testid="notify-chip" disabled={disabled} onClick={() => setOpen(o => !o)} aria-expanded={open}
        className={`rounded-full border px-2 py-0.5 text-xs ${on ? 'border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300' : 'border-stone-300 dark:border-zinc-600 text-stone-500 dark:text-zinc-400'} disabled:opacity-50`}>
        🔔 {notifyLabel(value)}
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-1 flex flex-col gap-1.5 rounded border border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-2 shadow-md text-sm text-stone-700 dark:text-zinc-200 whitespace-nowrap">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" className="accent-blue-600" checked={wants(value, 'start')} onChange={e => tick('start', e.target.checked)} /> At the start
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" className="accent-blue-600" checked={wants(value, 'before')} onChange={e => tick('before', e.target.checked)} /> 10 minutes before
          </label>
        </div>
      )}
    </div>
  );
}

/** Google Calendar (§15.9): the tick, and which calendar (one name while there is only Family). */
function CalendarTick({ value, onChange, disabled }: { value: string; onChange: (v: string) => void; disabled?: boolean }) {
  return (
    <div className={`flex flex-wrap items-center gap-2 text-sm text-stone-700 dark:text-zinc-200 ${disabled ? 'opacity-50' : ''}`}>
      <label className="inline-flex items-center gap-2 cursor-pointer">
        <input type="checkbox" data-testid="gcal-tick" disabled={disabled} checked={!!value}
          onChange={e => onChange(e.target.checked ? (value || DEFAULT_CALENDAR) : '')} className="accent-blue-600" />
        Google Calendar
      </label>
      {!!value && (CALENDARS.length === 1
        ? <span className="text-stone-500 dark:text-zinc-400">· {calendarLabel(value)}</span>
        : <select value={value} disabled={disabled} onChange={e => onChange(e.target.value)}
            className="rounded border border-stone-300 dark:border-zinc-600 bg-white dark:bg-zinc-900 px-1.5 py-0.5 text-sm">
            {CALENDARS.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
          </select>)}
    </div>
  );
}
