// Overlaps as layers (Hyoje, 5 Dec; Design §15.17). Pure: used by Time Use, Today, the
// overlaps check of the form, the export and scripts/overlaps.ts.
//
// Two records overlap only if one started while the other was running, so every overlap is
// decided once, by the later one: it INTERRUPTS what was running (a new layer on top; the
// layers below pause) or SHARES with it (it joins the top layer). At each moment only the top
// layer takes the time, split evenly among its records. A record that ends leaves its layer; a
// layer left empty goes, and the one below takes the time again.
//
// A third choice (Hyoje, 5 Dec): IN THE BACKGROUND — it joins no layer and takes no time while a
// layer runs (coffee during 윤희's swim gala); it takes the time only when no layer does (it
// outlasts what it ran behind), before background work (평일 업무), which stays the deepest.
// Nothing is asked of a record starting while only background records run. Never inferred.
//
// The choice is stored on the later record (`log.overlap`). A record with none — older records,
// or ones settled offline — is read by the 29 Nov rule: wholly inside a running record →
// interrupt, otherwise share.
//
// Background records (평일 업무 / 휴일 근무) are never in a layer: they lie under all of them.

export type Overlap = 'interrupt' | 'share' | 'background';
export const OVERLAPS: readonly Overlap[] = ['interrupt', 'share', 'background'];
export const isOverlap = (v: unknown): v is Overlap => v === 'interrupt' || v === 'share' || v === 'background';

/** A record on real time (ms). */
export interface Span {
  s: number;
  e: number;
  /** stored choice; null/undefined = inferred */
  overlap?: Overlap | null;
  /** below every layer, never in one */
  background?: boolean;
}

/** `outer` holds `inner` wholly, and they are not the same span. */
export function holdsSpan(outer: Span, inner: Span): boolean {
  return outer.s <= inner.s && inner.e <= outer.e && (outer.s !== inner.s || outer.e !== inner.e);
}

/** The layer stack while records start and end. Indices are into the records given. */
export class Layers {
  stack: number[][] = [];
  /** record → when it was paused (a layer pushed over it); gone when it takes the time again */
  pausedAt = new Map<number, number>();
  /** record → the record whose interruption paused it (its start = "End when paused") */
  pausedBy = new Map<number, number>();
  /** records running in the background (5 Dec): in no layer; they take the time when none runs */
  bg = new Set<number>();
  constructor(private readonly recs: Span[]) {}

  /** The choice record `i` makes against what runs now: its stored one, else inferred. */
  choiceOf(i: number): Overlap {
    const r = this.recs[i];
    if (isOverlap(r.overlap)) return r.overlap;
    return this.stack.some(l => l.some(j => holdsSpan(this.recs[j], r))) ? 'interrupt' : 'share';
  }

  /** Record `i` starts. Returns the top layer it met (empty = nothing ran) and its choice. */
  start(i: number, t = this.recs[i].s): { top: number[]; choice: Overlap | null } {
    if (this.recs[i].background) return { top: [], choice: null };
    const top = [...this.top()];   // a copy: a share adds `i` to the live layer
    if (!top.length) { this.stack.push([i]); return { top: [], choice: null }; }
    const choice = this.choiceOf(i);
    if (choice === 'background') { this.bg.add(i); return { top, choice }; }
    if (choice === 'interrupt') {
      for (const j of top) { this.pausedAt.set(j, t); this.pausedBy.set(j, i); }
      this.stack.push([i]);
    } else this.stack[this.stack.length - 1].push(i);
    return { top, choice };
  }

  end(i: number): void {
    for (const l of this.stack) { const k = l.indexOf(i); if (k >= 0) l.splice(k, 1); }
    this.pausedAt.delete(i); this.pausedBy.delete(i); this.bg.delete(i);
    this.stack = this.stack.filter(l => l.length);
    for (const j of this.top()) { this.pausedAt.delete(j); this.pausedBy.delete(j); }   // takes the time again
  }

  top(): number[] { return this.stack.length ? this.stack[this.stack.length - 1] : []; }

  /** The records that take the time now: the highest layer with a record in `active`
   *  (a record may be in a layer yet outside the period being counted). */
  takers(active: Set<number>): number[] {
    for (let k = this.stack.length - 1; k >= 0; k--) {
      const t = this.stack[k].filter(i => active.has(i));
      if (t.length) return t;
    }
    return [...this.bg].filter(i => active.has(i));   // no layer runs: the background ones
  }

  /** Layer of record `i` (0 = bottom), or -1. */
  layerOf(i: number): number { return this.stack.findIndex(l => l.includes(i)); }
}

export interface LayerEvent { t: number; i: number; d: 1 | -1 }

/** Starts and ends in order: by time, ends before starts, starts in the order given (the
 *  caller gives records in the order they were saved, so the same start time is stable). */
export function layerEvents(recs: Span[]): LayerEvent[] {
  const ev: LayerEvent[] = [];
  recs.forEach((r, i) => { if (r.e > r.s) ev.push({ t: r.s, i, d: 1 }, { t: r.e, i, d: -1 }); });
  return ev.sort((a, b) => a.t - b.t || a.d - b.d || a.i - b.i);
}

/** Every record's start: what it met (the top layer) and its choice — for the export, the form
 *  and the script. A record whose start met nothing has `top: []`, `choice: null`. */
export function startsOf(recs: Span[]): { top: number[]; choice: Overlap | null }[] {
  const out = recs.map(() => ({ top: [] as number[], choice: null as Overlap | null }));
  const L = new Layers(recs);
  for (const ev of layerEvents(recs)) {
    if (ev.d === 1) out[ev.i] = L.start(ev.i); else L.end(ev.i);
  }
  return out;
}

/** The layers at moment `t` (records starting at `t` already in, ending at `t` already out). */
export function layersAt(recs: Span[], t: number): Layers {
  const L = new Layers(recs);
  for (const ev of layerEvents(recs)) {
    if (ev.t > t) break;
    if (ev.d === 1) L.start(ev.i); else L.end(ev.i);
  }
  return L;
}

/** How a running record stands at `t`: 'top' (takes the time; `with` = the others in its
 *  layer), 'paused' (`since` = when the layer over it was pushed — for "End when paused"), or
 *  null (not running, or background). */
export function standingAt(recs: Span[], t: number, i: number):
  { state: 'top'; with: number[] } | { state: 'paused'; since: number } | null {
  const L = layersAt(recs, t);
  const k = L.layerOf(i);
  if (k < 0) return null;
  if (k === L.stack.length - 1) return { state: 'top', with: L.stack[k].filter(j => j !== i) };
  return { state: 'paused', since: L.pausedAt.get(i) ?? recs[i].s };
}
