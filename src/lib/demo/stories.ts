// The demo's stories as rules by date (the living doc's table; Design §15.22). Pure.
//
//   The 2 pm coffee rule — from 1 Mar 2023 no coffee after 2 pm: earlier bedtime, better sleep.
//   Nights out          — Friday pub nights: later, shorter, worse sleep (day.ts).
//   5 km to a half      — first run 6 Mar 2022; distances grow; injured Aug–Oct 2024;
//                         the Reading Half Marathon on 12 Oct 2025.
//   The gym phase       — Jan–Jul 2024: weight drifts down; back up a little each Christmas.
//   Away from home      — Cornwall (car), New York (work, flights, jet lag), Lisbon (an hour
//                         ahead), Edinburgh (train).

import { addDays, daysBetween, rngFor, type Rng } from './seed';

export const coffeeRule = (date: string) => date >= '2023-03-01';
export const FIRST_RUN = '2022-03-06';
export const HALF_MARATHON = '2025-10-12';
export const injured = (date: string) => date >= '2024-08-01' && date <= '2024-10-31';
export const inGymPhase = (date: string) => date >= '2024-01-08' && date <= '2024-07-15';

/** 24 Dec – 1 Jan: off work, the Christmas cross activity. */
export const christmasBreak = (date: string) => { const md = date.slice(5); return md >= '12-24' || md <= '01-01'; };

/** A run's distance in km on this date (0 = no running yet), growing over the years. */
export function runDistanceKm(date: string, r: Rng): number {
  if (date < FIRST_RUN) return 0;
  if (date === HALF_MARATHON) return 21.1;
  const months = daysBetween(FIRST_RUN, date) / 30.4;
  let base: number;
  if (date < '2024-08-01') base = 5 + months * 0.22;                  // 5 → ~11 km by mid-2024
  else if (date < '2025-01-01') base = 5 + daysBetween('2024-11-01', date) / 30.4 * 0.8;   // back from the injury
  else if (date < HALF_MARATHON) base = 8 + daysBetween('2025-01-01', date) / 30.4 * 0.9; // training for the half
  else base = 9;
  const km = Math.min(base, 18) * r.between(0.85, 1.12);
  return Math.round(km * 10) / 10;
}

/** Weight in kg on a Monday weigh-in: a slow drift, the gym phase, Christmas. */
export function weightOn(date: string): number {
  let w = 83.5;
  const d = (a: string) => Math.max(0, Math.min(1, daysBetween(a, date) / 180));
  w -= 1.5 * d('2022-03-06');                       // running starts
  w -= 4.5 * Math.min(1, Math.max(0, daysBetween('2024-01-08', date) / 190));   // the gym phase
  w += 2.0 * Math.min(1, Math.max(0, daysBetween('2024-07-15', date) / 365));   // drifts back a little
  w -= 1.0 * Math.min(1, Math.max(0, daysBetween('2025-03-01', date) / 220));   // half-marathon training
  // Christmas: up to +1.8 kg, gone by the end of February.
  const y = Number(date.slice(0, 4));
  for (const xmas of [`${y - 1}-12-20`, `${y}-12-20`]) {
    const k = daysBetween(xmas, date);
    if (k >= 0 && k < 14) w += 1.8 * (k / 14);
    else if (k >= 14 && k < 70) w += 1.8 * (1 - (k - 14) / 56);
  }
  return Math.round((w + rngFor(date, 'weight').normal(0, 0.35)) * 10) / 10;
}

// ── UK school holidays (approximate, England) ────────────────────────────────

/** Easter Sunday (Anonymous Gregorian algorithm). */
function easter(y: number): string {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${y}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}
export function schoolHoliday(date: string): boolean {
  const y = Number(date.slice(0, 4)), md = date.slice(5);
  if (md >= '12-20' || md <= '01-03') return true;                 // Christmas
  if (md >= '02-13' && md <= '02-19') return true;                 // February half term
  const e = easter(y);
  if (date >= addDays(e, -9) && date <= addDays(e, 6)) return true; // Easter
  if (md >= '05-27' && md <= '06-02') return true;                 // May half term
  if (md >= '07-22' && md <= '09-03') return true;                 // summer
  if (md >= '10-24' && md <= '10-30') return true;                 // October half term
  return false;
}

// ── Trips ────────────────────────────────────────────────────────────────────

export interface Trip {
  from: string; to: string; kind: 'holiday' | 'business'; iana: string; base: string; sights: string[];
  currency: 'GBP' | 'EUR' | 'USD'; rate?: number;
  airport?: string; flight?: { outDep: number; backDep: number; hours: number; cost: number };
  groundMethod?: string; groundMin?: number; groundCost?: number;
}
export const TRIPS: Trip[] = [
  { from: '2022-08-13', to: '2022-08-20', kind: 'holiday', iana: 'Europe/London', base: 'Cornwall - holiday cottage', sights: ['Porthmeor Beach', 'St Ives harbour', 'Eden Project'], currency: 'GBP', groundMethod: 'Car', groundMin: 270, groundCost: 70 },
  { from: '2023-08-12', to: '2023-08-19', kind: 'holiday', iana: 'Europe/London', base: 'Cornwall - holiday cottage', sights: ['Porthmeor Beach', 'St Ives harbour', 'Eden Project'], currency: 'GBP', groundMethod: 'Car', groundMin: 280, groundCost: 75 },
  { from: '2024-05-13', to: '2024-05-17', kind: 'business', iana: 'America/New_York', base: 'New York - Midtown hotel', sights: [], currency: 'USD', rate: 0.79,
    airport: 'JFK Airport', flight: { outDep: 10 * 60 + 30, backDep: 19 * 60, hours: 7.5, cost: 620 } },
  { from: '2024-08-10', to: '2024-08-17', kind: 'holiday', iana: 'Europe/London', base: 'Cornwall - holiday cottage', sights: ['Porthmeor Beach', 'Eden Project', 'St Ives harbour'], currency: 'GBP', groundMethod: 'Car', groundMin: 275, groundCost: 75 },
  { from: '2025-08-09', to: '2025-08-16', kind: 'holiday', iana: 'Europe/Lisbon', base: 'Lisbon - Alfama apartment', sights: ['Belém Tower', 'São Jorge Castle', 'Sintra', 'Cascais'], currency: 'EUR', rate: 0.85,
    airport: 'Lisbon Airport', flight: { outDep: 8 * 60, backDep: 17 * 60 + 30, hours: 2.75, cost: 760 } },
  { from: '2026-08-08', to: '2026-08-14', kind: 'holiday', iana: 'Europe/London', base: 'Edinburgh - flat', sights: ['Edinburgh Castle', 'Arthur’s Seat', 'Royal Mile'], currency: 'GBP', groundMethod: 'Train', groundMin: 300, groundCost: 210 },
];
export const tripOn = (date: string): Trip | null => TRIPS.find(t => date >= t.from && date <= t.to) ?? null;
/** The day after an overnight flight home: a late, slow start. */
export const afterRedEye = (date: string) => TRIPS.some(t => t.kind === 'business' && addDays(t.to, 1) === date);
