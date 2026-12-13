// The demo's settings, cards, repeat rules, one-off plans, stamps and presets (Design §15.22).
// Pure: documents without userId / _id / timestamps (the writer adds them).
//
// Repeat rules are written with filledUntil null: the app's own repeat fill (refresh, on the
// Now page) makes their plans from today on, exactly as for a rule a person adds. One-off
// plans and stamps are placed around `today`, so there is always something coming up, a few
// overdue plans and stamps waiting to be filled in.

import { addDays, offsetOn } from './seed';
import { DEMO_NAMES, zoneCode } from './cast';
import { form } from './day';
import type { RecordForm } from '@/lib/records/form';

const LONDON = 'Europe/London';

/** name_settings.values: the English names, base currency GBP. */
export const nameSettings = () => ({ values: { ...DEMO_NAMES } });

/** insight_settings: the cards a visitor sees first (the living doc's "Small habits"). */
export const insightSettings = () => ({
  howOften: [
    { kind: 'activity', category: 'Body', name: 'Haircut' },
    { kind: 'activity', category: 'Body', name: 'Nail trim' },
    { kind: 'activity', category: 'Chores', name: 'Car wash' },
    { kind: 'activity', category: 'Food & drink', name: 'Drinks out' },
    { kind: 'activity', category: 'Exercise', name: 'Run' },
    { kind: 'activity', category: 'Contact', name: 'Video call' },
  ],
  sinceThen: [
    { kind: 'activity', category: 'Exercise', name: 'Run', from: 'first' },
    { kind: 'activity', category: 'Body', name: 'Haircut', from: 'last' },
    { kind: 'activity', category: 'Chores', name: 'Boiler service', from: 'last' },
    { kind: 'activity', category: 'Food & drink', name: 'Drinks out', from: 'last' },
  ],
  howLong: [
    { kind: 'activity', category: 'Exercise', name: 'Run' },
    { kind: 'activity', category: 'Contact', name: 'Video call' },
    { kind: 'activity', category: 'Chores', name: 'Groceries' },
  ],
});

/** calendar_settings: defaults, London time. */
export const calendarSettings = () => ({ hiddenCategories: [], hiddenCrossActivities: [], colors: {}, showReading: true, hiddenRows: [], timeZone: LONDON });

/** A rule's partial form (what each plan copies): activity, place, people. */
function ruleForm(name: string, place: string, extra: Partial<RecordForm> = {}) {
  const f = form({ name, start: ['2026-01-01', 0, LONDON], place });
  const { start: _s, end: _e, plannedEnd: _p, ...rest } = f as any;
  return { ...rest, ...extra };
}

/** Repeat rules (the living doc's "A family calendar"). All 'ask': the generated record is the
 *  occurrence, and the writer marks the plan done (settlePlans), as a person would. An 'auto'
 *  rule would make the app write a second record. */
export function repeatRules(today: string) {
  const from = addDays(today, -400);
  return [
    { name: 'Bins out', form: ruleForm('Bins out', 'Home'), startTime: '20:30', minutes: 5, iana: LONDON, freq: 'weekly', interval: 1, weekdays: [2], from, mode: 'ask' },
    { name: 'Taking the kids swimming', form: ruleForm('Taking the kids swimming', 'Leisure centre pool', { people: [{ method: 'In person', category: 'Family', target: 'Lily, Ben' }] } as any),
      startTime: '11:00', minutes: 45, iana: LONDON, freq: 'weekly', interval: 1, weekdays: [6], from, mode: 'ask' },
    { name: 'Rent', form: ruleForm('Payment', '', { activity: { name: 'Payment', title: 'Rent', additionalInfo: '', crossActivity: 'Normal', relationship: '' }, cost: { amountKRW: 1650, amountForeign: null, currency: '', categoryDetail: 'Rent', category: 'Home' } } as any),
      allDay: true, iana: LONDON, freq: 'monthly', interval: 1, monthDay: 1, from, mode: 'ask' },
    { name: 'Video call with Mum and Dad', form: ruleForm('Video call', 'Home', { people: [{ method: 'Video call', category: 'Family', target: 'Mum, Dad' }] } as any),
      startTime: '17:00', minutes: 40, iana: LONDON, freq: 'weekly', interval: 1, weekdays: [0], from, mode: 'ask' },
    { name: 'Boiler service', form: ruleForm('Boiler service', 'Home'), startTime: '10:00', minutes: 60, iana: LONDON, freq: 'yearly', interval: 1, monthDay: 14, from: `${today.slice(0, 4)}-09-14`, mode: 'ask' },
    ...[['Sam', '03-14'], ['Lily', '06-02'], ['Ben', '10-19']].map(([who, md]) => ({
      name: `${who}’s birthday`, form: ruleForm('Birthday', '', { activity: { name: 'Birthday', title: `${who}’s birthday`, additionalInfo: '', crossActivity: 'Normal', relationship: '' }, people: [{ method: 'In person', category: 'Family', target: who }] } as any),
      allDay: true, iana: LONDON, freq: 'yearly', interval: 1, monthDay: Number(md.slice(3)), from: `2022-${md}`, mode: 'ask',
    })),
  ];
}

/** One-off plans: some coming up, a few overdue (shown flagged on Now and the Calendar). */
export function oneOffPlans(today: string): RecordForm[] {
  const at = (days: number, hm: number, mins: number, name: string, extra: any = {}) =>
    form({ name, start: [addDays(today, days), hm, LONDON], end: [addDays(today, days), hm + mins, LONDON], ...extra });
  return [
    at(-3, 10 * 60, 30, 'DIY', { title: 'Fix the shed door', place: 'Home' }),
    at(-1, 18 * 60, 20, 'Phone call', { title: 'Call the garage about the MOT', place: 'Home' }),
    at(2, 19 * 60, 150, 'Cinema', { place: 'Cinema', people: [{ method: 'In person', category: 'Family', target: 'Sam' }] }),
    at(5, 12 * 60 + 30, 60, 'Meal', { title: 'Lunch with Chris', place: 'Reading town centre', people: [{ method: 'In person', category: 'Friend', target: 'Chris' }] }),
    at(9, 9 * 60, 120, 'Work', { title: 'Quarterly planning day', place: 'Office' }),
  ];
}

/** Stamps waiting to be filled in (times caught on the go). */
export function stamps(today: string) {
  const at = (date: string, hour: string) => ({ date, hour, timezone: zoneCode(LONDON, offsetOn(LONDON, date, hour)) });
  return [
    { start: at(addDays(today, -1), '17:42'), end: null, note: 'Bumped into Tom at the station' },
    { start: at(today, '8:05'), end: null, note: 'Coffee on the way' },
  ];
}

/** Presets for one-tap entries. */
export const presets = () => [
  { name: 'Coffee', order: 0, form: ruleForm('Drink', 'Office', { food: { type: 'Drink', carbs: '', fat: '', spiciness: '', drinks: [{ item: 'Flat white', amount: '1', unit: 'cup', note: '', ingredients: ['Coffee', 'Milk'] }], foods: [], alcohols: [] } } as any), time: { kind: 'length', minutes: 10 } },
  { name: 'Bins out', order: 1, form: ruleForm('Bins out', 'Home'), time: { kind: 'length', minutes: 5 } },
  { name: 'Run', order: 2, form: ruleForm('Run', 'Palmer Park'), time: { kind: 'open', minutes: null } },
];
