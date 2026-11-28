// src/app/api/insights/since-then/route.ts
//
// The Since Then widget (28 Nov 2026; src/lib/insights/since-then.ts). The Add
// picker's search and activity list come from /api/insights/how-often (?q=, ?options=1).
//   GET ?today=YYYY-MM-DD   { items, cards } — today = the viewer's local date
//   PUT { items }           replaces the list; answers { items }

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import connectDB from '@/lib/mongodb';
import InsightSettings from '@/models/InsightSettings';
import { parseSinceItems, readSinceItems } from '@/lib/insights/since-then';
import { loadSinceCards } from '@/lib/insights/since-then-db';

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
  const doc: any = await InsightSettings.findOne({ userId }, { sinceThen: 1 }).lean();
  const items = readSinceItems((doc?.sinceThen ?? []).map((x: any) => ({ ...x })));
  const cards = await loadSinceCards(userId, items, today);
  return NextResponse.json({ items, cards });
}

export async function PUT(req: NextRequest) {
  const userId = await userOf();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  const body = await req.json().catch(() => null);
  const items = parseSinceItems(body?.items);
  if (!items) return NextResponse.json({ error: 'Bad list' }, { status: 400 });
  await connectDB();
  await InsightSettings.updateOne({ userId }, { $set: { sinceThen: items } }, { upsert: true });
  return NextResponse.json({ items });
}
