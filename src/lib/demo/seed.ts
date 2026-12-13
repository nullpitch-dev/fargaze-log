// The demo's random numbers (Design §15.22): every day from its own seed, so the same date
// always gives the same records and the same IDs. Pure.

/** Bump to rebuild the whole demo (the only full rebuild, §15.22.1 (3)). */
export const GENERATOR_VERSION = 1;
/** The demo's first day (Hyoje 13 Dec: 5 years, never dropped). */
export const DEMO_START = '2022-01-01';

/** FNV-1a, 32 bits. */
export function hash32(text: string): number {
  let x = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { x ^= text.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; }
  return x >>> 0;
}

/** A small, fast generator (mulberry32) with the helpers the routines use. */
export class Rng {
  private a: number;
  constructor(seed: string) { this.a = hash32(seed) || 1; }
  /** 0 ≤ x < 1 */
  next(): number {
    let t = (this.a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  chance(p: number) { return this.next() < p; }
  int(lo: number, hi: number) { return lo + Math.floor(this.next() * (hi - lo + 1)); }
  between(lo: number, hi: number) { return lo + this.next() * (hi - lo); }
  pick<T>(xs: readonly T[]): T { return xs[Math.floor(this.next() * xs.length)]; }
  /** Roughly normal (sum of three uniforms), mean m, spread ~sd. */
  normal(m: number, sd: number) { return m + (this.next() + this.next() + this.next() - 1.5) * 2 * sd; }
}

/** One day's generator: its own stream per purpose, so adding a routine doesn't shift the others. */
export const rngFor = (date: string, stream: string) => new Rng(`demo:v${GENERATOR_VERSION}:${date}:${stream}`);

/** A fixed 24-hex ID for the n-th record of a day (and kind: 'r' record, 'p' plan …). */
export function demoId(date: string, kind: string, n: number): string {
  const a = hash32(`demo:v${GENERATOR_VERSION}:${kind}:${date}:${n}`).toString(16).padStart(8, '0');
  const b = hash32(`${n}:${date}:${kind}:demo`).toString(16).padStart(8, '0');
  // Leading 'de' + the date's day number keeps them apart from real ObjectIds' timestamps.
  const day = Math.round(Date.parse(`${date}T00:00:00Z`) / 86400e3).toString(16).padStart(6, '0').slice(-6);
  return `de${day}${a}${b}`.slice(0, 24);
}

// ── Dates ────────────────────────────────────────────────────────────────────

export const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 86400e3).toISOString().slice(0, 10);
export const weekdayOf = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();   // 0 Sun … 6 Sat
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400e3);

/** The zone's UTC offset in hours on that date at that hour (Intl's own rules). */
export function offsetOn(iana: string, date: string, hour = '12:00'): number {
  const [h, m] = hour.split(':').map(Number);
  const guess = Date.parse(`${date}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00Z`);
  const part = new Intl.DateTimeFormat('en-GB', { timeZone: iana, timeZoneName: 'longOffset' }).formatToParts(new Date(guess))
    .find(p => p.type === 'timeZoneName')?.value ?? 'GMT';
  const x = /GMT([+-])(\d{2}):?(\d{2})?/.exec(part);
  return x ? (x[1] === '-' ? -1 : 1) * (Number(x[2]) + Number(x[3] ?? 0) / 60) : 0;
}
