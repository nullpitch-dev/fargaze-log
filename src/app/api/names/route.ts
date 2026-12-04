// GET /api/names — the user's names (src/lib/names/names.ts), for pages that show them
// as labels (Insights widgets). Saved values over the defaults. Read only for now; the
// settings page (step 4) will add PUT.
import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import connectDB from '@/lib/mongodb';
import { loadNames } from '@/lib/names/names-db';

export async function GET() {
  const session = await auth();
  const userId = (session as any)?.user?.userId as string | undefined;
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  await connectDB();
  return NextResponse.json(await loadNames(userId));
}
