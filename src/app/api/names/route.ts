// /api/names — the user's names (src/lib/names/names.ts).
//   GET            → the names (saved values over the defaults), for pages that show them
//   GET ?page=1    → also the roles, the defaults, which are saved, and each source's options
//                    (the Names page, /admin/names)
//   PUT { key, value }        save one role (checked: shape; a master list's values must exist)
//   PUT { key, reset: true }  back to the default
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import connectDB from '@/lib/mongodb';
import { DEFAULT_NAMES, ROLES } from '@/lib/names/names';
import { loadNames, nameOptions, saveName, savedKeys } from '@/lib/names/names-db';

async function userOf(): Promise<string | null> {
  const session = await auth();
  return ((session as any)?.user?.userId as string | undefined) ?? null;
}

export async function GET(req: NextRequest) {
  const userId = await userOf();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  await connectDB();
  if (req.nextUrl.searchParams.get('page') !== '1') return NextResponse.json(await loadNames(userId));
  const [names, saved, options] = await Promise.all([loadNames(userId), savedKeys(userId), nameOptions(userId)]);
  return NextResponse.json({ names, defaults: DEFAULT_NAMES, saved, roles: ROLES, options });
}

export async function PUT(req: NextRequest) {
  const userId = await userOf();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body.key !== 'string') return NextResponse.json({ error: 'key' }, { status: 400 });
  await connectDB();
  const r = await saveName(userId, body.key, body.reset ? null : body.value);
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
  return NextResponse.json({ names: r.names, warnings: r.warnings, saved: await savedKeys(userId) });
}
