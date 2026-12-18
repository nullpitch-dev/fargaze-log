// src/app/api/insights/how-long/route.ts
//
// The How Long widget (9 Dec 2026; src/lib/insights/how-long.ts).
//   GET ?today=YYYY-MM-DD[&mode=split]   { items, cards } — today = the viewer's local date;
//                           mode=split (v4.94, §15.30): each record's share, by Time Use's Split
//   PUT { items }           replaces the list; answers { items }
// The Add picker's search and options are How Often's (/api/insights/how-often).

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import connectDB from '@/lib/mongodb';
import InsightSettings from '@/models/InsightSettings';
import { parseItems, readItems } from '@/lib/insights/how-often';
import { loadHowLong } from '@/lib/insights/how-long-db';

async function userOf(): Promise<string | null> {
  const session = await auth();
  return (session as any)?.user?.userId ?? null;
}

export async function GET(req: NextRequest) {
  const userId = await userOf();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  await connectDB();
  const t = req.nextUrl.searchParams.get('today') ?? '';
  const today = /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : new Date().toISOString().slice(0, 10);
  const doc: any = await InsightSettings.findOne({ userId }, { howLong: 1 }).lean();
  const items = readItems((doc?.howLong ?? []).map((x: any) => ({ ...x })));
  const mode = req.nextUrl.searchParams.get('mode') === 'split' ? 'split' : 'sum';
  return NextResponse.json({ items, cards: await loadHowLong(userId, items, today, mode) });
}

export async function PUT(req: NextRequest) {
  const userId = await userOf();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  const body = await req.json().catch(() => null);
  const items = parseItems(body?.items);
  if (!items) return NextResponse.json({ error: 'Bad list' }, { status: 400 });
  await connectDB();
  await InsightSettings.updateOne({ userId }, { $set: { howLong: items } }, { upsert: true });
  return NextResponse.json({ items });
}
