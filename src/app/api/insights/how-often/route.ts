// src/app/api/insights/how-often/route.ts
//
// The How Often widget (28 Nov 2026; src/lib/insights/how-often.ts).
//   GET ?today=YYYY-MM-DD          { items, cards } — today = the viewer's local date
//   GET ?titles=<text>             { titles: [{ title, count }] } — the Add picker's search
//   GET ?options=1                 { activities: [{ category, name }] } — the Add picker
//   PUT { items }                  replaces the list; answers { items }

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import connectDB from '@/lib/mongodb';
import InsightSettings from '@/models/InsightSettings';
import ActivityMaster from '@/models/ActivityMaster';
import { parseItems, type HowOftenItem } from '@/lib/insights/how-often';
import { loadCards, searchTitles } from '@/lib/insights/how-often-db';

async function userOf(): Promise<string | null> {
  const session = await auth();
  return (session as any)?.user?.userId ?? null;
}

async function itemsOf(userId: string): Promise<HowOftenItem[]> {
  const doc: any = await InsightSettings.findOne({ userId }, { howOften: 1 }).lean();
  return parseItems((doc?.howOften ?? []).map((x: any) => ({ ...x }))) ?? [];
}

export async function GET(req: NextRequest) {
  const userId = await userOf();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  await connectDB();
  const sp = req.nextUrl.searchParams;

  if (sp.has('titles')) {
    return NextResponse.json({ titles: await searchTitles(userId, sp.get('titles') ?? '') });
  }

  if (sp.get('options') === '1') {
    const acts = await ActivityMaster.find({ userId }).select('name category -_id').lean();
    const activities = (acts as any[]).filter(a => a.name && a.category)
      .map(a => ({ category: String(a.category), name: String(a.name) }))
      .sort((a, b) => a.name.localeCompare(b.name, 'ko'));
    return NextResponse.json({ activities });
  }

  const t = sp.get('today') ?? '';
  const today = /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : new Date().toISOString().slice(0, 10);
  const items = await itemsOf(userId);
  const cards = await loadCards(userId, items, today);
  return NextResponse.json({ items, cards });
}

export async function PUT(req: NextRequest) {
  const userId = await userOf();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  const body = await req.json().catch(() => null);
  const items = parseItems(body?.items);
  if (!items) return NextResponse.json({ error: 'Bad list' }, { status: 400 });
  await connectDB();
  await InsightSettings.updateOne({ userId }, { $set: { howOften: items } }, { upsert: true });
  return NextResponse.json({ items });
}
