// Names the code looks for (Hyoje, 29 Nov – 2 Dec 2026): a per-user setting, so the same
// logic works on English demo data. Pure: no database (names-db.ts loads them).
//
// Each entry is a ROLE: "which activity is sleep", not the word 수면. The defaults are
// Hyoje's own names, so nothing changes for him while nothing is saved; another user
// (the demo) saves its own. A saved value replaces its default as a whole (a list too).
// The settings page and the rename link come later (step 4); until then nothing writes.

export interface Names {
  // ── Activities and categories ──
  /** Sleep and Insights stats; Today's sleep row */
  sleep: { category: string; name: string };
  /** Bowel */
  bowel: { category: string; name: string };
  /** Exercise (its records carry the exercise items) */
  exerciseCategory: string;
  /** Transport and Journeys; the form's journey section */
  transportCategory: string;
  /** Time Use: running in the background — others take that time in full */
  backgroundWork: string[];
  /** Time Use: its name for time when only background work runs */
  routineWork: string;
  /** Time Use: categories / activities split by every cross activity */
  mealWords: string[];
  /** Time Use: categories that aren't time spent */
  notTimeCategories: string[];
  /** The Calendar's reading row */
  readingRows: string[];
  /** A name ending in this is a long period (Time Use leaves it out) */
  periodSuffix: string;
  /** The cross activity when none is chosen */
  defaultCross: string;
  /** Activities hidden on the Calendar and left out of Time Use until the user saves their
   *  own list on /admin/calendar-settings (Hidden activities) */
  hiddenByDefault: string[];
  /** The form's unit for a meal's whole amount when its foods have none (servings) */
  servingUnit: string;

  // ── Quiet rows (Calendar) and Time Use ──
  /** The Calendar's quiet work row */
  quietWork: string;
  /** A drink alone at one of the quiet places: a quiet row, and left out of Time Use */
  quietDrink: string;
  quietPlaces: string[];

  // ── Places ──
  /** Journeys: where 귀가 trips end */
  home: string;

  // ── Fixed values ──
  /** Relationship, worked out from People: no one / with someone / someone else's doing */
  relationship: { alone: string; together: string; others: string };
  /** The People method that makes a record someone else's doing */
  othersMethod: string;
  /** Meal types (Diet's breakfast rule; Drinking's occasions) */
  meals: { breakfast: string; lunch: string; dinner: string };
  /** Journey purposes */
  purpose: { commute: string; home: string };
  /** Transport methods with a speed check, and flights */
  method: { walk: string; train: string; flight: string };
  /** Return types of a trip home */
  returnType: { work: string; workMeal: string; workErrand: string; dinner: string; social: string };
  /** The golf cross activity (Journeys leaves golf out of after-dinner trips) */
  golf: string;
  /** (17 Dec) Now: the cross activities shown in a soft colour, to spot a wrong one at a
   *  glance; any other (the usual one) stays plain */
  crossGreen: string[];
  crossAmber: string[];
  crossBlue: string[];
  /** Sleep quality */
  sleepQuality: { good: string; ok: string; bad: string };
  /** Bowel: how it went, easiest first */
  bowelHow: string[];
  /** Bowel: quality, hardest first */
  bowelQuality: string[];
  /** Bowel values the form keeps folded until asked for */
  bowelFolded: string[];
  /** Exercise: the set style meaning a day total with no set split */
  exerciseDayTotal: string;
  /** A stand-in person ("and others"), never counted as a person */
  placeholderPerson: string;
  /** The word for a value not given (a people group with no relation, a record with no
   *  category) — the same as the real 'other' value where there is one, so they share a bucket */
  other: string;
  /** Diet: a drink whose ingredients include any of these is caffeine (exact names) */
  caffeineWords: string[];
  /** Spiciness levels (the nutrient-level list) Diet counts by */
  spiciness: { high: string; medium: string; low: string };
  /** The currency a new cost starts in */
  homeCurrency: string;
  /** (10 Dec) The currency costs are stored and added up in (cost.amountKRW holds it); the
   *  exchange rates are this currency per unit. Changing it converts nothing. */
  baseCurrency: string;
  /** Place words meaning "no place" (Google Calendar leaves them out); any case */
  noPlaceWords: string[];
}

export const DEFAULT_NAMES: Names = {
  sleep: { category: '생리', name: '수면' },
  bowel: { category: '생리', name: '대변' },
  exerciseCategory: '운동',
  transportCategory: '이동',
  backgroundWork: ['평일 업무', '휴일 근무'],
  routineWork: '일상 업무',
  mealWords: ['식사', '음료', '음주', '간식'],
  notTimeCategories: ['기록', '기념'],
  readingRows: ['독서(기간)', '공부(기간)'],
  periodSuffix: '(기간)',
  defaultCross: '평시',
  hiddenByDefault: ['정식 운동', '약식 운동'],
  servingUnit: '인분',
  quietWork: '평일 업무',
  quietDrink: '음료',
  quietPlaces: ['집', '회사', '사이트', '2단지'],
  home: '집',
  relationship: { alone: '혼자', together: '함께', others: '타인' },
  othersMethod: '타인',
  meals: { breakfast: '아침', lunch: '점심', dinner: '저녁' },
  purpose: { commute: '출근', home: '귀가' },
  method: { walk: '도보', train: '기차', flight: '비행기' },
  returnType: {
    work: '근무 후 귀가', workMeal: '퇴근길 식사 후 귀가', workErrand: '퇴근길 볼일 후 귀가',
    dinner: '업무회식 후 귀가', social: '친목모임 후 귀가',
  },
  golf: '골프',
  crossGreen: ['골프'],
  crossAmber: ['업무'],
  crossBlue: ['여행', '출장'],
  sleepQuality: { good: '좋음', ok: '보통', bad: '나쁨' },
  bowelHow: ['편하게', '급하게', '힘들게'],
  bowelQuality: ['토끼똥', '딱딱함', '푸석함', '가늠', '좋음', '보통', '무름', '묽음', '설사'],
  bowelFolded: ['길에서', '바지에'],
  exerciseDayTotal: '총',
  placeholderPerson: '등',
  other: '기타',
  caffeineWords: ['커피', '카페인'],
  spiciness: { high: 'H', medium: 'M', low: 'L' },
  homeCurrency: 'GBP',
  baseCurrency: 'KRW',
  noPlaceWords: ['na', 'n/a'],
};

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Saved values over the defaults. A value of the wrong shape is ignored (the default stays);
 *  an object role takes each saved field that is a non-empty string. */
export function mergeNames(saved: unknown): Names {
  const out: any = structuredClone(DEFAULT_NAMES);
  if (!isObj(saved)) return out;
  for (const [k, def] of Object.entries(DEFAULT_NAMES)) {
    const v = saved[k];
    if (v == null) continue;
    if (typeof def === 'string') {
      if (typeof v === 'string' && v.trim()) out[k] = v.trim();
    } else if (Array.isArray(def)) {
      if (Array.isArray(v)) out[k] = v.map(x => String(x ?? '').trim()).filter(Boolean);
    } else if (isObj(v)) {
      for (const f of Object.keys(def)) {
        const x = v[f];
        if (typeof x === 'string' && x.trim()) out[k][f] = x.trim();
      }
    }
  }
  return out;
}

// ── The roles, for the Names page (/admin/names) and the rename link (step 4, 4 Dec) ──
//
// `source` says which list a value comes from: the page offers that list, a save refuses a
// value not in it, and a rename / merge in that list moves the value here too. 'free' = a
// label of the user's own, not data (no list, never moved by a rename).

export type NameSource =
  | 'activity' | 'category' | 'activityOrCategory' | 'place' | 'person' | 'currency'
  | 'ingredient' | 'foodUnit' | 'setStyle' | 'sleepQuality' | 'bowelQuality' | 'bowelCharacteristic' | 'bowelAny'
  | `ref:${string}` | 'free';

export interface RoleDef {
  key: keyof Names;
  group: 'Activities' | 'Calendar & Time Use' | 'Places' | 'Fixed values' | 'Sleep & Bowel' | 'Words';
  label: string;
  usedBy: string;
  source: NameSource;
  /** for an object role: its fields and their labels, in order */
  fields?: { key: string; label: string }[];
  /** a list: the order matters (dragged), or not */
  ordered?: boolean;
  note?: string;
}

export const ROLES: RoleDef[] = [
  { key: 'sleep', group: 'Activities', label: 'Sleep activity', usedBy: 'Sleep, Today, Time Use', source: 'activity' },
  { key: 'bowel', group: 'Activities', label: 'Bowel activity', usedBy: 'Bowel', source: 'activity' },
  { key: 'exerciseCategory', group: 'Activities', label: 'Exercise category', usedBy: 'Exercise', source: 'category' },
  { key: 'transportCategory', group: 'Activities', label: 'Transport category', usedBy: 'Journeys, the form’s journey section', source: 'category' },
  { key: 'backgroundWork', group: 'Activities', label: 'Background work', usedBy: 'Time Use (others running take that time)', source: 'activity' },
  { key: 'mealWords', group: 'Activities', label: 'Meals and drinks', usedBy: 'Time Use (split by cross activity)', source: 'activityOrCategory' },
  { key: 'notTimeCategories', group: 'Activities', label: 'Categories that aren’t time', usedBy: 'Time Use', source: 'category' },
  { key: 'readingRows', group: 'Activities', label: 'Reading rows', usedBy: 'the Calendar’s reading bars', source: 'activity' },
  { key: 'periodSuffix', group: 'Activities', label: 'Long-period ending', usedBy: 'Time Use leaves these names out', source: 'free' },
  { key: 'defaultCross', group: 'Activities', label: 'Default cross activity', usedBy: 'a new record', source: 'ref:activity.crossActivity' },
  { key: 'quietWork', group: 'Calendar & Time Use', label: 'Quiet work row', usedBy: 'the Calendar’s Hide', source: 'activity' },
  { key: 'quietDrink', group: 'Calendar & Time Use', label: 'Quiet drink row', usedBy: 'the Calendar’s Hide, Time Use', source: 'activity' },
  { key: 'quietPlaces', group: 'Calendar & Time Use', label: 'Quiet drink places', usedBy: 'the Calendar’s Hide, Time Use', source: 'place' },
  { key: 'routineWork', group: 'Calendar & Time Use', label: 'Routine work label', usedBy: 'Time Use (time when only work runs)', source: 'free' },
  { key: 'hiddenByDefault', group: 'Calendar & Time Use', label: 'Starting hidden activities', usedBy: 'the Calendar, Time Use', source: 'activity',
    note: 'Only used until Hidden activities is saved in Calendar settings.' },
  { key: 'home', group: 'Places', label: 'Home', usedBy: 'Journeys, the return-type rule', source: 'place' },
  { key: 'noPlaceWords', group: 'Places', label: '“No place” words', usedBy: 'Google Calendar (no location)', source: 'free' },
  { key: 'relationship', group: 'Fixed values', label: 'Relationship', usedBy: 'worked out from People; Diet, Drinking, Interactions, Time Use', source: 'ref:activity.relationship',
    fields: [{ key: 'alone', label: 'Alone' }, { key: 'together', label: 'With someone' }, { key: 'others', label: 'Someone else’s' }] },
  { key: 'othersMethod', group: 'Fixed values', label: 'People method for someone else’s', usedBy: 'Relationship', source: 'ref:people.method' },
  { key: 'meals', group: 'Fixed values', label: 'Meal types', usedBy: 'Diet (breakfast rule), Drinking (occasions)', source: 'ref:food.type',
    fields: [{ key: 'breakfast', label: 'Breakfast' }, { key: 'lunch', label: 'Lunch' }, { key: 'dinner', label: 'Dinner' }] },
  { key: 'purpose', group: 'Fixed values', label: 'Journey purposes', usedBy: 'Journeys, the return-type rule', source: 'ref:transport.purpose',
    fields: [{ key: 'commute', label: 'To work' }, { key: 'home', label: 'Home' }] },
  { key: 'method', group: 'Fixed values', label: 'Transport methods', usedBy: 'Journeys (speed check, flights)', source: 'ref:transport.method',
    fields: [{ key: 'walk', label: 'Walking' }, { key: 'train', label: 'Train' }, { key: 'flight', label: 'Flight' }] },
  { key: 'returnType', group: 'Fixed values', label: 'Return types', usedBy: 'Journeys (getting home)', source: 'ref:transport.returnType',
    fields: [{ key: 'work', label: 'From work' }, { key: 'workMeal', label: 'Meal on the way' }, { key: 'workErrand', label: 'Errand on the way' },
      { key: 'dinner', label: 'After a work dinner' }, { key: 'social', label: 'After friends' }] },
  { key: 'golf', group: 'Fixed values', label: 'Golf cross activity', usedBy: 'Journeys (left out of the dinner groups)', source: 'ref:activity.crossActivity' },
  { key: 'crossGreen', group: 'Fixed values', label: 'Cross activities in green', usedBy: 'Now', source: 'ref:activity.crossActivity',
    note: 'The default cross activity stays plain; any other in none of the three lists is violet.' },
  { key: 'crossAmber', group: 'Fixed values', label: 'Cross activities in amber', usedBy: 'Now', source: 'ref:activity.crossActivity' },
  { key: 'crossBlue', group: 'Fixed values', label: 'Cross activities in blue', usedBy: 'Now', source: 'ref:activity.crossActivity' },
  { key: 'spiciness', group: 'Fixed values', label: 'Spiciness levels', usedBy: 'Diet', source: 'ref:nutrient_level',
    fields: [{ key: 'high', label: 'High' }, { key: 'medium', label: 'Medium' }, { key: 'low', label: 'Low' }] },
  { key: 'homeCurrency', group: 'Fixed values', label: 'Home currency', usedBy: 'the form (a new cost)', source: 'currency' },
  { key: 'baseCurrency', group: 'Fixed values', label: 'Base currency', usedBy: 'costs are stored and added up in it; Spending, the form, the detail pane (changing it converts nothing)', source: 'currency' },
  { key: 'sleepQuality', group: 'Sleep & Bowel', label: 'Sleep quality', usedBy: 'Sleep, the form’s pills', source: 'sleepQuality',
    fields: [{ key: 'good', label: 'Good' }, { key: 'ok', label: 'OK' }, { key: 'bad', label: 'Bad' }] },
  { key: 'bowelHow', group: 'Sleep & Bowel', label: 'How it went (easiest first)', usedBy: 'Bowel', source: 'bowelCharacteristic', ordered: true },
  { key: 'bowelQuality', group: 'Sleep & Bowel', label: 'Bowel quality (hardest first)', usedBy: 'Bowel (order and colours)', source: 'bowelQuality', ordered: true },
  { key: 'bowelFolded', group: 'Sleep & Bowel', label: 'Bowel values kept folded', usedBy: 'the form', source: 'bowelAny' },
  { key: 'caffeineWords', group: 'Words', label: 'Caffeine ingredients', usedBy: 'Diet', source: 'ingredient' },
  { key: 'placeholderPerson', group: 'Words', label: 'Stand-in person', usedBy: 'never counted as a person', source: 'person' },
  { key: 'other', group: 'Words', label: '“Not given” word', usedBy: 'Insights (a missing value’s bucket)', source: 'free' },
  { key: 'servingUnit', group: 'Words', label: 'Serving unit', usedBy: 'the form, Diet', source: 'foodUnit' },
  { key: 'exerciseDayTotal', group: 'Words', label: 'Exercise day-total mark', usedBy: 'Exercise (not a set)', source: 'setStyle' },
];

/** The values a role holds (a pair role — sleep, bowel — is its activity name). */
export function roleValues(def: RoleDef, v: unknown): string[] {
  if (typeof v === 'string') return [v];
  if (Array.isArray(v)) return v.map(String);
  if (v && typeof v === 'object') {
    if (def.key === 'sleep' || def.key === 'bowel') return [String((v as any).name ?? '')];
    return Object.values(v as Record<string, unknown>).map(String);
  }
  return [];
}

/** Whether a rename in list `src` touches a role of source `role`. */
export function sourceMatches(role: NameSource, src: NameSource): boolean {
  if (role === src) return true;
  if (role === 'activityOrCategory') return src === 'activity' || src === 'category';
  if (role === 'bowelAny') return src === 'bowelQuality' || src === 'bowelCharacteristic';
  return false;
}

/** A role's value with `from` replaced by `to` (list items, object fields; a pair role's
 *  activity — its category comes along when given). Null when nothing changes. */
export function renamedValue(def: RoleDef, v: unknown, from: string, to: string, toCategory?: string): unknown | null {
  if (typeof v === 'string') return v === from ? to : null;
  if (Array.isArray(v)) {
    if (!v.includes(from)) return null;
    const out = v.map(x => (x === from ? to : x));
    return out.filter((x, i) => out.indexOf(x) === i);     // a merge into a value already listed
  }
  if (v && typeof v === 'object') {
    if (def.key === 'sleep' || def.key === 'bowel') {
      const p = v as { category: string; name: string };
      return p.name === from ? { category: toCategory ?? p.category, name: to } : null;
    }
    const o = v as Record<string, string>;
    if (!Object.values(o).includes(from)) return null;
    return Object.fromEntries(Object.entries(o).map(([k, x]) => [k, x === from ? to : x]));
  }
  return null;
}
