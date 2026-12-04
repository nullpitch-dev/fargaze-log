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
  sleepQuality: { good: '좋음', ok: '보통', bad: '나쁨' },
  bowelHow: ['편하게', '급하게', '힘들게'],
  bowelQuality: ['토끼똥', '딱딱함', '푸석함', '가늠', '좋음', '보통', '무름', '묽음', '설사'],
  bowelFolded: ['길에서', '바지에'],
  exerciseDayTotal: '총',
  placeholderPerson: '등',
  other: '기타',
  caffeineWords: ['커피', '카페인'],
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
