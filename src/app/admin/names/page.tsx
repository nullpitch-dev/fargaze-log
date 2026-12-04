'use client';

// /admin/names (step 4 of the names, 4 Dec 2026): the names the code looks for — which
// activity is sleep, which place is home, the fixed values … — one row per role
// (src/lib/names/names.ts ROLES), grouped. Each row: what it is for, where it is used, its
// value (chosen from the user's own lists where there is one), Save and Reset to default.
// A rename in a master list moves these values too (the rename link).

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type { Names, RoleDef } from '@/lib/names/names';

const card = 'border border-stone-200 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-900 shadow-sm p-4 flex flex-col gap-4';
const note = 'text-xs text-stone-500 dark:text-zinc-400';
const input = 'rounded border border-stone-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 px-2 py-1 text-sm text-stone-800 dark:text-zinc-100 min-w-0';
const btn = 'rounded border border-stone-300 dark:border-zinc-600 px-2.5 py-1 text-xs text-stone-700 dark:text-zinc-200 hover:bg-stone-50 dark:hover:bg-zinc-800 disabled:opacity-40';

interface PageData { names: Names; defaults: Names; saved: string[]; roles: RoleDef[]; options: Record<string, string[]> }

const GROUPS: RoleDef['group'][] = ['Activities', 'Calendar & Time Use', 'Places', 'Fixed values', 'Sleep & Bowel', 'Words'];
const isPair = (r: RoleDef) => r.key === 'sleep' || r.key === 'bowel';
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const listId = (source: string) => `dl-${source.replace(/[^a-z0-9]/gi, '-')}`;

export default function NamesPage() {
  const [data, setData] = useState<PageData | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/names?page=1').then(r => r.json()).then(b => {
      if (b?.error) throw new Error(b.error);
      setData(b);
    }).catch(e => setError(String(e.message ?? e)));
  }, []);

  const sources = useMemo(() => [...new Set((data?.roles ?? []).map(r => r.source).filter(s => s !== 'free'))], [data]);

  return (
    <div className="flex flex-col flex-1 px-4 py-8 max-w-3xl mx-auto w-full gap-6">
      <div>
        <Link href="/admin" className="text-sm text-stone-500 dark:text-zinc-400 hover:underline">← Master lists</Link>
        <h1 className="mt-2 text-lg font-semibold text-stone-800 dark:text-zinc-100">Names</h1>
        <p className={note}>
          The names the site looks for: which activity is sleep, which place is home, the fixed values and so on.
          A rename on a master list page moves them too. Changes reach Insights and the Calendar within a minute,
          and the phone&apos;s form when it next refreshes its rules.
        </p>
      </div>
      {error && <p className="px-3 py-2 rounded border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950 text-sm text-red-600 dark:text-red-400">{error}</p>}
      {!data && !error && <p className={note}>Loading…</p>}
      {data && (
        <>
          {sources.map(s => (
            <datalist key={s} id={listId(s)}>{(data.options[s] ?? []).map(v => <option key={v} value={v} />)}</datalist>
          ))}
          {GROUPS.map(g => (
            <section key={g} className={card}>
              <h2 className="text-sm font-semibold text-stone-800 dark:text-zinc-100">{g}</h2>
              {data.roles.filter(r => r.group === g).map(r => (
                <RoleRow key={r.key} role={r} data={data}
                  onSaved={(names, saved) => setData(d => (d ? { ...d, names, saved } : d))} />
              ))}
            </section>
          ))}
        </>
      )}
    </div>
  );
}

function RoleRow({ role, data, onSaved }: { role: RoleDef; data: PageData; onSaved: (n: Names, saved: string[]) => void }) {
  const current = (data.names as any)[role.key];
  const [draft, setDraft] = useState<any>(current);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'warn' | 'error'; text: string } | null>(null);
  useEffect(() => { setDraft(current); }, [current]);

  const isDefault = !data.saved.includes(role.key);
  const changed = !same(draft, current);
  const opts = role.source === 'free' ? null : listId(role.source);

  async function put(body: Record<string, unknown>) {
    setBusy(true); setMsg(null);
    try {
      const r = await fetch('/api/names', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: role.key, ...body }) });
      const b = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(b.error ?? `HTTP ${r.status}`);
      onSaved(b.names, b.saved);
      setMsg(b.warnings?.length ? { tone: 'warn', text: b.warnings.join(' ') } : { tone: 'ok', text: body.reset ? 'Back to the default.' : 'Saved.' });
    } catch (e: any) { setMsg({ tone: 'error', text: `Not saved: ${e.message ?? e}` }); }
    finally { setBusy(false); }
  }

  return (
    <div className="flex flex-col gap-1.5 border-t border-stone-100 dark:border-zinc-800 pt-3 first-of-type:border-0 first-of-type:pt-0">
      <div className="flex items-baseline justify-between gap-2 flex-wrap">
        <p className="text-sm font-medium text-stone-800 dark:text-zinc-100">
          {role.label}
          {isDefault && <span className="ml-2 rounded bg-stone-100 dark:bg-zinc-800 px-1.5 py-0.5 text-[10px] font-normal text-stone-500 dark:text-zinc-400">default</span>}
        </p>
        <p className="text-[11px] text-stone-400 dark:text-zinc-500">Used by {role.usedBy}</p>
      </div>
      {role.note && <p className={note}>{role.note}</p>}

      <Editor role={role} value={draft} onChange={setDraft} opts={opts} />

      <div className="flex items-center gap-2 flex-wrap">
        <button className={btn} disabled={!changed || busy} onClick={() => put({ value: draft })}>Save</button>
        {changed && <button className={btn} disabled={busy} onClick={() => setDraft(current)}>Undo changes</button>}
        {!isDefault && !changed && <button className={btn} disabled={busy} onClick={() => put({ reset: true })}>Reset to default</button>}
        {!isDefault && <span className="text-[11px] text-stone-400 dark:text-zinc-500">Default: {show(role, (data.defaults as any)[role.key])}</span>}
      </div>
      {msg && (
        <p className={`text-xs ${msg.tone === 'error' ? 'text-red-600 dark:text-red-400' : msg.tone === 'warn' ? 'text-amber-700 dark:text-amber-300' : 'text-stone-500 dark:text-zinc-400'}`} role="status">{msg.text}</p>
      )}
    </div>
  );
}

/** A value in one line (the default shown beside a changed one). */
function show(role: RoleDef, v: any): string {
  if (isPair(role)) return `${v.category} › ${v.name}`;
  if (Array.isArray(v)) return v.join(', ') || '(none)';
  if (v && typeof v === 'object') return (role.fields ?? []).map(f => `${f.label}: ${v[f.key]}`).join(' · ');
  return String(v);
}

function Editor({ role, value, onChange, opts }: { role: RoleDef; value: any; onChange: (v: any) => void; opts: string | null }) {
  if (isPair(role)) {
    return (
      <div className="flex items-center gap-2 flex-wrap">
        <input className={`${input} w-56`} list={opts ?? undefined} value={value.name}
          onChange={e => onChange({ ...value, name: e.target.value })} aria-label={role.label} />
        <span className={note}>category: {value.category}</span>
      </div>
    );
  }
  if (Array.isArray(value)) return <ListEditor role={role} value={value} onChange={onChange} opts={opts} />;
  if (value && typeof value === 'object') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5">
        {(role.fields ?? []).map(f => (
          <label key={f.key} className="flex items-center gap-2 text-xs text-stone-500 dark:text-zinc-400">
            <span className="w-32 shrink-0">{f.label}</span>
            <input className={`${input} flex-1`} list={opts ?? undefined} value={value[f.key] ?? ''}
              onChange={e => onChange({ ...value, [f.key]: e.target.value })} aria-label={`${role.label}: ${f.label}`} />
          </label>
        ))}
      </div>
    );
  }
  return <input className={`${input} w-56`} list={opts ?? undefined} value={value ?? ''} onChange={e => onChange(e.target.value)} aria-label={role.label} />;
}

function ListEditor({ role, value, onChange, opts }: { role: RoleDef; value: string[]; onChange: (v: string[]) => void; opts: string | null }) {
  const [add, setAdd] = useState('');
  const put = () => {
    const v = add.trim();
    if (v && !value.includes(v)) onChange([...value, v]);
    setAdd('');
  };
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <div className="flex flex-col gap-1.5">
      <div className={role.ordered ? 'flex flex-col gap-1' : 'flex flex-wrap gap-1.5'}>
        {value.length === 0 && <span className={note}>None.</span>}
        {value.map((v, i) => (
          <span key={v} className="inline-flex items-center gap-1 self-start rounded bg-stone-100 dark:bg-zinc-800 px-2 py-0.5 text-sm text-stone-700 dark:text-zinc-200">
            {role.ordered && <span className="text-[10px] text-stone-400 w-4">{i + 1}</span>}
            {v}
            {role.ordered && (
              <>
                <button onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${v} up`} className="px-0.5 text-stone-400 hover:text-stone-800 dark:hover:text-zinc-100 disabled:opacity-30">▲</button>
                <button onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label={`Move ${v} down`} className="px-0.5 text-stone-400 hover:text-stone-800 dark:hover:text-zinc-100 disabled:opacity-30">▼</button>
              </>
            )}
            <button onClick={() => onChange(value.filter(x => x !== v))} aria-label={`Remove ${v}`}
              className="px-0.5 text-stone-400 hover:text-stone-800 dark:hover:text-zinc-100 leading-none">×</button>
          </span>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <input className={`${input} w-56`} list={opts ?? undefined} value={add} placeholder="Add…"
          onChange={e => setAdd(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); put(); } }} aria-label={`Add to ${role.label}`} />
        <button className={btn} onClick={put} disabled={!add.trim()}>Add</button>
      </div>
    </div>
  );
}
