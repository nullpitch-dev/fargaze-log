// /api/records/<id> — one record for the edit form (#70, Design §15.6).
//   GET                              → { form, updatedAt, category, tab, findRow }
//   GET ?view=1                      → { entry } the record as stored, for the record pane
//                                      (Find & replace preview rows, 8 Nov)
//   PUT    { form, updatedAt }       → saves; one change-list entry, one line per changed cell
//   PUT    { form, base }            → an edit from the phone's outbox: merged into the record as it is now
//   DELETE { updatedAt }             → moves the record to log_trash; one change-list entry
// updatedAt is the value GET returned: a record changed since is refused (409).
// 422 = refused, with { problems } (the same list the preview shows).

import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/admin/guard';
import { getForEdit, saveEdit, saveQueuedEdit, deleteRecord } from '@/lib/records/edit';
import mongoose from 'mongoose';
import Log from '@/models/Log';
import { syncAfter } from '@/lib/gcal/sync';

type Ctx = { params: Promise<{ id: string }> };
const reply = (out: any) => (out.ok ? NextResponse.json(out) : NextResponse.json(out, { status: out.status }));

export async function GET(req: Request, { params }: Ctx) {
  const g = await requireUser();
  if (g.denied) return g.denied;
  const { id } = await params;
  if (new URL(req.url).searchParams.get('view')) {
    if (!mongoose.isValidObjectId(id)) return NextResponse.json({ error: 'Unknown record.' }, { status: 404 });
    const entry = await Log.findOne({ _id: id, userId: g.userId }).select('-userId -sync.eventId -__v').lean();
    return entry ? NextResponse.json({ entry }) : NextResponse.json({ error: 'This record no longer exists.' }, { status: 404 });
  }
  return reply(await getForEdit(g.userId, id));
}

export async function PUT(req: Request, { params }: Ctx) {
  const g = await requireUser();
  if (g.denied) return g.denied;
  syncAfter(g.userId, [(await params).id]);   // Google Calendar (§15.9): after the answer
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body?.form || (typeof body.updatedAt !== 'string' && !body.base)) {
    return NextResponse.json({ error: 'Send { form, updatedAt }' }, { status: 400 });
  }
  // An edit saved on the phone with no signal (11 Dec): it carries the form as opened (base)
  // and is merged into the record as it is now, field by field (mergeEdit).
  if (body.base) return reply(await saveQueuedEdit(g.userId, id, body.base, body.form));
  return reply(await saveEdit(g.userId, id, body.form, body.updatedAt));
}

export async function DELETE(req: Request, { params }: Ctx) {
  const g = await requireUser();
  if (g.denied) return g.denied;
  syncAfter(g.userId, [(await params).id]);   // Google Calendar (§15.9): after the answer
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (typeof body?.updatedAt !== 'string') return NextResponse.json({ error: 'Send { updatedAt }' }, { status: 400 });
  return reply(await deleteRecord(g.userId, id, body.updatedAt));
}
