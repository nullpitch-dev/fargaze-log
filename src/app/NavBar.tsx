'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { isFormPath, keptStore, menuHref, type KeptPath } from '@/lib/kept/store';

interface Pin { slug: string; title: string }

export default function NavBar() {
  const pathname = usePathname();
  const kept = useSyncExternalStore(keptStore.subscribe, keptStore.get, keptStore.get);
  const go = (p: KeptPath) => menuHref(p, pathname, kept);

  function navClass(path: string) {
    const isActive = pathname.startsWith(path);
    return `text-sm transition-colors ${
      isActive
        ? 'text-stone-900 dark:text-zinc-100 font-bold'
        : 'text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-100'
    }`;
  }

  // The bar stays at the top (16 Dec): its height (with the offline banner above it) as
  // --top-bar, for what else sticks to the top of the page and for scrolling things into view.
  const barRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const box = barRef.current?.parentElement;
    if (!box) return;
    const set = () => document.documentElement.style.setProperty('--top-bar', `${box.offsetHeight}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  // ── Gear menu: All master lists + the lists pinned on /admin (#67) ─────────
  // openOn = the page the menu was opened on; moving to another page closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const [pins, setPins] = useState<Pin[] | null>(null);
  const [pinsError, setPinsError] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const close = () => setOpenOn(null);

  // Read the pins each time the menu opens, so a star just ticked on /admin shows.
  function toggle() {
    if (open) { close(); return; }
    setOpenOn(pathname);
    setPinsError(false);
    fetch('/api/admin/pins')
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then(d => setPins(d.pins))
      .catch(() => setPinsError(true));
  }

  // Close on a click or tap outside, and on Esc.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpenOn(null);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpenOn(null); };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const item = (href: string) =>
    `block px-4 py-2 text-sm transition-colors ${
      pathname === href
        ? 'text-stone-900 dark:text-zinc-100 font-semibold bg-stone-50 dark:bg-zinc-800'
        : 'text-stone-700 dark:text-zinc-200 hover:bg-stone-50 dark:hover:bg-zinc-800'
    }`;

  // A form waiting with unsaved changes (§15.26): a strip under the bar to go back to it.
  const draft = kept.draft?.dirty && !isFormPath(pathname) ? kept.draft : null;
  const discard = () => {
    if (draft && window.confirm(`Discard the unsaved ${draft.label}?`)) keptStore.dropDraft(draft.url);
  };

  return (
    <>
    <nav ref={barRef} className="border-b border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-6 py-3 flex items-center gap-8 max-[520px]:px-3 max-[520px]:gap-2.5 whitespace-nowrap shadow-sm dark:shadow-none">
      {/* Hidden on narrow screens (Fold 6 outer screen, ~344 px), so the bar fits and the page is not zoomed out */}
      <span className="text-sm font-semibold tracking-widest text-stone-400 dark:text-zinc-500 uppercase max-[520px]:hidden">
        FarGaze
      </span>
      {/* Today (#71; "Entry" until 12 Nov — Hyoje: the page is about today, entry is a small
          part of it): a word on every screen, first, as the app's main page. */}
      {/* Kept pages (§15.24, 16 Dec): each item goes back to where its page was left; the
          page you're on → its plain address. Scroll is put back by the shell, not Next. */}
      <Link href={go('/entry')} scroll={false} className={navClass('/entry')}>Now</Link>
      <Link href={go('/calendar')} scroll={false} className={navClass('/calendar')}>Calendar</Link>
      <Link href={go('/insights')} scroll={false} className={navClass('/insights')}>Insights</Link>
      <Link href={go('/search')} scroll={false} className={navClass('/search')}>Search</Link>
      <Link href={go('/spending')} scroll={false} className={navClass('/spending')}>Spending</Link>
      <div ref={menuRef} className="relative ml-auto flex items-center">
        <button
          type="button"
          onClick={toggle}
          title="Master lists"
          aria-label="Master lists"
          aria-haspopup="menu"
          aria-expanded={open}
          className={`${navClass('/admin')} p-1 -m-1 relative`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1.08-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1.08 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </button>

        {open && (
          <div
            role="menu"
            className="absolute right-0 top-full mt-3 w-56 z-50 py-1 bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 rounded-lg shadow-lg"
          >
            <Link href="/admin" role="menuitem" onClick={close} className={item('/admin')}>All master lists</Link>
            <Link href="/records/changes" role="menuitem" onClick={close} className={`${item('/records/changes')} flex items-center justify-between`}>
              Record changes
            </Link>
            <Link href="/records/replace" role="menuitem" onClick={close} className={item('/records/replace')}>Find &amp; replace</Link>
            <div className="my-1 border-t border-stone-100 dark:border-zinc-800" />
            {pinsError && <p className="px-4 py-2 text-xs text-red-600 dark:text-red-400">Could not load shortcuts</p>}
            {!pins && !pinsError && <p className="px-4 py-2 text-xs text-stone-400 dark:text-zinc-500">Loading…</p>}
            {pins && pins.length === 0 && (
              <p className="px-4 py-2 text-xs text-stone-400 dark:text-zinc-500">No shortcuts. Tap ☆ on a list to pin it.</p>
            )}
            {pins?.map(p => (
              <Link key={p.slug} href={`/admin/${p.slug}`} role="menuitem" onClick={close} className={item(`/admin/${p.slug}`)}>{p.title}</Link>
            ))}
          </div>
        )}
      </div>
    </nav>
    {draft && (
      <div className="border-b border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/60 px-6 max-[520px]:px-3 py-1.5 flex items-center gap-3 text-sm">
        <span className="text-amber-900 dark:text-amber-200 truncate">✎ Unsaved: <span className="font-medium">{draft.label}</span></span>
        <Link href={draft.url} scroll={false} data-kept-draft="1" className="ml-auto shrink-0 rounded border border-amber-300 dark:border-amber-800 px-2 py-0.5 text-amber-900 dark:text-amber-100 hover:bg-amber-100 dark:hover:bg-amber-900">Back to it</Link>
        <button type="button" onClick={discard} aria-label="Discard the unsaved form" title="Discard" className="shrink-0 text-amber-700 dark:text-amber-300 hover:text-amber-900 dark:hover:text-amber-100 px-1">×</button>
      </div>
    )}
    </>
  );
}
