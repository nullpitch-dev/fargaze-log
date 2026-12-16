'use client';

// /entry/edit?id=<record> · /entry/edit?plan=<plan> — the edit form for what Now shows
// (11 Dec 2026, Design §15.20). The same form as /records/<id> and /entry/plan/<id>, but under
// /entry with the ID in the query, so the phone keeps one offline copy of this page for every
// record and plan (the service worker keys entry pages by path). With no signal, Save keeps the
// change in the outbox and the server merges it when it is sent.

import { Suspense } from 'react';
import { useKeptSearchParams } from '@/lib/kept/hooks';
import { RecordEditor } from '@/app/records/_components/RecordEditor';

function Edit() {
  const params = useKeptSearchParams();
  const plan = params.get('plan');
  const id = plan ?? params.get('id') ?? '';
  if (!id) return <p className="p-4 text-sm text-stone-500 dark:text-zinc-400">Nothing to edit.</p>;
  return <RecordEditor key={`${plan ? 'p' : 'r'}${id}`} id={id} mode={plan ? 'plan' : 'edit'} />;
}

export default function EditPage() {
  return <Suspense fallback={null}><Edit /></Suspense>;
}
