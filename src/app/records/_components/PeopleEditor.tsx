'use client';

// People in the record form (#70 step 3): one card per group — how (method) and which
// kind (type), with the names as chips. Names are free text with suggestions from past
// records; there is no names list (Hyoje, 5 Nov). Renaming a person everywhere is
// Find & replace's job.
//
// The record keeps people as a flat list (method, category, target); a group is a run
// of entries with the same method and type, as the sheet's people cells show them.

import type { FormPerson } from '@/lib/records/form';
import { Choice, Field, TagInput } from './fields';

interface Group { method: string; category: string; names: string[] }

export function groupsOf(people: FormPerson[]): Group[] {
  const out: Group[] = [];
  for (const p of people) {
    const last = out[out.length - 1];
    if (last && last.method === p.method && last.category === p.category) last.names.push(p.target);
    else out.push({ method: p.method, category: p.category, names: [p.target] });
  }
  // An empty name only marks a group that has none yet.
  return out.map(g => ({ ...g, names: g.names.filter(n => n !== '') }));
}

function flatten(groups: Group[]): FormPerson[] {
  return groups.flatMap(g => (g.names.length
    ? g.names.map(target => ({ method: g.method, category: g.category, target }))
    : [{ method: g.method, category: g.category, target: '' }]));
}

/** A new empty group (the "+ Add a group" link in the People heading, 8 Dec). */
// On top (10 Dec), as the other lists: the link sits in the heading.
export const withNewGroup = (people: FormPerson[]): FormPerson[] => [{ method: '', category: '', target: '' }, ...people];

export function PeopleEditor({ people, onChange, methods, categories, names }: {
  people: FormPerson[];
  onChange: (v: FormPerson[]) => void;
  methods: string[];
  categories: string[];
  names: string[];
}) {
  const groups = groupsOf(people);
  const set = (i: number, patch: Partial<Group>) => onChange(flatten(groups.map((g, k) => (k === i ? { ...g, ...patch } : g))));
  return (
    <div className="flex flex-col gap-2">
      {groups.map((g, i) => (
        <div key={i} className="relative rounded border border-stone-200 dark:border-zinc-700 bg-stone-50/60 dark:bg-zinc-800/50 p-2 pr-8 flex flex-col gap-2">
          {/* × at the top right, as the other cards (Hyoje, 8 Dec; was "Remove group" at the bottom). */}
          <button type="button" onClick={() => onChange(flatten(groups.filter((_, k) => k !== i)))} aria-label="Remove group" title="Remove group"
            className="absolute top-1.5 right-2 text-stone-400 hover:text-stone-800 dark:text-zinc-500 dark:hover:text-zinc-100 text-lg leading-none">×</button>
          <div className="grid grid-cols-2 gap-2">
            {/* Pills when the list is short (Hyoje, 12 Nov); a drop-down otherwise. */}
            <Field label="How" group><Choice value={g.method} onChange={v => set(i, { method: v })} options={methods} cols={2} /></Field>
            <Field label="Type" group><Choice value={g.category} onChange={v => set(i, { category: v })} options={categories} cols={2} /></Field>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-stone-500 dark:text-zinc-400">Names</span>
            <TagInput values={g.names} onChange={v => set(i, { names: v })} suggest={names} placeholder="Add a name…" />
            {!g.names.length && <span className="text-xs text-amber-700 dark:text-amber-300">Add at least one name.</span>}
          </div>
        </div>
      ))}
    </div>
  );
}
