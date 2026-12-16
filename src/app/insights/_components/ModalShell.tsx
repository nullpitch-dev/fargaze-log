'use client';
// src/app/insights/_components/ModalShell.tsx
//
// Shared centred modal, rendered through a portal on document.body so it
// escapes the widget card's overflow:hidden. Click the backdrop or the ×
// to close; clicks inside the panel do not bubble out to the backdrop.
//
// Extracted from DietWidget at v4.4, when ExerciseWidget needed the same
// shell. Same trigger that lifted Segmented out at v4.2 — a second widget
// wanting an existing control is a signal to extract it, not to copy it.

import React from 'react';
import { keptPortal } from '@/app/_components/keptPortal';
import { useBackToClose } from '@/app/_components/useBackToClose';

export function ModalShell({ title, onClose, children, actions }: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  /** Optional controls placed before the ×, e.g. the Calendar's ‹ › day arrows (#59). */
  actions?: React.ReactNode;
}) {
  // Back closes it (Hyoje, 12 Nov). Callers that close it and move on use closeModalThen.
  const dismiss = useBackToClose(onClose);
  if (typeof document === 'undefined') return null;
  return keptPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" onClick={() => dismiss()}>
      <div className="w-full max-w-lg bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 rounded-xl shadow-xl p-4 flex flex-col gap-3"
        onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-stone-900 dark:text-zinc-50 uppercase tracking-wide">{title}</p>
          <div className="flex items-center gap-1">
            {actions}
            <button onClick={() => dismiss()}
              className="text-stone-400 dark:text-zinc-500 hover:text-stone-700 dark:hover:text-zinc-200 text-lg leading-none ml-1">×</button>
          </div>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
