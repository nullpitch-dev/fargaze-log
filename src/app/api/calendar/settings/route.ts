// src/app/api/calendar/settings/route.ts
//
// GET  /api/calendar/settings — the saved Calendar settings, or the defaults.
// PUT  /api/calendar/settings — body holds any subset of the seven fields;
//      only those are replaced.

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import connectDB from '@/lib/mongodb';
import CalendarSettings from '@/models/CalendarSettings';
import { QUIET_KEYS, quietRowsOf } from '@/lib/calendar/quietRows';
import { loadNames } from '@/lib/names/names-db';
import type { Names } from '@/lib/names/names';
import { hidesFrom, parseHides, type HideEntry } from '@/lib/calendar/hides';

interface CalendarSettingsDTO {
  hiddenCategories: string[];
  hiddenCrossActivities: string[];
  colors: Record<string, string>;
  showReading: boolean;
  hiddenRows: string[];
  hiddenNames: string[];
  hides: HideEntry[];
  timeZone: string | null;
  /** (3 Dec) read only: the quiet rows' labels, from the user's names */
  quietRows: { key: string; label: string }[];
}

const DEFAULTS = {
  hiddenCategories: [] as string[], hiddenCrossActivities: [] as string[], colors: {} as Record<string, string>, showReading: true, hiddenRows: [] as string[],
  hides: [] as HideEntry[],
  timeZone: null,
};

// hiddenNames: the starting list until the first change is saved (Hyoje, 28 Sep 2026) —
// names.hiddenByDefault since 3 Dec.
function toDTO(doc: any, names: Names): CalendarSettingsDTO {
  return {
    quietRows:             quietRowsOf(names),
    hiddenCategories:      doc?.hiddenCategories ?? DEFAULTS.hiddenCategories,
    hiddenCrossActivities: doc?.hiddenCrossActivities ?? DEFAULTS.hiddenCrossActivities,
    colors:                doc?.colors ?? DEFAULTS.colors,
    showReading:           doc?.showReading ?? DEFAULTS.showReading,
    hiddenRows:            doc?.hiddenRows ?? DEFAULTS.hiddenRows,
    hiddenNames:           doc?.hiddenNames ?? names.hiddenByDefault,
    // The Hide list replaced the category ticks (26 Nov): until it is first saved, the
    // categories ticked off become "<category> – All · Both".
    timeZone:              typeof doc?.timeZone === 'string' && isZone(doc.timeZone) ? doc.timeZone : null,
    hides:                 Array.isArray(doc?.hides) ? doc.hides.map((h: any) => ({ category: h.category, name: h.name ?? null, scope: h.scope, on: h.on !== false })) : hidesFrom(doc?.hiddenCategories),
  };
}

/** A time zone this server knows (IANA name). */
function isZone(z: string): boolean {
  try { new Intl.DateTimeFormat('en', { timeZone: z }); return z.length <= 64; } catch { return false; }
}

const isStrings = (v: unknown): v is string[] =>
  Array.isArray(v) && v.length <= 500 && v.every(s => typeof s === 'string' && s.length <= 100);

async function userIdOf() {
  const session = await auth();
  return (session as any)?.user?.userId as string | undefined;
}

export async function GET() {
  const userId = await userIdOf();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  await connectDB();
  const doc = await CalendarSettings.findOne({ userId }).lean();
  return NextResponse.json(toDTO(doc, await loadNames(userId)));
}

export async function PUT(req: NextRequest) {
  const userId = await userIdOf();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'invalid JSON' }, { status: 400 }); }

  const set: Partial<CalendarSettingsDTO> = {};
  if ('hiddenCategories' in body) {
    if (!isStrings(body.hiddenCategories)) return NextResponse.json({ error: 'hiddenCategories' }, { status: 400 });
    set.hiddenCategories = body.hiddenCategories;
  }
  if ('hiddenCrossActivities' in body) {
    if (!isStrings(body.hiddenCrossActivities)) return NextResponse.json({ error: 'hiddenCrossActivities' }, { status: 400 });
    set.hiddenCrossActivities = body.hiddenCrossActivities;
  }
  if ('colors' in body) {
    const c = body.colors;
    const ok = c && typeof c === 'object' && !Array.isArray(c)
      && Object.entries(c).length <= 500
      && Object.entries(c).every(([k, v]) => k.length <= 100 && typeof v === 'string' && v.length <= 20);
    if (!ok) return NextResponse.json({ error: 'colors' }, { status: 400 });
    set.colors = c;
  }
  if ('hiddenNames' in body) {
    if (!isStrings(body.hiddenNames)) return NextResponse.json({ error: 'hiddenNames' }, { status: 400 });
    set.hiddenNames = body.hiddenNames;
  }
  if ('hiddenRows' in body) {
    if (!isStrings(body.hiddenRows) || !body.hiddenRows.every((k: string) => QUIET_KEYS.has(k))) return NextResponse.json({ error: 'hiddenRows' }, { status: 400 });
    set.hiddenRows = body.hiddenRows;
  }
  if ('hides' in body) {
    const h = parseHides(body.hides);
    if (!h) return NextResponse.json({ error: 'hides' }, { status: 400 });
    set.hides = h;
  }
  if ('timeZone' in body) {
    if (body.timeZone !== null && (typeof body.timeZone !== 'string' || !isZone(body.timeZone))) return NextResponse.json({ error: 'timeZone' }, { status: 400 });
    set.timeZone = body.timeZone;
  }
  if ('showReading' in body) {
    if (typeof body.showReading !== 'boolean') return NextResponse.json({ error: 'showReading' }, { status: 400 });
    set.showReading = body.showReading;
  }

  await connectDB();
  const doc = await CalendarSettings.findOneAndUpdate(
    { userId }, { $set: set, $setOnInsert: { userId } }, { upsert: true, new: true },
  ).lean();
  return NextResponse.json(toDTO(doc, await loadNames(userId)));
}
