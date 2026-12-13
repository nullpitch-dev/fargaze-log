// One demo day → its records, as forms (Design §15.22). Pure: no database, no clock.
//
// A day's records come only from its date (its own random streams), so the same date
// always gives the same records and IDs. The stories of the living doc are rules by date
// (stories.ts); the routines below follow real weekdays, UK school holidays and trips.
//
// The night's sleep belongs to the day it starts. Wake times come from wakeOf(date), which
// both the evening before and the morning itself call, so they always agree.

import type { RecordForm } from '@/lib/records/form';
import { addDays, daysBetween, demoId, offsetOn, rngFor, weekdayOf, type Rng } from './seed';
import { BREAKFASTS, COLLEAGUES, DINNERS, FAMILY, FRIENDS, LUNCHES, PARENTS, SNACKS, zoneCode, type Dish } from './cast';
import { afterRedEye, coffeeRule, inGymPhase, injured, runDistanceKm, schoolHoliday, tripOn, weightOn, christmasBreak, type Trip } from './stories';

export interface DemoRecord { id: string; form: RecordForm }

// ── Forms ────────────────────────────────────────────────────────────────────

type Spec = {
  name: string; title?: string; cross?: string;
  start: [string, number, string];          // date, minutes from that date's midnight (may pass 1440), IANA zone
  end?: [string, number, string] | null;    // null = all day / open
  place?: string; other?: string;
  people?: { method: string; category: string; target: string }[];
  cost?: { amount: number; category: string; detail: string; currency?: string; foreign?: number };
  food?: Partial<RecordForm['food']>;
  transport?: Partial<RecordForm['transport']>;
  bowel?: Partial<RecordForm['bowel']>;
  weight?: number;
  sleep?: string;
  exercise?: RecordForm['exercise'];
  overlap?: string;
  notes?: string;
  allDay?: boolean;
};

const hm = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
function point(date: string, minutes: number, iana: string) {
  const days = Math.floor(minutes / 1440);
  const d = addDays(date, days);
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return { date: d, hour: hm(m), timezone: zoneCode(iana, offsetOn(iana, d, hm(m))) };
}

export function form(x: Spec): RecordForm {
  const none = { date: '', hour: '', timezone: '' };
  const s = x.allDay ? { date: x.start[0], hour: '', timezone: zoneCode(x.start[2], offsetOn(x.start[2], x.start[0])) } : point(...x.start);
  const e = x.allDay ? { ...s } : x.end ? point(...x.end) : none;
  return {
    activity: { name: x.name, title: x.title ?? '', additionalInfo: '', crossActivity: x.cross ?? 'Normal', relationship: '' },
    start: s, end: e, plannedEnd: none,
    location: { activity: x.place ?? '', online: '', other: x.other ?? '' },
    cost: x.cost
      ? { amountKRW: Math.round(x.cost.amount * 100) / 100, amountForeign: x.cost.foreign ?? null, currency: x.cost.currency ?? '', categoryDetail: x.cost.detail, category: x.cost.category }
      : { amountKRW: null, amountForeign: null, currency: '', categoryDetail: '', category: '' },
    purchase: [],
    food: { type: '', carbs: '', fat: '', spiciness: '', drinks: [], foods: [], alcohols: [], ...(x.food ?? {}) },
    people: x.people ?? [],
    transport: { from: '', to: '', purpose: '', method: '', returnType: '', ...(x.transport ?? {}) },
    bowel: { amount: '', quality: [], characteristics: [], ...(x.bowel ?? {}) },
    body: { weight: x.weight ?? null, muscleMass: null, bodyFat: null, bodyFatPercent: null },
    sleep: { quality: x.sleep ?? '' },
    exercise: x.exercise ?? [],
    reading: { title: '' }, movie: { title: '' },
    golf: { score: null, approach: null, putts: null },
    income: { gross: null, net: null },
    travel: { city: '', theme: '' },
    notes: x.notes ?? '',
    calendar: '',
    overlap: x.overlap ?? '',
  };
}

const dish = (d: Dish, amount = '1', unit = 'serving') => ({ item: d.item, amount, unit, note: '', ingredients: d.ingredients });
const drink = (item: string, ingredients: string[], amount = '1', unit = 'cup') => ({ item, amount, unit, note: '', ingredients });
const fam = (names: string[], method = 'In person') => (names.length ? [{ method, category: 'Family', target: names.join(', ') }] : []);
const grp = (category: string, names: string[], method = 'In person') => (names.length ? [{ method, category, target: names.join(', ') }] : []);
const some = <T,>(r: Rng, xs: readonly T[], lo: number, hi: number) => [...xs].sort(() => r.next() - 0.5).slice(0, r.int(lo, hi));

// ── The day's frame ──────────────────────────────────────────────────────────

const LONDON = 'Europe/London';

/** The day's run in km (0 = none): Saturdays, most Wednesdays, some Mondays (story: 5 km to a
 *  half marathon; none while injured or away). Its own stream, so wakeOf can ask too. */
export function runKm(date: string): number {
  if (injured(date) || tripOn(date) || christmasBreak(date)) return 0;
  const r = rngFor(date, 'run');
  const wd = weekdayOf(date);
  const runs = wd === 6 || (wd === 3 && r.chance(0.7)) || (wd === 1 && r.chance(0.4)) || date === '2025-10-12';
  return runs ? runDistanceKm(date, r) : 0;
}
const weekdayRun = (date: string) => runKm(date) > 0 && weekdayOf(date) !== 6 && weekdayOf(date) !== 0;

/** When Alex wakes on this date (minutes after midnight, local). Shared by the night before.
 *  A weekday run means getting up ~55 min earlier. */
export function wakeOf(date: string): number {
  const r = rngFor(date, 'wake');
  const wd = weekdayOf(date);
  const weekend = wd === 0 || wd === 6 || christmasBreak(date);
  if (afterRedEye(date)) return Math.round(r.normal(11 * 60, 15));   // home at 7, back to bed
  const w = Math.round(weekend ? r.normal(7 * 60 + 50, 20) : r.normal(6 * 60 + 45, 10));
  return weekdayRun(date) ? w - 55 : w;
}

/** Office Tue–Thu, home Mon and Fri, none at weekends, on holiday or over Christmas. */
function workMode(date: string, trip: Trip | null): 'office' | 'home' | 'off' | 'trip' {
  if (trip?.kind === 'business') return 'trip';
  if (trip || christmasBreak(date) || afterRedEye(date)) return 'off';
  const wd = weekdayOf(date);
  if (wd === 0 || wd === 6) return 'off';
  // A few days of leave in each school holiday.
  if (schoolHoliday(date) && rngFor(date, 'leave').chance(0.25)) return 'off';
  return wd >= 2 && wd <= 4 ? 'office' : 'home';
}

// ── The day ──────────────────────────────────────────────────────────────────

export function demoDay(date: string): DemoRecord[] {
  const trip = tripOn(date);
  const out: RecordForm[] = trip ? tripDay(date, trip) : homeDay(date);
  return out.map((form, i) => ({ id: demoId(date, 'r', i), form }));
}

function homeDay(date: string): RecordForm[] {
  const r = rngFor(date, 'day');
  const wd = weekdayOf(date);
  const mode = workMode(date, null);
  const cross = 'Normal';   // Christmas at home is a normal day (Hyoje 13 Dec), just off work
  const z = LONDON;
  const recs: RecordForm[] = [];
  const add = (x: Spec) => recs.push(form({ cross, ...x }));
  const wake = wakeOf(date);
  const kidsAtSchool = !schoolHoliday(date) && wd >= 1 && wd <= 5;
  const xmasDay = date.slice(5) === '12-25' || date.slice(5) === '12-24';
  const nightOut = !xmasDay && ((wd === 5 && r.chance(0.3)) || (wd === 6 && r.chance(0.12)) || (christmasBreak(date) && r.chance(0.2)));
  let lateCoffee = false;
  let homeAt = 0;   // when Alex is back home in the evening

  // Morning: a weekday run first, then bowel, weigh-in on Mondays, breakfast.
  const km = runKm(date);
  let am = wake;
  const runRec = (at: number) => {
    const min = Math.round(km * r.between(5.4, 6.2));
    add({ name: 'Run', start: [date, at, z], end: [date, at + min, z], place: km >= 21 ? 'Reading town centre' : r.pick(['Palmer Park', 'Forbury Gardens', 'Home']),
      exercise: [{ item: 'Running', amount: km, unit: 'km', loadKg: null, setStyle: '' }], cost: km >= 21 ? { amount: 45, category: 'Leisure', detail: 'Events' } : undefined,
      title: km >= 21 ? 'Reading Half Marathon' : '' });
    return at + min;
  };
  if (km > 0 && km < 21) am = runRec(wake + 5) + 5;       // runs come first thing
  add({ name: 'Bowel', start: [date, am + r.int(5, 15), z], end: [date, am + r.int(20, 25), z], place: 'Home',
    bowel: { amount: r.pick(['Small', 'Normal', 'Normal', 'Large']), quality: [r.pick(['Good', 'Good', 'Normal', 'Firm', 'Soft'])], characteristics: [r.pick(['Easy', 'Easy', 'Easy', 'Rushed'])] } });
  add({ name: 'Shower', start: [date, am + 26, z], end: [date, am + 26 + r.int(7, 12), z], place: 'Home' });
  if (wd === 1) add({ name: 'Weigh-in', start: [date, wake + 2, z], end: [date, wake + 3, z], place: 'Home', weight: weightOn(date) });
  const bf = am + r.int(42, 55);
  const b = r.pick(BREAKFASTS);
  const bfEnd = bf + r.int(15, 25);
  add({ name: 'Meal', start: [date, bf, z], end: [date, bfEnd, z], place: 'Home', people: fam(kidsAtSchool || r.chance(0.7) ? FAMILY : ['Sam']),
    food: { type: 'Breakfast', carbs: b.carbs ?? '', fat: b.fat ?? '', drinks: [drink('Coffee', ['Coffee', 'Milk'])], foods: [dish(b)] } });

  // The half marathon starts at 9, after breakfast.
  if (km >= 21) runRec(9 * 60 + 30);

  // Work.
  if (mode === 'office' || mode === 'home') {
    const office = mode === 'office';
    const toLondon = office && wd === 3 && Number(date.slice(8)) <= 7;          // first Wednesday: London
    let t = bf + 30, back = 0;
    if (!office && kidsAtSchool) {
      const sr = Math.max(8 * 60 + 20, bfEnd + 5);
      // The school run: there with the children, back alone (Hyoje 13 Dec), then work at home.
      add({ name: 'Journey', start: [date, sr, z], end: [date, sr + 15, z], people: fam(['Lily', 'Ben']),
        transport: { from: 'Home', to: 'School', purpose: 'School', method: 'Walk' } });
      add({ name: 'Journey', start: [date, sr + 17, z], end: [date, sr + 30, z],
        transport: { from: 'School', to: 'Home', purpose: 'Home', method: 'Walk', returnType: 'After the school run' } });
      back = sr + 30;
    }
    let workPlace = office ? 'Office' : 'Home';
    if (office) {
      const go = Math.max(8 * 60 + r.int(15, 30), bfEnd + 5);
      if (toLondon) {
        add({ name: 'Journey', start: [date, go, z], end: [date, go + 55, z], transport: { from: 'Reading station', to: 'London Paddington', purpose: 'Commute', method: 'Train' },
          cost: { amount: r.int(42, 58), category: 'Transport', detail: 'Train' } });
        workPlace = 'London office';
        t = go + 70;
      } else {
        const cycle = r.chance(0.55) && !(date.slice(5, 7) >= '12' || date.slice(5, 7) <= '02');
        add({ name: 'Journey', start: [date, go, z], end: [date, go + (cycle ? 14 : 28), z], transport: { from: 'Home', to: 'Office', purpose: 'Commute', method: cycle ? 'Cycle' : 'Walk' } });
        t = go + 30;
        if (r.chance(0.35)) add({ name: 'Drink', start: [date, t, z], end: [date, t + 10, z], place: 'Office', food: { type: 'Drink', drinks: [drink('Flat white', ['Coffee', 'Milk'])] }, cost: { amount: 3.4, category: 'Food', detail: 'Coffee' } });
      }
    } else t = Math.max(9 * 60, back + 5);
    const workEnd = 17 * 60 + r.int(15, 50);
    add({ name: 'Work', start: [date, t, z], end: [date, workEnd, z], place: workPlace });
    // A phone call that interrupts work.
    if (r.chance(0.35)) {
      const c = 10 * 60 + r.int(0, 300);
      add({ name: 'Phone call', start: [date, c, z], end: [date, c + r.int(5, 20), z], place: workPlace === 'Office' ? 'Office' : 'Home', overlap: 'interrupt',
        people: r.chance(0.5) ? fam(['Sam'], 'Phone') : grp('Other', ['GP surgery'], 'Phone') });
    }
    // Lunch, the gym phase's lunchtime gym.
    if (inGymPhase(date) && (wd === 2 || wd === 4)) {
      add({ name: 'Gym', start: [date, 12 * 60 + 10, z], end: [date, 12 * 60 + 55, z], place: 'Gym', overlap: 'interrupt',
        exercise: [{ item: 'Bench press', amount: r.int(24, 36), unit: 'reps', loadKg: r.pick([40, 45, 50]), setStyle: '' }, { item: 'Squats', amount: r.int(30, 45), unit: 'reps', loadKg: r.pick([40, 50, 60]), setStyle: '' }, { item: 'Rowing machine', amount: r.int(10, 15), unit: 'min', loadKg: null, setStyle: '' }] });
    }
    const l = r.pick(LUNCHES);
    const lunchAt = 12 * 60 + r.int(55, 75);
    const bought = office && r.chance(0.4);
    add({ name: 'Meal', start: [date, lunchAt, z], end: [date, lunchAt + r.int(20, 35), z], place: office ? (bought ? 'Reading town centre' : 'Office') : 'Home', overlap: 'interrupt',
      people: office && r.chance(0.4) ? grp('Colleague', some(r, COLLEAGUES, 1, 3)) : [],
      food: { type: 'Lunch', carbs: l.carbs ?? '', fat: l.fat ?? '', spiciness: l.spicy ?? '', foods: [dish(l)] },
      cost: bought ? { amount: r.int(6, 9) + 0.5, category: 'Food', detail: 'Lunch' } : undefined });
    // Afternoon coffee: the 2 pm coffee rule (story).
    const wantsLate = r.chance(coffeeRule(date) ? 0.06 : 0.6);
    if (wantsLate) {
      lateCoffee = true;
      const c = 15 * 60 + r.int(0, 80);
      add({ name: 'Drink', start: [date, c, z], end: [date, c + 10, z], place: office ? 'Office' : 'Home', overlap: 'interrupt', food: { type: 'Drink', drinks: [drink('Coffee', ['Coffee', 'Milk'])] } });
    } else if (r.chance(0.5)) {
      const c = 15 * 60 + r.int(0, 80);
      add({ name: 'Drink', start: [date, c, z], end: [date, c + 10, z], place: office ? 'Office' : 'Home', overlap: 'interrupt', food: { type: 'Drink', drinks: [drink('Herbal tea', ['Water'])] } });
    }
    if (r.chance(0.45)) { const sn = 16 * 60 + r.int(0, 30); add({ name: 'Snack', start: [date, sn, z], end: [date, sn + 5, z], place: office ? 'Office' : 'Home', overlap: 'interrupt', food: { type: 'Snack', foods: [dish(r.pick(SNACKS), '1', 'piece')] } }); }
    if (office) {
      if (toLondon) add({ name: 'Journey', start: [date, workEnd, z], end: [date, workEnd + 60, z], transport: { from: 'London Paddington', to: 'Reading station', purpose: 'Home', method: 'Train', returnType: 'After work' } });
      else add({ name: 'Journey', start: [date, workEnd + 2, z], end: [date, workEnd + 28, z], transport: { from: 'Office', to: 'Home', purpose: 'Home', method: 'Walk', returnType: 'After work' } });
    }
    homeAt = office ? workEnd + (toLondon ? 60 : 28) : workEnd;
  } else {
    // Weekends and days off.
    let free = bfEnd + 10;
    if (wd === 6 && !schoolHoliday(date)) { free = Math.max(free, 11 * 60); add({ name: 'Taking the kids swimming', start: [date, free, z], end: [date, free + 45, z], place: 'Leisure centre pool', people: fam(['Lily', 'Ben']) }); free += 50; }
    if (wd === 6 || (mode === 'off' && r.chance(0.3))) {
      const g = Math.max(free, 11 * 60) + r.int(0, 15), gl = r.int(40, 70);
      free = g + gl + 5;
      add({ name: 'Groceries', start: [date, g, z], end: [date, g + gl, z], place: 'Supermarket', cost: { amount: r.int(68, 115) + r.int(0, 99) / 100, category: 'Food', detail: 'Groceries' } });
    }
    let outing = false;
    if (!xmasDay && r.chance(wd === 0 ? 0.6 : 0.45)) {
      const o = Math.max(14 * 60, Math.max(12 * 60 + 45, free) + 40) + r.int(0, 30);
      const ol = Math.min(r.int(90, 150), 17 * 60 + 30 - o);
      outing = ol >= 60;
      if (ol >= 60) add({ name: 'Family outing', start: [date, o, z], end: [date, o + ol, z], place: r.pick(['Forbury Gardens', 'Palmer Park', 'Reading town centre']), people: fam(FAMILY),
        cost: r.chance(0.3) ? { amount: r.int(8, 25), category: 'Family', detail: 'Days out' } : undefined });
    }
    const l = r.pick(LUNCHES);
    const lu = Math.max(12 * 60 + 45, free);
    if (date.slice(5) === '12-25') {
      add({ name: 'Meal', title: 'Christmas dinner', start: [date, 13 * 60 + 30, z], end: [date, 15 * 60 + 15, z], place: 'Home', people: fam(FAMILY),
        food: { type: 'Lunch', carbs: 'M', fat: 'H', foods: [dish({ item: 'Roast turkey', ingredients: ['Turkey', 'Potato', 'Carrot', 'Broccoli'] }), dish({ item: 'Christmas pudding', ingredients: ['Cake'] })], alcohols: [{ item: 'Wine', amount: '2', unit: 'glass', note: '' }] } });
    } else add({ name: 'Meal', start: [date, lu, z], end: [date, lu + 30, z], place: 'Home', people: fam(FAMILY),
      food: { type: 'Lunch', carbs: l.carbs ?? '', fat: l.fat ?? '', foods: [dish(l)] } });
    if (wd !== 6 && r.chance(0.5)) add({ name: 'Cleaning', start: [date, 10 * 60, z], end: [date, 10 * 60 + r.int(30, 60), z], place: 'Home' });
    if (r.chance(0.4)) add({ name: 'Laundry', start: [date, 21 * 60 + 35, z], end: [date, 21 * 60 + 45, z], place: 'Home', overlap: 'share' });
    // Calls to the parents abroad: Sunday afternoon.
    if (wd === 0) add({ name: 'Video call', start: [date, 17 * 60, z], end: [date, 17 * 60 + r.int(25, 50), z], place: 'Home', people: fam([...PARENTS], 'Video call') });
    if (!outing && r.chance(0.3)) add({ name: 'Snack', start: [date, 16 * 60, z], end: [date, 16 * 60 + 10, z], place: 'Home', overlap: 'interrupt', food: { type: 'Snack', foods: [dish(r.pick(SNACKS), '1', 'piece')] } });
  }

  // Small habits (How Often / How Long / Since Then).
  habits(date, r, add, z);

  // Evening: cooking (with a podcast), dinner, bedtime, washing up; or a night out.
  const cookAt = Math.max(17 * 60 + 55 + r.int(0, 20), homeAt + 5);
  const friendsOver = !nightOut && wd === 6 && r.chance(0.25);
  const d = r.pick(DINNERS);
  if (!(nightOut && wd !== 6)) {
    add({ name: 'Cooking', start: [date, cookAt, z], end: [date, cookAt + r.int(30, 45), z], place: 'Home' });
    if (r.chance(0.4)) add({ name: 'Podcast', start: [date, cookAt + 5, z], end: [date, cookAt + 30, z], place: 'Home', overlap: 'share' });
  }
  const dinnerAt = cookAt + 50, dinnerLen = r.int(25, 40);
  add({ name: 'Meal', start: [date, dinnerAt, z], end: [date, dinnerAt + dinnerLen, z], place: 'Home', people: fam(nightOut && wd !== 6 ? ['Lily', 'Ben'] : FAMILY),
    food: { type: 'Dinner', carbs: d.carbs ?? '', fat: d.fat ?? '', spiciness: d.spicy ?? '', foods: [dish(d)], drinks: [drink('Water', ['Water'], '1', 'glass')] } });
  const dinnerEnd = dinnerAt + dinnerLen;
  let ev = Math.max(dinnerEnd + 5, 19 * 60 + 20);
  if (!nightOut) {
    if (kidsAtSchool && wd <= 4 && r.chance(0.5) && ev < 19 * 60 + 40) { add({ name: 'Helping with homework', start: [date, ev, z], end: [date, ev + 20, z], place: 'Home', people: fam([r.pick(['Lily', 'Ben'])]) }); ev += 25; }
    if (kidsAtSchool || wd === 0) { ev = Math.max(ev, 19 * 60 + 45); add({ name: 'Putting the kids to bed', start: [date, ev, z], end: [date, ev + 25, z], place: 'Home', people: fam(['Ben']) }); ev += 30; }
    if (!friendsOver) { add({ name: 'Washing up', start: [date, ev, z], end: [date, ev + 15, z], place: 'Home' }); ev += 20; }
    if (wd === 2) { add({ name: 'Bins out', start: [date, ev, z], end: [date, ev + 5, z], place: 'Home' }); ev += 10; }
  }

  let bed: number;
  if (nightOut) {
    const go = 20 * 60 + r.int(0, 30);
    const friends = some(r, FRIENDS, 2, 4);
    add({ name: 'Journey', start: [date, go - 15, z], end: [date, go, z], transport: { from: 'Home', to: 'The Pub', purpose: 'Leisure', method: 'Walk' } });
    const pints = r.int(2, 5);
    const end = go + 60 + pints * 30;
    add({ name: 'Drinks out', start: [date, go, z], end: [date, end, z], place: 'The Pub', people: grp('Friend', friends),
      food: { type: 'Drink', alcohols: [{ item: 'Beer', amount: String(pints), unit: 'pint', note: '' }] }, cost: { amount: pints * 5.6 + (r.chance(0.5) ? 6 : 0), category: 'Leisure', detail: 'Pub' } });
    add({ name: 'Journey', start: [date, end + 2, z], end: [date, end + 20, z], transport: { from: 'The Pub', to: 'Home', purpose: 'Home', method: r.chance(0.3) ? 'Taxi' : 'Walk', returnType: 'After a night out' } });
    bed = end + 30 + r.int(0, 25);
  } else {
    if (friendsOver) {
      const friends = some(r, FRIENDS, 2, 4);
      const fo = Math.max(19 * 60 + 45, dinnerEnd + 5);
      add({ name: 'Dinner with friends', start: [date, fo, z], end: [date, fo + 150, z], place: 'Home', people: [...fam(['Sam']), ...grp('Friend', friends)],
        food: { type: 'Dinner', alcohols: [{ item: 'Wine', amount: String(r.int(1, 3)), unit: 'glass', note: '' }] } });
    } else {
      const tv = Math.max(ev, 20 * 60 + 35);
      add({ name: r.pick(['TV', 'TV', 'Reading']), start: [date, tv, z], end: [date, tv + r.int(60, 110), z], place: 'Home', people: r.chance(0.6) ? fam(['Sam']) : [] });
    }
    bed = (coffeeRule(date) ? 22 * 60 + 45 : 23 * 60 + 15) + (lateCoffee ? r.int(20, 45) : 0) + Math.round(r.normal(0, 15));
  }

  // The night's sleep (stories: the coffee rule and nights out).
  const next = addDays(date, 1);
  const wakeNext = 1440 + wakeOf(next) + (nightOut && (weekdayOf(next) === 0 || weekdayOf(next) === 6) ? 30 : 0);
  const q = nightOut ? r.pick(['Bad', 'Bad', 'OK']) : lateCoffee ? r.pick(['Bad', 'OK', 'OK', 'Good']) : r.pick(coffeeRule(date) ? ['Good', 'Good', 'Good', 'OK'] : ['Good', 'OK', 'OK', 'Bad']);
  add({ name: 'Sleep', start: [date, bed, z], end: [date, Math.max(wakeNext, bed + 240), z], place: 'Home', sleep: q });
  return recs;
}

/** Haircut ~6 weeks, nail trim ~12 days, car wash ~5 weeks, boiler service each September, bills. */
function habits(date: string, r: Rng, add: (x: Spec) => void, z: string) {
  const n = daysBetween('2022-01-01', date);
  const every = (period: number, salt: string) => {
    // A fixed cycle with a little drift: day n is "the day" when it is the cycle's chosen offset.
    const cycle = Math.floor(n / period);
    const off = rngFor(`${salt}:${cycle}`, 'habit').int(0, period - 1);
    return n % period === off;
  };
  const wd = weekdayOf(date);
  if (every(42, 'haircut') && wd !== 0) add({ name: 'Haircut', start: [date, 16 * 60 + 30, z], end: [date, 17 * 60, z], place: 'Barber', overlap: 'interrupt', cost: { amount: 18, category: 'Personal', detail: 'Haircut' } });
  if (every(12, 'nails')) add({ name: 'Nail trim', start: [date, 21 * 60 + 50, z], end: [date, 21 * 60 + 50 + r.int(6, 12), z], place: 'Home', overlap: 'share' });
  if (every(35, 'carwash') && (wd === 6 || wd === 0)) add({ name: 'Car wash', start: [date, 10 * 60 + 5, z], end: [date, 10 * 60 + 25, z], overlap: 'interrupt', place: 'Supermarket', cost: { amount: 8, category: 'Transport', detail: 'Car wash' } });
  if (date.slice(5) === '09-14') add({ name: 'Boiler service', start: [date, 10 * 60, z], end: [date, 11 * 60, z], place: 'Home', overlap: 'share', cost: { amount: 85, category: 'Home', detail: 'Repairs' }, people: grp('Other', ['Engineer'], 'Others') });
  if (date.slice(8) === '01') add({ name: 'Payment', title: 'Rent', start: [date, 9 * 60, z], allDay: true, cost: { amount: 1650, category: 'Home', detail: 'Rent' } });
  if (date.slice(8) === '15') add({ name: 'Payment', title: 'Utilities', start: [date, 9 * 60, z], allDay: true, cost: { amount: r.int(140, 230), category: 'Home', detail: 'Utilities' } });
  if (date.slice(8) === '05' && inGymPhase(date)) add({ name: 'Payment', title: 'Gym', start: [date, 9 * 60, z], allDay: true, cost: { amount: 35, category: 'Personal', detail: 'Gym membership' } });
  const birthdays: Record<string, string> = { '03-14': 'Sam', '06-02': 'Lily', '10-19': 'Ben', '11-27': 'Alex' };
  if (birthdays[date.slice(5)]) add({ name: 'Birthday', title: `${birthdays[date.slice(5)]}’s birthday`, start: [date, 0, z], allDay: true, people: birthdays[date.slice(5)] === 'Alex' ? [] : fam([birthdays[date.slice(5)]]) });
}

// ── Trips (Lisbon, New York, Cornwall, Edinburgh) ────────────────────────────

function tripDay(date: string, trip: Trip): RecordForm[] {
  const r = rngFor(date, 'trip');
  const recs: RecordForm[] = [];
  const cross = trip.kind === 'business' ? 'Business trip' : 'Holiday';
  const add = (x: Spec) => recs.push(form({ cross, ...x }));
  const first = date === trip.from, last = date === trip.to;
  const z = trip.iana;
  const base = trip.base;
  const people = trip.kind === 'business' ? [] : fam(FAMILY);

  if (first) {
    // Out: by air (Lisbon, New York) or by car / train (Cornwall, Edinburgh).
    if (trip.flight) {
      const dep = trip.flight.outDep, durH = trip.flight.hours;
      add({ name: 'Journey', start: [date, dep - 150, LONDON], end: [date, dep - 90, LONDON], transport: { from: 'Home', to: 'Heathrow Airport', purpose: 'Trip', method: 'Taxi' }, people, cost: { amount: 75, category: 'Transport', detail: 'Taxi' } });
      const arrUtc = dep - offsetOn(LONDON, date) * 60 + durH * 60;
      const arrLocal = arrUtc + offsetOn(z, date) * 60;
      add({ name: 'Journey', start: [date, dep, LONDON], end: [date, Math.round(arrLocal), z], transport: { from: 'Heathrow Airport', to: trip.airport!, purpose: 'Trip', method: 'Flight' }, people,
        cost: { amount: trip.flight.cost, category: 'Transport', detail: 'Flights' } });
      add({ name: 'Journey', start: [date, Math.round(arrLocal) + 40, z], end: [date, Math.round(arrLocal) + 85, z], transport: { from: trip.airport!, to: base, purpose: 'Trip', method: 'Taxi' }, people,
        cost: { amount: trip.currency === 'GBP' ? 40 : Math.round(40 / (trip.rate ?? 1)), category: 'Transport', detail: 'Taxi', currency: trip.currency === 'GBP' ? '' : trip.currency, foreign: trip.currency === 'GBP' ? undefined : 40 } });
    } else {
      add({ name: 'Journey', start: [date, 9 * 60, LONDON], end: [date, 9 * 60 + trip.groundMin!, LONDON], transport: { from: 'Home', to: base, purpose: 'Trip', method: trip.groundMethod! }, people,
        cost: { amount: trip.groundCost!, category: 'Transport', detail: trip.groundMethod === 'Train' ? 'Train' : 'Fuel' } });
    }
  } else {
    const bf = wakeOf(date) + 30;
    add({ name: 'Meal', start: [date, bf, z], end: [date, bf + 30, z], place: base, people, food: { type: 'Breakfast', foods: [dish(r.pick(BREAKFASTS))], drinks: [drink('Coffee', ['Coffee'])] } });
  }

  if (!first && !last) {
    if (trip.kind === 'business') {
      add({ name: 'Work', start: [date, 9 * 60, z], end: [date, 17 * 60 + 30, z], place: 'New York office' });
      add({ name: 'Meal', start: [date, 12 * 60 + 30, z], end: [date, 13 * 60 + 15, z], place: 'New York office', overlap: 'interrupt', people: grp('Colleague', ['US team']),
        food: { type: 'Lunch', foods: [dish(r.pick(LUNCHES))] }, cost: { amount: Math.round(18 * (trip.rate ?? 1) * 100) / 100, foreign: 18, currency: 'USD', category: 'Food', detail: 'Lunch' } });
      add({ name: r.chance(0.5) ? 'Work dinner' : 'Meal', start: [date, 19 * 60, z], end: [date, 21 * 60, z], place: 'New York - Midtown hotel', people: grp('Colleague', ['US team']),
        food: { type: 'Dinner', foods: [dish(r.pick(DINNERS))] } });
      if (date === addDays(trip.from, 1)) add({ name: 'Run', start: [date, 6 * 60 + 30, z], end: [date, 7 * 60 + 10, z], place: 'Central Park', exercise: [{ item: 'Running', amount: 6, unit: 'km', loadKg: null, setStyle: '' }] });
    } else {
      const sight = trip.sights[daysBetween(trip.from, date) % trip.sights.length];
      add({ name: 'Family outing', start: [date, 10 * 60 + 30, z], end: [date, 15 * 60 + r.int(0, 60), z], place: sight, people,
        cost: { amount: trip.currency === 'GBP' ? r.int(20, 60) : Math.round(r.int(20, 60) * (trip.rate ?? 1) * 100) / 100, foreign: trip.currency === 'GBP' ? undefined : r.int(20, 60), currency: trip.currency === 'GBP' ? '' : trip.currency, category: 'Travel', detail: 'Activities' } });
      add({ name: 'Meal', start: [date, 13 * 60, z], end: [date, 14 * 60, z], place: sight, overlap: 'interrupt', people, food: { type: 'Lunch', foods: [dish(r.pick(LUNCHES))] } });
      add({ name: 'Meal', start: [date, 19 * 60, z], end: [date, 20 * 60 + 15, z], place: base, people, food: { type: 'Dinner', foods: [dish(r.pick(DINNERS))], alcohols: r.chance(0.6) ? [{ item: 'Wine', amount: '2', unit: 'glass', note: '' }] : [] } });
    }
    if (trip.kind !== 'business' && daysBetween(trip.from, date) === 3) add({ name: 'Video call', start: [date, 18 * 60, z], end: [date, 18 * 60 + 30, z], place: base, people: fam([...PARENTS], 'Video call') });
  }

  if (last) {
    if (trip.kind === 'business') add({ name: 'Work', start: [date, 9 * 60, z], end: [date, 15 * 60 + 30, z], place: 'New York office' });
    if (trip.flight) {
      const dep = trip.flight.backDep;
      add({ name: 'Journey', start: [date, dep - 150, z], end: [date, dep - 100, z], transport: { from: base, to: trip.airport!, purpose: 'Trip', method: 'Taxi' }, people });
      const arrUtc = dep - offsetOn(z, date) * 60 + trip.flight.hours * 60;
      const arrLocal = arrUtc + offsetOn(LONDON, date) * 60;
      add({ name: 'Journey', start: [date, dep, z], end: [date, Math.round(arrLocal), LONDON], transport: { from: trip.airport!, to: 'Heathrow Airport', purpose: 'Trip', method: 'Flight' }, people });
      if (trip.kind === 'business') {
        // The overnight flight home: a short sleep on the plane, across zones.
        add({ name: 'Sleep', start: [date, dep + 120, z], end: [date, Math.round(arrLocal) - 50, LONDON], place: 'Flight', sleep: 'Bad' });
        add({ name: 'Journey', start: [date, Math.round(arrLocal) + 45, LONDON], end: [date, Math.round(arrLocal) + 110, LONDON], transport: { from: 'Heathrow Airport', to: 'Home', purpose: 'Home', method: 'Taxi', returnType: 'After a trip' }, cost: { amount: 75, category: 'Transport', detail: 'Taxi' } });
        return recs;
      }
      add({ name: 'Journey', start: [date, Math.round(arrLocal) + 45, LONDON], end: [date, Math.round(arrLocal) + 110, LONDON], transport: { from: 'Heathrow Airport', to: 'Home', purpose: 'Home', method: 'Taxi', returnType: 'After a trip' }, people, cost: { amount: 75, category: 'Transport', detail: 'Taxi' } });
    } else {
      add({ name: 'Journey', start: [date, 11 * 60, z], end: [date, 11 * 60 + trip.groundMin!, LONDON], transport: { from: base, to: 'Home', purpose: 'Home', method: trip.groundMethod!, returnType: 'After a trip' }, people,
        cost: trip.groundMethod === 'Train' ? { amount: trip.groundCost!, category: 'Transport', detail: 'Train' } : undefined });
    }
  }

  // The night: in the trip's zone (jet lag in New York: early nights the first two days).
  const sleepZone = last ? LONDON : z;
  const jet = trip.kind === 'business' && daysBetween(trip.from, date) <= 1;
  const bed = jet ? 21 * 60 + r.int(0, 30) : 22 * 60 + 45 + r.int(0, 40);
  const wakeNext = 1440 + (jet ? 5 * 60 + r.int(0, 30) : wakeOf(addDays(date, 1)) + 30);
  add({ name: 'Sleep', start: [date, bed, sleepZone], end: [date, wakeNext, sleepZone], place: last ? 'Home' : base, sleep: jet ? 'Bad' : r.pick(['Good', 'OK']) });
  return recs;
}
