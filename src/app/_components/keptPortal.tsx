'use client';

// Pop-ups drawn on document.body (createPortal) escape their page's box — so a kept page that
// is hidden (§15.24) would still show its open pop-up over the next page (Hyoje, 16 Dec: the
// Calendar's day pop-up on top of the edit form). keptPortal draws it only while its page is
// on screen; it comes back with the page, as left. Outside the kept pages: always drawn.

import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useShown } from '@/lib/kept/hooks';

function KeptPortal({ target, children }: { target: Element | DocumentFragment; children: ReactNode }) {
  return useShown() ? createPortal(children, target) : null;
}

/** createPortal, but hidden with its page. */
export function keptPortal(node: ReactNode, target: Element | DocumentFragment) {
  return <KeptPortal target={target}>{node}</KeptPortal>;
}
