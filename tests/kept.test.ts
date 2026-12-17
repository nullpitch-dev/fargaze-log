// 16 Dec (Design §15.24, Hyoje): the menu pages behave like tabs — kept once visited, back
// where they were left, reloaded only after a save (Now: every return).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { changesData, createKeptStore, keptOf, menuHref } from '@/lib/kept/store';

test('only the five menu pages are kept; their sub-pages are not', () => {
  assert.equal(keptOf('/insights'), '/insights');
  assert.equal(keptOf('/entry'), '/entry');
  assert.equal(keptOf('/entry/new'), null);
  assert.equal(keptOf('/records/abc'), null);
  assert.equal(keptOf('/admin'), null);
});

test('a write is a change; reads, checks, previews and the offline pack are not', () => {
  assert.equal(changesData('GET', '/api/calendar?from=1'), false);
  assert.equal(changesData('POST', '/api/entry/records'), true);
  assert.equal(changesData('PATCH', '/api/records/abc'), true);
  assert.equal(changesData('DELETE', '/api/entry/plans/abc'), true);
  assert.equal(changesData('PUT', '/api/insights/how-often'), true);
  assert.equal(changesData('POST', '/api/entry/offline'), false);
  assert.equal(changesData('POST', '/api/entry/check'), false);
  assert.equal(changesData('POST', '/api/entry/overlaps/check'), false);
  assert.equal(changesData('POST', '/api/records/abc/preview'), false);
  assert.equal(changesData('POST', '/api/records/replace/preview'), false);
  assert.equal(changesData('POST', '/api/admin/lists/places/missing'), false);
  assert.equal(changesData('POST', '/api/push'), false);
  assert.equal(changesData('POST', 'https://log.fargaze.co/api/entry/stamps'), true);
  assert.equal(changesData('POST', 'https://maps.googleapis.com/x'), false);
});

test('back to a page: no reload unless something was saved since; Now always', () => {
  const s = createKeptStore();
  assert.equal(s.shownAgain('/insights'), false);          // nothing saved: as left, no requests
  assert.equal(s.shownAgain('/entry'), true);              // Now: every return
  s.changed('/calendar');                                  // saved on Calendar
  assert.equal(s.shownAgain('/calendar'), false);          // Calendar showed it already
  assert.equal(s.shownAgain('/insights'), true);           // the others reload once
  assert.equal(s.shownAgain('/insights'), false);
  s.changed(null);                                         // saved on a form (not a kept page)
  assert.equal(s.shownAgain('/calendar'), true);
  assert.equal(s.get().rev['/insights'], 1);
  assert.equal(s.get().rev['/calendar'], 1);
});

test('a menu item goes back where its page was left; the current page → its plain address', () => {
  const s = createKeptStore();
  s.leftAt('/calendar', '/calendar?view=week&date=2026-12-01');
  assert.equal(menuHref('/calendar', '/insights', s.get()), '/calendar?view=week&date=2026-12-01');
  assert.equal(menuHref('/calendar', '/calendar', s.get()), '/calendar');
  assert.equal(menuHref('/search', '/insights', s.get()), '/search');
});

test('a draft (§15.26): the form pages; one draft, let go on save / discard', async () => {
  const { isFormPath, formHref } = await import('@/lib/kept/store');
  assert.ok(isFormPath('/entry/new') && isFormPath('/entry/edit') && isFormPath('/records/abc') && isFormPath('/entry/plan/abc'));
  assert.ok(!isFormPath('/records/changes') && !isFormPath('/records/replace') && !isFormPath('/entry') && !isFormPath('/calendar'));
  assert.ok(formHref('/entry/edit?plan=1') && !formHref('/search?q=x') && !formHref(null));
  const s = createKeptStore();
  s.draftIs('/entry/new', true, '식사');
  assert.deepEqual(s.get().draft, { url: '/entry/new', dirty: true, label: '식사' });
  s.dropDraft('/records/other');                 // not this draft: kept
  assert.ok(s.get().draft);
  s.dropDraft('/entry/new');
  assert.equal(s.get().draft, null);
});

test('one-off notes (?saved=…) are never part of where a page was left', async () => {
  const { withoutOneOff } = await import('@/lib/kept/store');
  assert.equal(withoutOneOff('/entry?saved=record&id=abc'), '/entry');
  assert.equal(withoutOneOff('/entry?deleted=p1&from=repeat'), '/entry');
  assert.equal(withoutOneOff('/calendar?view=week&date=2026-12-01'), '/calendar?view=week&date=2026-12-01');
  const s = createKeptStore();
  s.leftAt('/entry', '/entry?saved=record&id=abc');
  assert.equal(menuHref('/entry', '/calendar', s.get()), '/entry');
});

test('Back onto a form: an old form is stepped over; its own pop-up closing is not (17 Dec)', async () => {
  const { stepsOver } = await import('@/lib/kept/store');
  const form = '/entry/edit?id=1', draft = (dirty: boolean) => ({ url: form, dirty, label: 'x' });
  assert.equal(stepsOver(form, form, draft(false)), false);            // a drop-down closed, nothing changed yet
  assert.equal(stepsOver(form, form, null), false);
  assert.equal(stepsOver('/search', form, null), true);                // an old form: stepped over
  assert.equal(stepsOver('/search', form, draft(false)), true);
  assert.equal(stepsOver('/search', form, draft(true)), false);        // the waiting draft
  assert.equal(stepsOver('/search', '/calendar', null), false);        // not a form
  assert.equal(stepsOver(form, form, null, true), true);               // two old entries of one form
  assert.equal(stepsOver('/search', '/entry/edit?id=1&back=/calendar', { url: '/entry/edit?id=1&back=%2Fcalendar', dirty: true, label: 'x' }), false);
});
