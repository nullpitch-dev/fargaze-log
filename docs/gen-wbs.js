const fs = require('fs');
const { Document, Packer, Paragraph, TextRun, LevelFormat, AlignmentType } = require('docx');
const H = require('./docx-helpers.js');
const { h1, h2, h3, p, note, bold, bullet, num, spacer, table } = H;

const PAGE = { size: { width: 12240, height: 15840 }, margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } };
const children = [];
const C = (...xs) => xs.forEach(x => children.push(x));


C(
  new Paragraph({ children: [new TextRun({ text: "FarGaze", bold: true, size: 48 })], spacing: { after: 120 } }),
  new Paragraph({ children: [new TextRun({ text: "Service Concept & Work Breakdown Structure", size: 32 })], spacing: { after: 60 } }),
  new Paragraph({ children: [new TextRun({ text: "Version 3.59  |  17 December 2026", size: 24 })], spacing: { after: 240 } }),
);

C(h1("Version History"));
C(table(["Version","Date","Headline"],[
  ["1.0","27 Apr 2026","Initial — concept, tech stack, WBS phases 1–5"],
  ["1.1","27 Apr 2026","Phase 2/3 subtasks; open questions"],
  ["1.2","28 Apr 2026","Phase 3 complete; migration archive-only"],
  ["1.3","29 Apr 2026","Phase 4 start; Atlas Search index"],
  ["1.4","30 Apr 2026","Spending-dashboard items added"],
  ["1.5","30 Apr 2026","Cost dashboard complete"],
  ["1.6","10 May 2026","Cross-activity filter"],
  ["1.7","14 May 2026","Widget framework & Insights dashboard"],
  ["1.8","15 May 2026","Sleep widget; global-filter redesign"],
  ["1.9","16 May 2026","Interactions Summary; chart colour template"],
  ["2.0","17 May 2026","Interactions Trend; shared chart library"],
  ["2.1","21 May 2026","Drinking widget Summary"],
  ["2.2","22 May 2026","Drinking Trend; CSS chart components"],
  ["2.3","4 Jun 2026","Food ingredient taxonomy (#60)"],
  ["2.4","5 Jun 2026","Drink ingredient taxonomy (#62)"],
  ["2.5","12 Jun 2026","Diet widget Summary (#61)"],
  ["2.6","20 Jun 2026","Diet widget Trend; CssRankFlowChart"],
  ["2.7","25 Jun 2026","Insights polish pass; bars.tsx; search phrase + sortable columns"],
  ["3.0","27 Jun 2026","Restructure: status snapshot, task lines cleaned of embedded history, backlog absorbs open questions; per-tab Interactions Method filter and search ingredient display recorded; mirrors Design Doc v4.0"],
  ["3.1","18 Jul 2026","Weight widget Summary complete (#54); #55 closed as covered by the Sleep widget; box-plot last-bucket values; mirrors Design Doc v4.1"],
  ["3.2","19 Jul 2026","#54 complete — Weight Trend shipped (metric=weight.trend, CssStackedAreaChart, three-state unit toggle); Segmented extracted to a shared component; weight-colors.ts extracted; inPlot gridline guard across all four CSS charts; mirrors Design Doc v4.2"],
  ["3.3","26 Jul 2026","#58 data preparation complete — source columns 부하/방식 added, exercise[].loadKg and exercise[].setStyle in Log.ts and rowToDocument.ts, fetch range A:CI, full re-migration verified; Google Calendar sync Apps Script write targets corrected to CG/CH; new Appendix A.6 on column-insertion safety. Widget design NOT started. Mirrors Design Doc v4.3"],
  ["3.4","29 Jul 2026","#58 Exercise widget COMPLETE \u2014 exercise.ts, stats/route.ts branch, ExerciseWidget.tsx, registered in page.tsx. ModalShell extracted from DietWidget; emphasizeLast added to CssVerticalBoxPlotChart. \uacc4\ub2e8 \uc624\ub974\uae30 \ucda9 records converted to \ubd84, so every item now carries one unit; the per-item table below is re-surveyed and the earlier counts were stale. \ucd1d CORRECTED \u2014 it marks a day total with an unknown set split, not a rest-pause set. Trend view and the load line deferred. Mirrors Design Doc v4.4"],
  ["3.5","7 Aug 2026","#58 Exercise Trend view COMPLETE \u2014 exercise-trend.ts (exercise.trend / exercise.itemTrend), ExerciseTrendView.tsx, ViewToggle wired into ExerciseWidget. Weight-style grain \u00d7 buckets window; frequency chart aligned over a five-zone Gantt-style item timeline grouped by activity.name; per-item modal averages per active day with the load line on a new CssTrendChart right axis \u2014 the v3.4 load-line deferral is resolved. CssTrendChart gained xBand, maxXLabels, showValues, compressXLabels, a two-line hover tooltip, tiled hover zones and index keys, all default-off or behaviour-preserving. Mirrors Design Doc v4.5"],
  ["3.6","11 Sep 2026","Drinking rest scoring REDESIGNED \u2014 a score belongs to a drinking day and equals the dry days directly before it; the first drinking day in the log has none; a fully dry bucket has no average and reports dryDaysAtEnd instead. Summary shares the scoring. Interactions and Drinking Trend converted to the Weight-style grain \u00d7 count window on the new shared trend-window.ts; metric=drinking.trend runs three bounded queries per request in place of three per bucket including an all-time scan \u2014 the summary's all-time scan went with it, clearing that deferral. Drinking charts converted (three lines, stacked areas, right-axis rest and duration lines). Shared hover card on CssTrendChart and CssDualLineChart; right-hand axis on CssStackedAreaChart; dotSize ladder. Mirrors Design Doc v4.6"],
  ["3.7","12 Sep 2026","#61 Diet Trend converted to the Weight-style grain × count window — metric=diet.trend (computeDietTrend) runs ONE bounded query for the whole window and buckets in memory, replacing the per-bucket path that re-queried records AND ingredient_master for every bucket; the four daily metrics become three-line charts, Spicy and Relation become stacked areas, Composition and People stay on the short 3/6/12 count; the trend view moved into its own DietTrendView.tsx with the tab state lifted into DietWidget so the fetch can pick the right count list. THREE data corrections: companions double-counted on every food-bearing record, post-midnight records dropped on the last day of any range, and absent spiciness read as not-spicy. The v3.6 label-grain deferral is cleared for Diet. Mirrors Design Doc v4.7"],
  ["3.8","13 Sep 2026","MIGRATION TIMEZONE BUG FOUND AND FIXED \u2014 parseDateTime read the wall clock in the migration machine\u2019s zone (Europe/London), displacing every datetime by the UK offset; the error cancelled on ordinary records and did NOT cancel across a UK clock change, corrupting eleven sleep durations by an hour INCLUDING Korean ones, and moving near-midnight summer records onto the wrong day (which silently affected Drinking and Diet day assignment). Fixed with Date.UTC; offsets now applied in computeTotalSeconds only. timezoneOffset parseInteger \u2192 parseNumber (IST 5.5 was truncated to 5). Full re-migration of all years, plus 23 source-sheet corrections. #53 SLEEP WIDGET REBUILT on seven explicit night-assignment rules \u2014 metric=sleep.summary and metric=sleep.trend on a shared buildSleepDays pass; Summary is four metrics with pies and day-aligned strips; Trend collapses three charts into one Session band with a right-axis duration line, plus Quality as a percent stacked area; Sleep joins the shared grain \u00d7 count window, the last widget to do so"],
  ["3.9","26 Sep 2026","#62 BOWEL MOVEMENT WIDGET — Summary COMPLETE, Trend not started. bowel.quality and bowel.characteristics now String[]; new Bowel sheet + bowel_score collection (allowed values AND scores; npm run migrate-bowel) and the daily migration rejects any bowel value not in it. Day-score index defined and verified on all years (mean movement score + frequency penalty −2 / −3, gap scale −1…−10, bad day below −3, scored from 2019-09-19). metric=bowel.summary, BowelWidget.tsx with a width-responsive layout; CssDailyChart hoverFor, Histogram hover + height, MetricPieBlock / HintLabel exported with unit and legendCols. Stale v3.7 footer corrected. Mirrors Design Doc v4.9"],
  ["3.10","27 Sep 2026","#62 BOWEL MOVEMENT WIDGET COMPLETE — Trend view shipped. metric=bowel.trend on the shared grain × count window, anchored at min(period end, yesterday); buildBowelTrend runs the Summary builder once per bucket, so Month buckets equal the Summary (verified on July 2021 and January 2026). BowelTrendView.tsx: Score, Per day, Gap, Duration, Quality (all nine values), How it went, Other signs (% of movements, not normalised) and Time of day. Summary: × marks days with no movement; Time of day labels read 5:00~. Shared charts, all additions default-off: CssDailyChart markerFor; CssTrendChart zones, notes, rightSeries.dim; CssStackedAreaChart zeroIsValue. CssTrendChart now thins labels before shortening them (year shown on each new year) and its hover card shows the full label. npm run build passed. Mirrors Design Doc v4.10"],
  ["3.11","28 Sep 2026","#59 CALENDAR COMPLETE — PHASE 4 COMPLETE. A Google-style Calendar page (first in the menu, the home page) with Day, Week, Month, Year and Schedule views and Search. Timed records are shown as moments in one display zone (the device’s by default, switchable, not remembered) — Google’s rule; all-day records stay on their dates. Reading & study periods share one row with a show/hide switch. Filters (time zone, activity type, categories with a 13-colour palette, hidden activity names — default 정식 운동, 약식 운동) are saved to the new calendar_settings collection. Search reuses 상세 검색 with contains matching, newest first, 200 shown. New APIs /api/calendar, /options, /settings, /record, /search; Log index on duration for records over 31 days. Detail pane shared with Search via src/app/_components/LogDetailPanel.tsx; Search’s garbled conditions hint fixed. Mirrors Design Doc v4.11 (§14)"],
  ["3.12","9 Oct 2026","#63 JOURNEYS (이동) WIDGET — Summary COMPLETE; Trend, geocoding and the map not started. Phase 5 postponed by Hyoje until a few more widgets have tested whether the data supports analysis. Transport data surveyed and cleaned in the sheet (all checks at zero except confirmed intentional cases); consecutive legs joined into journeys (30-min rule); new favorite_place collection + FavoritePlace sheet + npm run migrate-favorite-place; metric=transport.summary; JourneysWidget with Overview, Commute, Getting home and Places. Global filter now opens on the month ending yesterday; todayStr uses the local date. Mirrors Design Doc v4.12 (§9.3.8, §6.10, §12.6)"],
  ["3.13","18 Oct 2026","#63 JOURNEYS GEOCODING, DISTANCE AND MAP COMPLETE; Trend view remains. New PlaceCoord sheet + place_coord collection + npm run migrate-place-coord; scripts/geocode-places.ts searches OpenStreetMap (Kakao and Google results may not be kept) and writes a CSV to paste into the sheet; Hyoje corrected 252 points; distance known for 80% of journeys in the first month checked. Speed check drops impossible legs and lists them as a correction to-do. Places tab: Google Maps map, missing-places pop-up, 4 : 6 lists. #64 Insights widget groups (foldable, per-device fold state). Mirrors Design Doc v4.13 (§6.11, §9.2.1, §9.3.8, §12.7)"],
  ["3.14","19 Oct 2026","#63 JOURNEYS WIDGET COMPLETE — Trend view shipped. metric=transport.trend on the shared grain × count window (to yesterday); transport.ts split into a once-only preparation and a per-period cut, so every bucket is the Summary for its dates. Five tabs: Per day, Mix (Purpose / Method), Commute (Session band + distance), Getting home (Latest / Average / Earliest), People (rank flow + Relation filter). Speed check RESTORED — written for v3.13 but lost before the push; now flags 3 legs, all at 라비에벨. Three-line charts in Diet, Drinking and Journeys list Max · Avg · Min in the hover card and legend. Map key moved to server-only GOOGLE_MAPS_BROWSER_KEY behind /api/maps-key (18 Oct). Mirrors Design Doc v4.14 (§2.4, §9.2, §9.3.8, Appendix B)"],
  ["3.15","22 Oct 2026","PHASE 5 (DATA ENTRY) STARTED by Hyoje. Plan agreed 19–20 Oct (Data Entry Plan document): master lists first, logs in the sheet while the app is built on a test database, Staging + edit feature + test sync, one flexible offline entry form, cutover on or before 1 Jan 2027. Step 1 DONE: nightly backups to Google Drive (GitHub Actions + rclone, 30 days) and a restore-to-test workflow; first restore matched all 12 collections. Atlas users backup-reader / test-restore; admin password rotated; public /privacy page for the published Google consent screen. Mirrors Design Doc v4.15 (§2.3, §2.4, §3.3, §12.8, §15, Appendix B)"],
  ["3.16","23 Oct 2026","#66 SHEET SURVEY COMPLETE (Design Doc §15.4). Read-only scripts/survey-sheets.ts; all 46,060 records pass the migration code, none refused, counts match. Full re-migration of ~2025, 2026 and every master list; all master lists in step. Field-group rules decided PER ACTIVITY (category as fallback). New scope: #67 — activities created only on the master page, and rename / merge / delete applied to historical records; #71 — open (History) and future (Future) records, and 심리 측정 as a field group with a one-off import of the Happiness tab (recommended, awaiting Hyoje)"],
  ["3.17","24 Oct 2026","#67 STEPS 1–2 OF 5 DONE (Design Doc §15.5, §6.3, §6.12). Admin pages /admin (gear icon) with one generic editor for 18 master lists: record counts, values missing from a list, add / edit / delete in place with server checks, change list with Mark repeated. reference_lists one document per value; three lists retired; activity names unique across categories. Data clean-up by one-off scripts (activity categories, cost categories, nutrient levels, a people method, historical-fill ingredient names; 휴대폰, 업무지인, SGD added). Lesson: master loaders and the survey never read row 1 — only the Cost tab had data there. Decided: the migration refuses unknown values and stops while any change is unticked (step 4); rename for activities and cost first; record offsets kept for good. Next: step 3, rename and merge"],
  ["3.18","25 Oct 2026","#67.3 RENAME, MOVE AND MERGE DONE for activities and cost categories (Design Doc §15.5.4): preview with records, years and numbered sheet steps; list, records and Calendar settings changed in one transaction; Undo until the next migration (a merge only before it is ticked). Names the code looks for are locked. The migration’s pending-change gate brought forward from step 4. Rule agreed: admin features that change past records are tried on fargaze-log-test first. Tested by Hyoje on fargaze-log-test. New backlog item: move the code’s fixed activity names into a per-user setting before English demo data. Next: step 4"],
  ["3.19","25 Oct 2026","#67.4 DONE (Design Doc §11.2, §11.6, §12): the migration reads and checks every row before deleting anything and stops on any value its master list does not have — every list with records, the same rule as the admin pages’ missing-values box; also an activity with an empty or #N/A category and a value with an empty partner. --check (writes nothing, safe on production) and --full (replaces uncommenting ~2025). Master loaders and their npm scripts removed; §12 rewritten for /admin. First real run on fargaze-log-test. Next: #67.5 later; #68 Staging tab"],
  ["3.20","26 Oct 2026","#67.6 ADMIN USABILITY AND PLACE POINTS DONE (Design Doc §15.5.5–15.5.7, §6.13): gear menu with shortcuts pinned on /admin (admin_settings); menu bar fits the Fold 6 outer screen, removing the empty strip on every page; lists sort with case ignored. Place points: alphabet bar, Source hidden, Note narrow and not searched, a Records column (Place / From / To with 집 / 회사 … resolved as Journeys does), rename and merge with records and favourite places following, delete refused when a period names the place, Map pop-up on Google Maps and 📍 Here. Usage counting rebuilt for the Atlas free-tier 100 MB $group limit. Tested by Hyoje on fargaze-log-test. Place names leave #67.5. Next: #68 Staging tab"],
  ["3.22","26 Oct 2026","#68 STAGING MIGRATION DONE (Design Doc §11.7): a Staging tab in the Archive file, left of 2026; npm run staging [-- --check] only adds records — it stops on an unticked change, a refused row, a food or drink without ingredients (shared rule for the entry app), a record twice in Staging or one already in the database (activity + title + start + end), and warns about a record missing from its year tab; one transaction. Both migrations now also refuse an alcohol unit or amount without its item. Tested on fakes, then by Hyoje on fargaze-log-test and production (26 Oct); the full check passes every row"],
  ["3.23","26 Oct 2026","#69 REDUCED AND DONE: no sync script — local dev reads the test database from .env.development.local, scripts stay on production, test is refreshed by restore-test.yml (Hyoje: the sync was only a way to check test data). #73 BROUGHT FORWARD AND BUILT (Design Doc §11.8): tab names from the Archive file, checked against the stored archive year (admin_settings.archiveUntil, default 2025); daily migration rebuilds every year tab; a record in the wrong tab is refused; npm run migrate -- --full --rollover after the January merge. Order now: #73 → #70 → #71 → #72 → #74. Estimate for cutover by 1 Jan: about 55%"],
  ["3.24","27 Oct 2026","#73 DONE (production check passed 26 Oct; reminders 12 Dec rehearsal, 1 Jan add 2027, 2 Jan merge and roll over). #70 EDIT FEATURE DESIGNED with Hyoje (Design Doc §15.6): the form edits the record’s own shape, checks on the record, one change-list line per changed cell naming the item or people group, one tick per save, deleted records to log_trash, bulk Find & replace for text fields without a master list. Step 1 of 5 built: the single-record API"],
  ["3.25","27 Oct 2026","#70 step 1 DONE (production check passed; 28 broken-time records fixed in the sheet; full migration recalculated weekdays). Step 2 BUILT: bulk Find & replace API (Design Doc §15.6.3)"],
  ["3.29","8 Nov 2026","#70 EDIT FEATURE DONE: step 4, the Find & replace page, tested on the test database and pushed 8 Nov (Design Doc v4.29 §15.6.3); items can be replaced as part of the text, with a guard for ingredients; sheet steps show bold counts and copy the Find / Replace text with a click; all-day records resolve favourite labels at midday; Place points Delete counts as the list does. Next: #71, the entry app"],
  ["3.30","8 Nov 2026","67.5 DONE: rename and merge for the nine reference lists, past records following (Design Doc v4.30 §15.5.11), for Hyoje’s People-type clean-up (친목 → 친구, 업무친목 → 업무친구, 업무지인 merged into 업무친구); tested on the test database and in production 8 Nov. New 67.9: rename for ingredients, alcohol items and bowel values, the first job after cutover. #71 entry-app design started and parked"],
  ["3.31","10 Nov 2026","#71 STEPS 1 AND 2 DONE (Design Doc v4.31 §15.7): the entry API (8 Nov) and the /entry pages (9–10 Nov), tested by Hyoje on test.log.fargaze.co — Home with Coming up / In progress / Done / Ongoing, New, Copy recent, Stamp, plans with Start now / Done as planned / Done now, drafts, the planned end, long-press menus, Calendar plans, npm run plans. Left in step 2: the Repeats page, Required / Shown on /admin/activity. Next: step 3, offline"],
  ["3.32","12 Nov 2026","PILOT GO-LIVE 10 NOV AND #71 STEP 3 (OFFLINE) DONE 11–12 NOV (Design Doc v4.32 §15.7.5–15.7.8): Hyoje enters real records with the app in production; offline is on in production from 12 Nov (the app opens offline; new entries, stamps and Today's buttons wait in an outbox and are sent in order). Step 4's trial is replaced by this real use. Also: Entry renamed Today; Calendar layering, a 3-day view, new looks for records / plans / records still going; Back closes pop-ups; pills and a picker sheet instead of drop-downs; Insights include today; Vercel moved to Dublin (speed); the HTTP 500s fixed. Repeats page moved to after cutover. Next: #72 export (it ends the double entry), then History / Future import and #74. Estimate for cutover by 1 Jan: about 90%"],
  ["3.33","14 Nov 2026","#72 EXPORT DONE (13 Nov) AND THE SHEET FROZEN (#74, 14 Nov) — Design Doc v4.33 §15.8. A separate FarGaze Export spreadsheet holds the whole history, one tab per year, in the year-tab layout (CJ record id, CK planned end); npm run export rewrites only the changed year tabs, nightly by a GitHub Action at 02:53 UTC, --all by hand; every row is read back through the migration’s reader (46,484 records exact). The Archive file’s 2026 tab is frozen as ~2026.11.13; Hyoje no longer repeats records in the sheet. The export file separates with • and ‖, so the app accepts commas, + and |. The sheet-repeating features are removed (Mark repeated, steps, counts); the change list stays as history with Undo. Also: Ended at start, = Start, Done by start time, Copy in the record pane, plans in Copy recent, + New ▾ on the Calendar, a one-row Food & drink, activities by the last 30 days, End follows Start (§15.7.10)"],
  ["3.59","18 Dec 2026","Item 105 added: regression checks — the save-rules table, the 18 Dec audit and its fixes (Design Doc v4.99, §15.31)."],
  ["3.58","18 Dec 2026","Item 104 added: How Long Split | Sum (Design Doc v4.94, §15.30)."],
  ["3.57","18 Dec 2026","Item 103 added: Started at… / Done at… / Ended at… on Now (Design Doc v4.93, §15.29)."],
  ["3.56","18 Dec 2026","Item 102 added: multi-day all-day plans and records on Now, and why On phone kept a save (Design Doc v4.91, §15.28)."],
  ["3.55","17 Dec 2026","Item 101 added: cross activity colours on Now, and the drop-down jump fixed (Design Doc v4.90, §15.25.3, §15.26.1)."],
  ["3.54","17 Dec 2026","Item 100 added: sweep and efficiency review (Design Doc v4.89, §15.27); 83 updated (160 tests)."],
  ["3.53","16 Dec 2026","Item 99 added: a kept draft (Design Doc v4.86, §15.26); 83 updated (159 tests)."],
  ["3.52","16 Dec 2026","Item 98 added: cross activity of a new record (Design Doc v4.83, §15.25); 83 updated (158 tests)."],
  ["3.51","16 Dec 2026","Item 97 added: kept pages — the menu like tabs (Design Doc v4.81, §15.24), built 16 Dec; 83 updated (154 tests)."],
  ["3.50","14 Dec 2026","Item 96 added: plan notifications (Design Doc v4.80, §15.23), built 14 Dec; old item 5 (push reminders), descoped from the MVP, is done as 96; 83 updated (150 tests)."],
  ["3.49","11 Dec 2026","Brought up to date with 6–11 Dec (Design Doc v4.49–v4.72): items 87–95 added (pane and all-day plans, form and Now page, cards follow renames and How Long, Now speed and chart loops, base currency and new rows on top, portions with pins, offline edits, the 11 Dec connection incident fix, the Since Then badge); 83 now 130 tests; 84 the demo design started (Design Doc §15.22). The Data Entry Plan document retired (Hyoje 11 Dec: go-live was weeks ago); Design Doc §15 is the record. Offline testing in the field is ongoing use, not an item (Hyoje)."],
  ["3.48","5 Dec 2026","86. Overlaps as layers and Time Use Split | Sum (Design Doc v4.48 §15.17): interrupt / share / in the background chosen per record, form questions, one-tap default, Today tags and End when paused, pane Split row, export CL / CM, npm run overlaps; Calendar return for record edits; 75 tests"],
  ["3.47","5 Dec 2026","“Favourite places” renamed “Place labels” on /admin; Place suggestions rank by use alone, labels no longer first (Design Doc v4.47)"],
  ["3.46","4 Dec 2026","Time Use Summary: the bar follows Category | Activity; activities in their own colours; 90% shown first (Design Doc v4.46 §15.12.2)"],
  ["3.45","4 Dec 2026","Repeats across time zones (Design Doc v4.45 §15.16.7): a plan made to repeat is kept as the first occurrence only on one of the rule’s dates; Coming up judges a plan’s day where the viewer is; 48 tests"],
  ["3.44","4 Dec 2026","The form’s suggestions clear at once after any rename, merge, Find & Replace or Undo (Design Doc v4.44 §15.16.6, which also writes down how the suggestions work); 46 tests"],
  ["3.43","4 Dec 2026","81. Korean names as per-user settings done (Design Doc v4.43 §15.16, §6.16): 35 settings on /admin/names, Hyoje’s names as defaults, renames move the settings, open plans, repeat rules and the Calendar’s Hide list, locks removed, screen text in English. Repeats with an end made in full; repeat shown in the detail pane; Insights compact filter and Fold / ↑ Top; Time Use 80 / 90 / 100%. 82. Production fixes 2–3 Dec (End date, wrong zone code warning, stamps on a weak signal, “On phone” after End now). 83. Permanent tests (npm test). Next: the demo site"],
  ["3.42","29 Nov 2026","Improvements of 29 Nov done (Design Doc v4.42 §15.15): Time Use (nested records, 기록 / 기념 left out, 간식, a records pop-up, fixed colours); Insights placeholders and groups; Today (End now on a slow signal, needs details, all-day Done); the form (Now colour, keyboard dates, copying future plans); the Calendar’s time zone remembered; Repeat in short months. Exercise items in the picker and a 5y/3y toggle dropped (Hyoje)."],
  ["3.41","28 Nov 2026","Two more new widgets done (Design Doc v4.41 §15.13, §15.14): 78. How Often (was Frequencies) — every N days over 5y / 3y / 1y / 6m / 3m / 1m and the days since, in a bar chart per item; 79. Since Then — time since the first or the last record, with a note near round numbers. One shared Add pop-up (search over category › activity › title; items: activity, title, or an activity’s titles containing a keyword); cards kept in the new insight_settings collection. The Time Use group renamed Time & Habits and holds all three."],
  ["3.40","28 Nov 2026","Widget improvements done (Drinking Summary / Trend, Exercise cell pop-up, Interactions on the record as the unit with mixed slices, Count / Time, Relation filter and By activity; Design Doc v4.40 §15.11); one duration format for every page; new widget 77. Time Use, Summary and Trend (§15.12). The new widgets are now three: Time Use done, Frequencies and Since then next"],
  ["3.39","27 Nov 2026","Vercel Pro taken after the free CPU ran short; the background work cut (prefetch off on Today, rarer offline warm-ups, no middleware for /api) (Design Doc v4.39 §15.9.7). Daily-use items: the Repeat number boxes, Copy recent’s red / blue Now, swipe on the Calendar and Today’s side calendar, the side calendar’s height and its ☰ filters (§15.7.15, §15.10.2). Phase 5 being wrapped up: next the widget improvements, two new widgets, the Korean names as settings, a demo site with mock data, then marketing material"],
  ["3.38","26 Nov 2026","75 DONE: Google Calendar sync from the app — a tick on the form, one way to the Family calendar, a plan’s event moving to its record, old Apps Script events taken over when changed, nightly check (Design Doc v4.38 §15.9); tested by Hyoje on production. 76 DONE: the Calendar’s Hide list — ‘category – activity | All’ for records, plans or both, replacing the category ticks; hidden activities and colours moved to /admin/calendar-settings (§15.10). Waiting to send drops a refused press settled elsewhere (§15.7.15). The build kept under its memory limit (§15.9.6)"],
  ["3.37","25 Nov 2026","67.9 DONE: rename and merge for ingredients, alcohol items and bowel values, past records and open plans following (Design Doc v4.37 §15.5.12) — to be tried on the test site first. Entry app speed and weak signal (§15.7.14): in-app taps no longer hang, Copy recent’s results saved offline, the form’s lists kept so New / Edit open at once, Today’s reads together with two new indexes"],
  ["3.36","25 Nov 2026","REPEATS COMPLETE (Design Doc v4.36 §15.7.12): a record’s edit form can make it repeat (the record counts as the first occurrence), and shows the repeat a record came from; Today’s long press on a repeating plan deletes this event, this and following, or all events. #71 has no repeat work left"],
  ["3.35","25 Nov 2026","REPEATS DONE, AS GOOGLE CALENDAR DOES THEM (Design Doc v4.35 §15.7.12): set on the New form and a plan’s form (Daily, Weekly, Monthly by day or weekday, Annually, Every weekday, Custom…), changed or deleted with This event / This and following / All events; the separate Repeats page is dropped. Beyond Google: yearly on a lunar date (설, 추석, birthdays, 제사), monthly on day N moved off a weekend to the Friday before or the Monday after, and Count as done; monthly and yearly repeats made about 13 months ahead. Calendar (§15.7.13): Day / 3 days / Week overlaps drawn the Google way (columns, layered only where titles don’t clash, widened over free columns); Back skips a saved form; Calendar search as Schedule or Month, open plans included under Coming up and counted apart. Left in #71: making an existing record repeat; the scope question on Today’s long-press Delete"],
  ["3.34","22 Nov 2026","IMPROVING WHILE RUNNING (Design Doc v4.34 §15.7.11): Required / Shown on /admin/activity (17 Nov) — the last open item of #71 step 2; instant Start / End on Today with refused presses kept in Waiting to send; faster offline fallback; a side calendar on Today and a date navigator for Day / 3 days / Week; Calendar Rows for 평일 업무 and 음료 at home / work done alone; a record still going whose start moves ahead goes back to Coming up; fixes for plan editing, overdue plans, spaces in Place, the Places map. Next: the Repeats page"],
  ["3.28","7 Nov 2026","67.8 place details “A - B” DONE (pushed 7 Nov): the longest name with a point wins, counts ‘(N with details)’, renames carry everything under the name. Place points page tools from Hyoje’s testing: Changed column, foldable parts, Missing points with + Add point, Exclude / Put back and Rename for a name with no point (Design Doc v4.28 §15.5.9–15.5.10). Next: #70 step 4, the Find & replace page"],
  ["3.27","7 Nov 2026","#70 step 3 DONE (pushed 7 Nov): the edit page /records/<id> with English labels, checked as you type, plain change lines with an × to put each back, a Saved screen with Mark repeated and Undo, and the Record changes page (brought forward from step 4) in the gear menu with a count. New rules from Hyoje’s testing: Relationship follows People (the sheet’s formula), a people group needs a name, a 이동 record needs its whole journey (Staging too). Step 4 is now the Find & replace page only (Design Doc §15.6)"],
  ["3.26","5 Nov 2026","#70 step 2 DONE. 67.7 place points after Hyoje’s trip DONE: search, tapped places, one Use this point and name button, no sheet steps for place points (Design Doc §15.5.8). 67.8 place details “A - B” AGREED, to build after #70 step 3 (§15.5.9)"],
  ["3.21","26 Oct 2026","WIDGET DAILY STRIPS (Design Doc §9.3.3, §9.3.4, §9.3.9), a quick improvement before #68: Diet’s Spicy days strip replaced by Daily diet · carbs (carbs-index bands, per-record tooltip with 인분 and 🌶); Drinking gains a Daily drinking strip (drinks bands, per-record tooltip). Strips and calendars in Diet, Drinking, Exercise and Sleep cover the whole period with future days marked; the calendar pop-up marks months (bold ‘Oct 1’, stepped boundary line). Checked by Hyoje. Next: #68 Staging tab"],
],[1100,1300,6960]));
C(spacer());

// 1. SERVICE CONCEPT
C(h1("1. Service Concept"));
C(h2("1.1 Overview"));
C(p("FarGaze is a personal life analytics platform where users log their daily activities, habits, finances and life events, then explore their data through beautiful visualisations and historical search."));
C(h2("1.2 Core Value Propositions"));
C(
  bullet("Log — Simple daily data entry (web + mobile)"),
  bullet("Visualise — Charts and trends over time"),
  bullet("Discover — Find facts from history"),
  bullet("Migrate — Import existing Excel / Google Sheets data"),
);
C(h2("1.3 Target Users"));
C(
  bullet("People who already track life data in spreadsheets and want a better experience"),
  bullet("People who want to start tracking their life systematically"),
);
C(h2("1.4 Monetisation & Platforms"));
C(
  bullet("Subscription model — Free trial period (TBD)"),
  bullet("Web application + Mobile application (iOS & Android, TBD)"),
);

// 2. TECH STACK
C(h1("2. Tech Stack"));
C(table(["Layer","Technology","Rationale"],[
  ["Frontend","Next.js + Vercel","Familiar stack, fast deployment"],
  ["Authentication","Auth.js (NextAuth)","Flexible, works well with Next.js"],
  ["Database","MongoDB Atlas","Flexible schema per user, multiple collections"],
  ["Search","MongoDB Atlas Search","Full-text search across all log fields"],
  ["Hosting","Vercel","Already in use, auto-deploy from GitHub"],
  ["Mobile","TBD (React Native or PWA)","To be decided in later phase"],
],[2400,3000,3960]));
C(spacer());

// 3. DEVELOPMENT APPROACH
C(h1("3. Development Approach"));
C(
  bullet("Build for yourself first, but with architecture that scales to other users"),
  bullet("No throwaway code — every line counts toward the real product"),
  bullet("Data entry is last, not first — migration covers immediate need"),
  bullet("MVP = usable by Hyoje, extensible for others"),
);
C(p("Phases 1 through 5 constitute the MVP."));

C(h1("4. Status Snapshot"));
C(p("At-a-glance progress. This is the single source of truth for status — the design doc carries spec only."));
C(table(["Phase","Status","Detail"],[
  ["1 — Base Infrastructure & Auth","\u2705 Complete","Subscription-architecture placeholder still pending"],
  ["2 — Data Structure Design","\u2705 Complete","Schema, supporting collections, Mongoose models"],
  ["3 — Migration Tool","\u2705 Complete","Delete-all + re-insert; incremental sync deferred to post-MVP"],
  ["4 — Analytics & Search","\u2705 Complete","Done: search, cost dashboard, Interactions / Drinking / Diet / Weight / Exercise widgets (all with Summary and Trend), food + drink ingredient taxonomies. Done: Drinking rest-scoring redesign + Interactions and Drinking trend windows (11 Sep), Diet (12 Sep). Done: migration timezone fix + #53 Sleep rebuilt on night-assignment rules (13 Sep) — Sleep was the last widget still on the old 3/6/12 selector, so every widget is now on the shared window. Done: #62 Bowel Movement Summary (26 Sep) and Trend (27 Sep). Done: #59 Calendar with Search (27–28 Sep). Done after completion: #63 Journeys Summary (6–9 Oct), geocoding + distance + map (9–18 Oct), Trend (18–19 Oct); #64 Insights widget groups (9 Oct)"],
  ["5 — Data Entry","Cutover done 14 Nov 2026","Started 19 Oct 2026; plan in Design Doc §15 and the Data Entry Plan document. The entry app in daily use from 10 Nov; export done 13 Nov; the sheet frozen 14 Nov. Continuous improvement while running"],
],[2900,1700,4760]));
C(spacer());
C(p([new TextRun({ text: "Current focus: ", bold: true }), new TextRun("Phase 5 (data entry), started 19 Oct after #63 Journeys was completed. Backups are done (22 Oct) and the sheet survey is done (23 Oct). #67, the master lists in the database with one generic admin editor, is in progress: steps 1–4 of 5 done 25 Oct (step 4: the migration refuses unknown values; master loaders removed); on 26 Oct the admin pages gained a gear menu with pinned shortcuts and place points gained record counts, rename and merge, and a map (67.6); rename for the reference lists followed on 8 Nov (67.5, for the People-type clean-up); ingredients, alcohol items and bowel values come after cutover (67.9). #68, the Staging tab and migration, was done on 26 Oct: day to day, new records go up by npm run staging. #69 was reduced the same day: local dev reads the test database, refreshed from the nightly backup, with no sync script. #73, the year rollover, was brought forward and done on 26 Oct so the one hard deadline is safe. #70, the edit feature, was designed on 27 Oct; its single-record and bulk Find & replace APIs are done (5 Nov) and so is the edit page with Record changes (7 Nov); place details (67.8) were done the same day, and the Find & replace page on 8 Nov, which completes #70. #71, the entry app, was designed on 8 Nov; its steps 1 (API) and 2 (the /entry pages, now called Today) were built and tested 8–10 Nov, real use in production began on 10 Nov (the pilot go-live), and step 3, offline, was built 11–12 Nov and switched on in production (Design Doc §15.7). The app is stable and in daily use; the sheet is still kept by hand as the backup. #72, the export, was built and proven on 13 Nov, and the sheet was frozen at midnight 13/14 Nov (#74): records now live only in the app, with a nightly copy in the FarGaze Export spreadsheet (Design Doc §15.8). The sheet-repeating features were removed on 14 Nov. Since then, improvements from daily use (17–22 Nov, Design Doc v4.34 §15.7.11): Required / Shown on /admin/activity, instant Start / End, a side calendar on Today, a date navigator. Repeats were built 24–25 Nov on the form itself, as Google Calendar does them, with lunar dates and a weekend shift (Design Doc v4.35 §15.7.12), and the Calendar’s Day / Week drawing was rewritten the Google way. 67.9 renames were done 25 Nov. Google Calendar sync from the app (#75) and the Calendar’s Hide list (#76) were done on 26 Nov; swipe and the side calendar’s filters on 27 Nov. The widget improvements and three new widgets (Time Use, How Often, Since Then, in a “Time & Habits” group) were done 27–28 Nov. Next: the Korean names as settings, a demo site with mock data and marketing material.")]));

C(h1("5. Work Breakdown Structure"));
C(p("\u2705 = Complete   \u2B1C = Pending   DESCOPED = out of MVP scope. Each line states current state, not how it evolved (see the changelog for history)."));

C(h2("Phase 1 — Base Infrastructure & Authentication \u2705"));
C(
  bullet("\u2705 1. Next.js project setup"),
  bullet("\u2705 2. Vercel deployment pipeline"),
  bullet("\u2705 3. MongoDB Atlas cluster setup"),
  bullet("\u2705 4. MongoDB connection utility (src/lib/mongodb.ts)"),
  bullet("\u2705 5. Connection verified on localhost and production"),
  bullet("\u2705 6. Auth.js (NextAuth) installation"),
  bullet("\u2705 7. Google OAuth setup and configuration"),
  bullet("\u2705 8. Session management via Auth.js"),
  bullet("\u2705 9. Domain setup (log.fargaze.co)"),
  bullet("\u2705 10. Environment variables configured on Vercel"),
  bullet("\u2B1C 11. Subscription architecture placeholder"),
);

C(h2("Phase 2 — Data Structure Design \u2705"));
C(
  bullet("\u2705 1. Source data analysis — reviewed 7 years of Google Sheets data"),
  bullet("\u2705 2. MongoDB schema design for log collection (70+ fields)"),
  bullet("\u2705 3. Multi-value field design (comma/pipe matching → arrays of objects)"),
  bullet("\u2705 4. Entry state logic design (future/ongoing/completed — dynamic computation)"),
  bullet("\u2705 5. Supporting collections schema design (5 collections)"),
  bullet("\u2705 6. Incremental sync strategy design — DESCOPED (deferred to post-MVP)"),
  bullet("\u2705 7. Deduplication strategy finalised — delete-all + re-insert"),
  bullet("\u2705 8. Data Design & Requirements Document created"),
  bullet("\u2705 9–14. Mongoose models: Log, CostMaster, ActivityMaster, ReferenceList, TimezoneMaster, ExchangeRate"),
);

C(h2("Phase 3 — Migration Tool \u2705"));
C(
  bullet("\u2705 1. Google Sheets API credentials setup"),
  bullet("\u2705 2. Google Sheets API connection utility"),
  bullet("\u2705 3. Row filtering logic (skip #N/A, Preset, blank activity)"),
  bullet("\u2705 4. Data transformation utilities"),
  bullet("\u2705 5. Migration script for supporting collections"),
  bullet("\u2705 6. Migration script for log collection"),
  bullet("\u2705 7. Bulk insert (delete-all + re-insert, no deduplication check)"),
  bullet("\u2705 8. Write back DB_Status/DB_ID — DESCOPED (deferred to post-MVP)"),
  bullet("\u2705 9. Migration statistics report (total, skipped, inserted, errors)"),
  bullet("\u2705 10. Incremental sync tool — DESCOPED (deferred to post-MVP)"),
  bullet("\u2705 11. Migration fix: filter 등 token from people[].target during parsePeople()"),
);

C(h2("Phase 4 — Analytics & Search \u2705"));
C(
  bullet("\u2705 41. Schema: duration.totalSeconds (d/h/m/s removed)"),
  bullet("\u2705 42–44. rowToDocument.ts + Log.ts updated; full re-migration"),
  bullet("\u2705 45–46. Atlas Search index (log_search) defined and created"),
  bullet("\u2705 47. GET /api/search — keyword search, field conditions with per-field exact-phrase, date range, regex fallback"),
  bullet("\u2705 48. Search aggregation — sum / average / min / max for numeric fields"),
  bullet("\u2705 49. Search UI — search box, advanced filters, aggregation cards, tri-state sortable result table, detail panel (food/drink ingredients shown inline)"),
  bullet("\u2705 50. Auth middleware — all pages protected"),
  bullet("\u2705 51. Codebase cleanup — dead files removed"),
  bullet("\u2705 52. Cost analysis dashboard"),
  bullet("\u2705 53. Widget framework & Insights dashboard — see sub-items"),
  bullet("\u2705 56. Interactions widget — Summary + Trend + per-tab Method filter — see sub-items"),
  bullet("\u2705 57. Drinking widget — Summary + Trend (9 metrics) — see sub-items"),
  bullet("\u2705 60. Food ingredient taxonomy — see sub-items"),
  bullet("\u2705 61. Diet widget — Summary + Trend (8 tabs) — see sub-items"),
  bullet("\u2705 62. Drink ingredient taxonomy — see sub-items"),
  bullet("\u2705 54. Weight widget — Summary (box plot + body composition) and Trend (stacked area) both complete — see sub-items"),
  bullet("\u2705 55. Average bed-time widget — CLOSED as covered by the Sleep widget (Summary bedtime + Trend › Session); no separate widget will be built"),
  bullet("\u2705 58. Exercise widget — Summary complete (per-item box plots, all-time bests, daily charts in a modal); Trend view deferred — see sub-items"),
  bullet("\u2705 59. Calendar view — Day, Week, Month, Year and Schedule views plus Search, following Google Calendar (27–28 Sep) — see sub-items. Design Doc §14"),
  bullet("\u2705 62. Bowel Movement (배변) widget — Summary (26 Sep) and Trend (27 Sep) complete — see sub-items. Source columns BJ (량) / BK (질) / BL (특징) → bowel.amount / .quality / .characteristics. NOTE: #62 is also the number of the drink ingredient taxonomy item — the two are unrelated"),
  bullet("\u2705 63. Journeys (이동) widget — Summary (9 Oct), geocoding + distance + Places map (18 Oct) and Trend (19 Oct) complete — see sub-items. Design Doc §9.3.8"),
  bullet("\u2705 64. Insights widget groups — foldable groups (Health: Inputs / Outcomes, Work & Social, Places & Travel), fold state per device, folded groups not loaded (9 Oct). Design Doc §9.2.1"),
);
C(h3("Sub-items for #58 (Exercise Widget):"));
C(p("Data preparation, the compute module, the API branch and the Summary view are all complete and in use. The Trend view is deferred and has no agreed design. Design Doc \u00a79.3.6 carries the full widget specification and the reasoning behind each decision."));
C(bold("Done — source data"));
C(
  bullet("\u2705 Two new columns inserted at BU (부하) and BV (방식) in all five sheets; every column after them shifts by two; total 86"),
  bullet("\u2705 Exercise item names and units cleaned in the sheets"),
  bullet("\u2705 27 부하 values and 51 총 markers entered"),
  bullet("\u2705 activity.name keeps three values: 근육 운동 / 계단 오르기 / 유산소 운동. 계단 오르기 stays on its own because it is both cardio and leg strength — settled, do not fold it into 유산소 운동"),
  bullet("\u2705 달리기 and 달리기(Treadmill) stay as two separate items — outdoor and treadmill running are different — settled"),
  bullet("\u2705 Leg extension stays in English, although every other item name is Korean — settled"),
);
C(bold("Done — schema and migration"));
C(
  bullet("\u2705 Log.ts — exercise[].loadKg (Number) and exercise[].setStyle (String) added to both ILog and LogSchema"),
  bullet("\u2705 rowToDocument.ts — every index after col 71 shifted by +2; loadKg (72) and setStyle (73) read per item. Both are repeated across plus-split items, not divided the way amount is"),
  bullet("\u2705 scripts/migrate.ts — fetch range widened from A:CG to A:CI"),
  bullet("\u2705 Full re-migration of ~2025 and 2026; 43,123 documents, unchanged total"),
  bullet("\u2705 ~2025 block re-commented after the re-migration, so the daily run stays incremental"),
  bullet("\u2705 scripts/check-exercise-fields.ts — confirms both fields reached MongoDB. Result: 27 loads (Leg extension 40/45/50kg, 스쿼트 10kg) and 51 총 markers, matching the sheets exactly"),
  bullet("\u2705 Google Calendar sync Apps Script — getRange write targets moved from 83/84 to 85/86 (CG / CH). The staging formula rewrote itself; the script did not. See Design Doc §13"),
);
C(bold("Known facts about the data"));
C(p("Re-surveyed at v3.4 by scripts/inspect-exercise-units.ts, after the 층 to 분 conversion. These are measurements, not decisions. The counts quoted in v3.3 were taken before that conversion and before the 운동 scoping was tightened, and are superseded."));
C(table(["Item","Unit","Records","Days","With load","총"],[
  ["턱걸이","개","411","207","0","19"],
  ["딥스","개","295","115","0","8"],
  ["계단 오르기","분","283","247","0","0"],
  ["걷기","km","68","68","0","0"],
  ["팔굽혀펴기","개","62","61","0","19"],
  ["스쿼트","개","33","33","15","5"],
  ["달리기","km","22","22","0","0"],
  ["스텝퍼","분","17","17","0","0"],
  ["Leg extension","개","12","12","12","0"],
  ["요가","분","4","4","0","0"],
  ["매달리기","초","2","1","0","0"],
  ["달리기(Treadmill)","km","1","1","0","0"],
],[2400,1200,1440,1440,1440,1440]));
C(spacer());
C(table(["Fact","Value"],[
  ["Exercise entries","1,210 within activity.category = 운동, one item per document"],
  ["Distinct items","12"],
  ["Distinct units","4 — 개 813, 분 304, km 91, 초 2. One unit per item, from v3.4. The units are not comparable to each other"],
  ["duration.totalSeconds coverage","100% — every exercise record now carries a duration (was 42.9% at v3.3)"],
  ["Records with a load","27 — Leg extension 12 (40/45/50kg) and 스쿼트 15 (10kg) only"],
  ["총 markers","51 — 턱걸이 19, 팔굽혀펴기 19, 딥스 8, 스쿼트 5. setStyle takes exactly two values across the collection: null (1,159) and 총 (51)"],
  ["Multi-record days","Only 턱걸이 and 딥스 hold more than one record per day; together they are 58% of all records"],
  ["Records outside activity.category = 운동","6 rows contain 걷기 under 문화/취미 and 육아. These are excluded from the widget and from the table above"],
  ["Per-year spread","2019: 105, 2020: 671, 2021: 185, 2022: 90, 2023: 1, 2024: 0, 2025: 83, 2026: 79 (v3.3 figures, not re-surveyed)"],
],[3400,5960]));
C(spacer());
C(note("Note: 2020 alone holds 55% of all records, and 2023–24 is almost empty. The item vocabulary differs on each side of that gap — 턱걸이 and 딥스 before, 스텝퍼 after. Treat this as three separate periods of practice, not one continuous habit."));
C(bold("Done \u2014 widget"));
C(
  bullet("\u2705 src/lib/insights/exercise.ts \u2014 computeExerciseSummary. ONE unbounded fetch of every \uc6b4\ub3d9 record with the period cut in memory, because the personal bests are all-time and the rest is period-scoped. No MongoDB date filter is used at all; dates are compared as YYYY-MM-DD strings built from start.year/month/day"),
  bullet("\u2705 stats/route.ts \u2014 metric=exercise.summary branch, summary mode only"),
  bullet("\u2705 ExerciseWidget.tsx, registered in the page.tsx WIDGETS array"),
  bullet("\u2705 Summary \u2014 period counter and HeatStrip opening a CalendarHeatmap modal, then a two-column grid of item blocks carrying an all-time bests line, one chart per box, and the period total. Tapping a block opens a modal with the daily-total chart and, where it differs, the biggest-set chart"),
  bullet("\u2705 ModalShell extracted from DietWidget to _components/ModalShell.tsx \u2014 a second consumer, so extracted rather than copied, per A.1"),
  bullet("\u2705 emphasizeLast added to CssVerticalBoxPlotChart, defaulting true so no existing call site changes; Exercise passes false because Set and Day are categories, not periods, and bolding the last of them means nothing"),
  bullet("\u2705 \ucda9 semantics established and documented \u2014 a day total with an unknown set split, NOT a rest-pause set. Excluded from the Set box, dailySetMax and bestSet; included in the Day box, total and bestDay"),
);
C(bold("Done \u2014 Trend view (7 Aug, v3.5)"));
C(
  bullet("\u2705 src/lib/insights/exercise-trend.ts \u2014 computeExerciseTrend (frequency + grouped item timeline) and computeExerciseItemTrend (per-item bucket averages), same unbounded-fetch, cut-in-memory approach as the Summary; the \ucd1d marker is named DAY_TOTAL_MARK here, not the old misnomer"),
  bullet("\u2705 stats/route.ts \u2014 one branch for both metrics; resolves the Weight-style grain \u00d7 buckets window with anchor min(end of selected period, today) and the start snapped to a bucket boundary"),
  bullet("\u2705 ExerciseTrendView.tsx \u2014 owns its own fetches; grain \u00d7 count controls with Weight's exact options and defaults; resolved-range line; frequency chart hidden at day grain; five-zone timeline (\u22645 / \u226435 / \u226465 / \u226495 / >95%) as opacity steps on the Summary's pinned accent, grouped under activity.name headers, zero-day items hidden, per-cell hover tooltip (n/bucketDays days + bucket name)"),
  bullet("\u2705 Per-item modal \u2014 averages per ACTIVE day (intensity, not volume); Day total includes \ucd1d, Biggest set is max reps with ties to the heavier load and \ucd1d-only days excluded; collapse rule scoped to the window; load drawn dashed on the right axis, day-average load treats nulls as zero and never sums across sets"),
  bullet("\u2705 CssTrendChart extended for all of it \u2014 rightSeries/formatYRight (the dual axis the v3.4 deferral asked for), xBand for grid alignment, maxXLabels thinning, showValues off above 16 buckets with hover reveal, compressXLabels off so every printed label carries its year, two-line tooltip on a backdrop always above the dot, hovered column lifted over neighbours, hover zones one bucket wide, columns keyed by index. Every addition default-off or behaviour-preserving; Sleep and Drinking regression-checked twice"),
  bullet("\u2705 Verified in the browser across grains, counts, collapsed and multi-set items, \ucd1d-only stretches (2019 day totals with no biggest set), load pass-through, empty items and leading-trim behaviour"),
);
C(bold("Deferred \u2014 not built"));
C(
  bullet("\u2B1C Rename REST_PAUSE / restPauseCount / bestSetRestPause \u2014 misnomers left over from the earlier reading of \ucda9; the new exercise-trend.ts already uses DAY_TOTAL_MARK instead. bestSetRestPause is still computed and returned, but deliberately not rendered"),
  bullet("\u2B1C Set-box exclusion caption \u2014 present in the widget but near-unreachable, since it needs both a \ucda9 record and 3+ days for the item in the same period. Left as-is deliberately"),
  bullet("\u2705 RESOLVED v3.6 \u2014 Trend view labels derived from the CONTROL's grain, not the data's, so for one frame after a grain switch old buckets rendered under the new format. Interactions, Drinking and (v3.7) Diet all store the grain the SERVER echoed and format from that. Exercise still derives its labels from the control and should adopt the pattern when next touched"),
  bullet("\u2B1C Load line on the SUMMARY's daily modal \u2014 the Trend resolved the load line at bucket level; a daily load line remains unbuilt and its natural home is an optional second series on CssDailyChart"),
);
C(h3("Sub-items for #62 (Bowel Movement Widget):"));
C(p("Design Doc \u00a79.3.7 carries the full specification: the day-score index, the counting rules for each block and the reasons behind each decision."));
C(bold("Done — data"));
C(
  bullet("\u2705 Per-field coverage checked by year BEFORE designing (scripts/check-bowel-coverage.js): amount and quality 100%; characteristics complete only from 2019-09-19, so earlier empties are treated as unknown — the spiciness trap avoided"),
  bullet("\u2705 Source data cleansed and fully re-migrated by Hyoje; one stray 이동 record carrying bowel values corrected"),
  bullet("\u2705 bowel.quality and bowel.characteristics → String[] (Log.ts, parsePlusList in transform.ts, rowToDocument.ts); Search detail panel shows them comma-separated"),
  bullet("\u2705 Bowel sheet created (value | score pairs) and loaded into the new bowel_score collection by scripts/migrate-bowel-score.ts (npm run migrate-bowel)"),
  bullet("\u2705 Migration validates every bowel value against bowel_score — loadBowelVocabulary at start, BowelValidationError per row, same pattern as ingredients"),
);
C(bold("Done — index"));
C(
  bullet("\u2705 Movement score = amount + quality + characteristics; 편하게 raised to +5 so a perfect movement scores 10"),
  bullet("\u2705 Day score = mean movement score + frequency penalty (3rd −2, each after −3); days without −1/−3/−5/−7/−10; bad day below −3; calendar day; scored from 2019-09-19"),
  bullet("\u2705 Assessed quantitatively on all years with scripts/export-bowel.js before any API code: the first draft’s cliff at three movements removed; worst day moves a month’s average by 0.35 typically, 1.3 at most"),
);
C(bold("Done — widget"));
C(
  bullet("\u2705 src/lib/insights/bowel.ts — computeBowelSummary + pure buildBowelSummary; period to min(end, yesterday); crossActivities ignored on purpose"),
  bullet("\u2705 stats/route.ts — metric=bowel.summary; verified in the browser against predicted values (Sep 2026, 2025, all years)"),
  bullet("\u2705 BowelWidget.tsx registered after Sleep — header; Day score line with rich hover and bad-day zone; Per day / Gap / Duration histograms; Quality (½ / ⅓ split) and How it went pies with an Other signs list; seven fixed time-of-day groups"),
  bullet("\u2705 Layout tightened after first review — @container rows follow the widget’s width, 48px histograms, pie row always three columns, two-column legends; about 1,150px → 640px at two-column page width"),
  bullet("\u2705 Shared components extended, all default-off: CssDailyChart hoverFor; Histogram hover + height; MetricPieBlock / HintLabel exported from SleepWidget with unit and legendCols"),
);
C(bold("Done — Summary refinements (27 Sep)"));
C(
  bullet("\u2705 Day score: a day with no movement is drawn as a bold × (CssDailyChart markerFor), with a line in the heading hint"),
  bullet("\u2705 Time of day histogram labels read 5:00~, 7:00~ …"),
);
C(bold("Done — Trend view (27 Sep)"));
C(
  bullet("\u2705 Designed in plain English first; Hyoje replaced the proposed Frequency tab with three stacked areas (Per day, Gap, Duration) carrying the Summary’s criteria plus an average line, asked for Other signs and Time of day to be tried, and chose all nine Quality values and the bad-day share as the Score tab’s second line"),
  bullet("\u2705 bowel.ts — computeBowelTrend + pure buildBowelTrend: one buildBowelSummary per bucket, so no rule is restated; window to min(period end, yesterday); leading empty buckets dropped"),
  bullet("\u2705 stats/route.ts — metric=bowel.trend; verified in the browser: July 2021 and January 2026 buckets match their Summaries (worst days −39.5 and −20.4), Month × 120 gives 88 buckets from 2019-06, Week × 12 ends on a 6-day 26W39"),
  bullet("\u2705 BowelTrendView.tsx — Score, Per day, Gap, Duration, Quality, How it went, Other signs, Time of day; server-rendered with the real responses and eye-checked before delivery; Time of day legend shortened to start times after review"),
  bullet("\u2705 Shared components extended, all default-off: CssTrendChart zones, notes, rightSeries.dim; CssStackedAreaChart zeroIsValue. CssTrendChart x labels now thinned before shortening, and its hover card shows the full label — Diet and Drinking tooltips gain the year"),
  bullet("\u2705 npm run build passed"),
);
C(bold("Not built"));
C(
  bullet("\u2B1C Eye-check the Other signs and Time of day tabs over time and drop either if it does not earn its place (Other signs is mostly 복통 수반)"),
  bullet("\u2B1C Sheet checks raised during the survey: four 0-minute durations (2020-08-05, 2021-11-17, 2022-04-21, 2024-02-18); three over 60 minutes (2020-01-20, 2023-03-06, 2023-09-17); two fully empty records (2021-10-25, 2026-03-09); one 2023 record without characteristics"),
  bullet("\u2B1C Cause-and-effect links (diet timing, servings, caffeine cut-off, spiciness, ingredients, alcohol, exercise → Sleep, Bowel, Weight) — later, once the Calendar view exists. Keep daily figures easy to join by date"),
);

C(h3("Sub-items for #54 (Weight Widget):"));
C(
  bullet("\u2705 src/lib/insights/weight.ts — computeWeightSummary; collapseToDays() shared by the period query and the latest-ever lookup; buildComposition normalises bodyFatPercent and degrades to a weight-only bar"),
  bullet("\u2705 stats/route.ts — metric=weight.summary branch (summary mode only)"),
  bullet("\u2705 Summary — single-bucket box plot beside a merged BODY COMPOSITION block: AVERAGE and LATEST stacked bars sharing one scale, a delta strip between them, one shared legend"),
  bullet("\u2705 latest is NOT period scoped — the most recent measurement overall, so the comparison is 'now vs then' rather than a past month against its own last day; crossActivities still applies to both"),
  bullet("\u2705 No 6am day boundary — morning weigh-ins belong to their own calendar day"),
  bullet("\u2705 Weight-only (pre-InBody) ranges render an un-segmented bar rather than disappearing"),
  bullet("\u2705 CompositionRow measures itself via ResizeObserver to decide which figures fit inside each segment"),
  bullet("\u2705 Registered in page.tsx WIDGETS array (floor 1)"),
  bullet("\u2705 css-chart-components.tsx — non-compact CssVerticalBoxPlotChart prints max/avg/min values on the last bucket (name legend removed); tooltip gained P75/P25. Affects Diet Trend and Drinking Amt(day) — both verified"),
  bullet("\u2705 lib/insights/weight.ts — computeWeightTrend; one query for the whole span, bucketed in memory (a 400-bucket day request would otherwise be 400 round trips); buckets clamped at 400 server-side"),
  bullet("\u2705 stats/route.ts — metric=weight.trend branch; params granularity × buckets × optional end; responds under the key trend, not summary"),
  bullet("\u2705 Trend anchor = min(end of selected period, today). Anchoring on the newest weigh-in would hide a gap in readings; anchoring on today would override a deliberate past-period selection. Taking the earlier of the two satisfies both"),
  bullet("\u2705 Leading empty buckets trimmed; interior empty buckets kept and drawn as a break in the line"),
  bullet("\u2705 CssStackedAreaChart — new shared component: continuous total line plus a fill that starts where composition data begins; null-tolerant; absolute / percent modes; bands clipped to the plot box"),
  bullet("\u2705 WeightTrendView.tsx — one chart with a three-state unit control (Weight / kg / %), granularity and bucket-count selectors, ISO-to-short label conversion, resolved-range header clamped to today"),
  bullet("\u2705 kg mode sits on a zero baseline — a cropped axis pushed every internal stack boundary off-screen, leaving one band covering the plot. Weight mode restores the zoomed line the zero baseline flattens"),
  bullet("\u2705 Composition buckets average full-triple days only, so segments sum exactly to the bar. Where the total line and the fill top diverge, that divergence IS the pre-InBody boundary — deliberate, not to be reconciled"),
  bullet("\u2705 weight-colors.ts — SEG palette extracted from WeightWidget so the Trend view can import it without a circular dependency; stack order bottom-to-top matches the Summary bar left-to-right"),
  bullet("\u2705 Segmented extracted to _components/Segmented.tsx (generic over string | number); DietWidget migrated to the shared copy and re-verified"),
  bullet("\u2705 inPlot() gridline guard added to CssTrendChart, CssVerticalBoxPlotChart, CssStackedAreaChart and CssDailyChart — buildYTicks can return a tick above yMax and the unclipped plot painted it up into the widget header"),
  bullet("\u2705 x-label thinning changed to a fixed stride walked back from the newest bucket, and labels are thinned BEFORE being shortened — previously the one label carrying the year was often the one discarded, and pinned labels could collide"),
);
C(h3("Sub-items for #53 (Widget Framework):"));
C(
  bullet("\u2705 Two-dimensional analytics framework (subject domain × analytical floor)"),
  bullet("\u2705 WidgetCard shell — floor badge, title, loading/error state, action slot"),
  bullet("\u2705 Responsive CSS-columns layout (masonry; no gaps under shorter widgets)"),
  bullet("\u2705 Global filter bar — 4 time modes; cross-activity multi-select; Apply"),
  bullet("\u2705 Summary / Trend view toggle (Trend disabled in Period mode)"),
  bullet("\u2705 Chart colour template — useIsDark() + chartColors(isDark)"),
  bullet("\u2705 File structure — page.tsx split across _lib/, _components/, _widgets/"),
  bullet("\u2705 GET /api/insights/stats dispatcher — sleep, interactions, drinking, diet"),
  bullet("\u2705 Shared chart library — CssTrendChart, StackedBars, CssRankFlowChart, bars.tsx (Title/BarRow/BarSection), BoxPlot, Histogram, Treemap, CalendarHeatmap/HeatStrip, CssDailyChart, CssVerticalBoxPlotChart, CssDualLineChart, CssRestChart"),
  bullet("\u2705 MultiSelectDropdown — portal-rendered panel, edge/scroll/resize-aware"),
);
C(h3("Sub-items for #53 (Sleep Widget) — rebuilt v3.8:"));
C(
  bullet("\u2705 Migration timezone fix — parseDateTime rebuilt on Date.UTC; offsets applied in computeTotalSeconds only; parseNumber for fractional offsets; full re-migration of all years"),
  bullet("\u2705 Seven night-assignment rules agreed and verified against all 2,658 records before any API code was written — 2,642 nights, 8 naps, 2 timezone crossings, 1 at the 15-hour ceiling"),
  bullet("\u2705 buildSleepDays in sleep.ts — the single home of the rules; Summary and Trend both folded from it so they cannot drift"),
  bullet("\u2705 API: metric=sleep.summary — four metric blocks (average + three-way band counts) plus days[] for the strips"),
  bullet("\u2705 API: metric=sleep.trend — Weight-style grain \u00d7 count, ONE bounded query, grain echoed at top level, leading empty buckets trimmed"),
  bullet("\u2705 Summary rebuilt — four centred columns (heading, figure, pie, legend) over four day-aligned HeatStrips; threshold tooltips; quality as a percentage"),
  bullet("\u2705 Trend rebuilt — Session band on the existing CssDualLineChart (no new chart component needed) with the right-axis duration line; Quality as a percent stacked area in ordinal band order"),
  bullet("\u2705 Canonical worked examples implemented as a test fixture — any rule change must still reproduce them"),
  bullet("\u2B1C Retire metric=sleep.all and computeSleepSummaryLegacy with the other legacy trend paths"),
  bullet("\u2B1C Reference lines on the Session band — dropped for now; the old 23:00 / 06:00 baselines contradict the new band thresholds. Revisit only if the band proves hard to read"),
);
C(h3("Sub-items for #56 (Interactions Widget):"));
C(
  bullet("\u2705 API: interactions.summary — summary and trend modes"),
  bullet("\u2705 Summary — two-column stats grid (interactions | unique people, each Relation Type + Method) + full-width PeopleBars (top 10, ranks 1–5 / 6–10, jointly normalised, dominant-relation colour)"),
  bullet("\u2705 Trend — 5 tabs: Interactions, Unique, Relation, Method, People (rank-flow)"),
  bullet("\u2705 Per-tab Method filter — Summary and the Interactions/Unique/Relation tabs each carry an independent selection, recomputed server-side; the Method tab stays full; People keeps its own Relation + Method controls"),
);
C(h3("Sub-items for #57 (Drinking Widget):"));
C(
  bullet("\u2705 alcohol_conversion collection (54 rows, item × unit → drinks)"),
  bullet("\u2705 API: drinking.summary — 6am threshold, drinks stats, drinkType, occasions, companions, session time"),
  bullet("\u2705 API: drinking.summary trend mode — per-bucket fields incl. rest histogram"),
  bullet("\u2705 Summary — Drinking Days + Total Drinks, Drinks-Per-Day box plot, two-column bar block (Drink Type / Occasion | Relation / People), rest histogram, session time"),
  bullet("\u2705 Trend — 9 tabs: Freq, Amt(all), Amt(day), Type, Occasion, Relation, People, Rest, Session"),
  bullet("\u2705 CSS chart components — CssTrendChart, CssVerticalBoxPlotChart, CssDualLineChart, CssRestChart"),
  bullet("\u2705 Week-label compression; ISO-week calculation (Jan-4 reference); formatBucketLabel handles compressed labels"),
  bullet("\u2705 (v3.6) Rest scoring redesigned \u2014 buildRestEvents / dryDaysAt / averageScore in drinking.ts; a score belongs to a drinking day and equals the dry days directly before it; the first drinking day in the log carries none; a fully dry bucket has no average and reports dryDaysAtEnd instead"),
  bullet("\u2705 (v3.6) API: metric=drinking.trend \u2014 Weight-style grain \u00d7 count window via trend-window.ts; findPriorDrinkDate + fetchWindowDrinkingDays replace the all-time scans; three bounded queries per request (four with a cross-activity filter) in place of three per bucket"),
  bullet("\u2705 (v3.6) Summary shares the new scoring, which removed its all-time scan as well \u2014 the v3.5 deferral is cleared"),
  bullet("\u2705 (v3.6) Widget controls \u2014 grain \u00d7 count Segmented pairs importing WeightTrendView's option lists, a separate People count (3/6/12), the resolved-range line formatted from the SERVER-echoed grain, and the Period-mode disable removed"),
  bullet("\u2705 (v3.21, 26 Oct) Daily drinking strip under the drinks row — below 4 blue, 4–10 amber, over 10 red; tooltip with each record’s items and drinks; calendar pop-up. drinking.summary returns days and the whole period"),
  bullet("\u2705 (v3.6) Chart conversions \u2014 Amt(day) box plot \u2192 three lines; Type / Occasion / Relation \u2192 stacked areas; Rest \u2192 stacked area with a right-axis rest line, solid where a dry run ended and dashed through the dry-stretch markers; Session \u2192 right-axis duration line, arrows and captions dropped"),
);
C(h3("Sub-items for WBS #60 (Food Ingredient Taxonomy):"));
C(
  bullet("\u2705 Two-level taxonomy designed (level1 / level2): 62 level2 values across 14 level1 groups"),
  bullet("\u2705 ingredient_master collection + IngredientMaster.ts model; unique index { userId, level2 }"),
  bullet("\u2705 scripts/migrate-ingredient.ts — seeds ingredient_master from the Ingredient sheet"),
  bullet("\u2705 Log.ts: food.foods[].ingredients (String[]) via separate foodsItemSchema (drinks gained their own schema in WBS #62; alcohols unchanged)"),
  bullet("\u2705 transform.ts: parseFoodIngredients(), loadValidLevel2(), resetValidLevel2(), IngredientValidationError"),
  bullet("\u2705 rowToDocument.ts: foods post-processed through parseFoodIngredients (drinks added in WBS #62; alcohols never parsed)"),
  bullet("\u2705 migrate.ts: loadValidLevel2() awaited at startup; per-row try/catch skips + logs invalid ingredient rows"),
  bullet("\u2705 Parenthesis notation adopted in source data: 밥(쌀)+계란(계란); pipe separator inside parens"),
  bullet("\u2705 scripts/fill-historical-ingredients.ts: REVIEWED_MAP (1,156 entries, 6 review batches) + bestGuess fallback; modes --dry-run / --export-worklist / write; treats [\"Not Defined\"] as refillable"),
  bullet("\u2705 Historical fill: 6,154 documents / 15,375 food items, all with ingredients, 0 Not Defined"),
  bullet("\u2705 scripts/inspect-ingredients.ts, reconcile-foods.ts, scan-bad-parens.ts (survey / reconcile / legacy-paren cleanup)"),
  bullet("\u2705 Legacy descriptive parentheses cleaned ((국만)/(국물)/(밥만)/content lists); reconciliation 0 gap"),
  bullet("\u2705 alcohol_conversion 와인/ml row added; taxonomy renames (해물 육수, 채소 육수, 기타 해산물); 콩류/청국장 moved under 곡류"),
  bullet("\u2705 GET /api/search: mixed phrase (quoted) + free-token query via compound.must"),
);
C(h3("Sub-items for WBS #62 (Drink Ingredient Taxonomy):"));
C(
  bullet("\u2705 Extended ingredient_master with 음료 level1 (커피, 디카페인 커피, 보이차, 홍차, 녹차, 허브차, 탄산, 카페인, 기타 음료) and 당류 level1 (설탕/꿀 moved from 양념, 쨈 moved here, 초콜릿 added)"),
  bullet("\u2705 Log.ts: food.drinks[].ingredients (String[]) via new drinksItemSchema; alcohols left unchanged (no ingredients)"),
  bullet("\u2705 rowToDocument.ts: food.drinks post-processed through parseFoodIngredients (same .map() as foods); drink note tag preserved"),
  bullet("\u2705 scripts/fill-historical-drinks.ts: DRINK_MAP (278 reviewed entries) + 아이스/핫 normalisation + substring fallback; modes --dry-run / --export-worklist / write; treats [\"Not Defined\"] as refillable"),
  bullet("\u2705 scripts/inspect-drinks.ts; scan-bad-parens.ts extended to scan the drink column"),
  bullet("\u2705 Historical fill: ~5,006 documents / ~5,462 drink items, all with ingredients, 0 Not Defined; reconciliation 0 gap"),
  bullet("\u2705 Drink-specific mapping rules: 커피 implies caffeine; 카페인 for added-caffeine drinks; 탄산 = pure carbonated water (콜라→탄산|설탕, zero→탄산|기타 소스); sports/vitamin drinks→기타 음료|설탕; 보이차 kept as its own value"),
);
C(h3("Sub-items for WBS #61 (Diet Widget):"));
C(
  bullet("\u2705 API: diet.summary (computeDietSummary) — reuses assignDrinkingDate 6am boundary; food/drink-bearing fetch with 6h early lookback; ingredient_master level2→level1 join in JS; rangeStart/rangeEnd for the calendar"),
  bullet("\u2705 chart-colors.ts: CATEGORY_COLORS_LIGHT/DARK + categoryColors(isDark) — taxonomy-agnostic indexed palette (no group names in widget code)"),
  bullet("\u2705 Treemap.tsx — squarified treemap; ResizeObserver-measured CSS cells; top-N cap + 기타 (+N) rollup"),
  bullet("\u2705 CalendarHeatmap.tsx — CalendarHeatmap (Mon–Sun grid, modal) + HeatStrip (single-row inline strip)"),
  bullet("\u2705 css-chart-components.tsx: CssDailyChart added (avg line + zone bands + above-marker tooltip); CssVerticalBoxPlotChart gained formatY + height props"),
  bullet("\u2705 DietWidget.tsx Summary view: distribution box plots (Finish/인분/Carbs) with daily-line modals; spiciness strip + calendar modal; Food/Drink × Ingredients/Items treemap toggles; with-whom toggle (relation / companions); uppercase titles"),
  bullet("\u2705 Registered in page.tsx WIDGETS array (floor 1)"),
  bullet("\u2705 Trend view — 8 tabs: four daily metrics (Eating/Caffeine/Servings/Carbs), Composition (Food/Drink × Ingredients/Items toggles), Spicy, Relation, and People (CssRankFlowChart of top-7 companions with a client-side Relation filter); per-person people:{name:{category:count}} trend field; drink-only companions counted; \uc544\uce68 6am-rollback exception"),
  bullet("\u2705 (v3.7) API: metric=diet.trend — computeDietTrend takes the window resolved by trend-window.ts and runs ONE bounded query for it, assigning each record its diet day once and bucketing in memory. No ingredient_master lookup is needed, so the whole request is a single query at any bucket count. The legacy diet.summary&mode=trend path and computeDietTrendBucket survive until the old UI path goes"),
  bullet("\u2705 (v3.7) One shared per-record accumulator now serves the summary AND every trend bucket, so the two screens cannot drift apart on the 6am boundary, the \uc544\uce68 exception, the companion scope or the spiciness rule"),
  bullet("\u2705 (v3.7) CORRECTED — companions were counted TWICE for every food-bearing record: the block appeared once under the food-or-drink rule and again after the food-only cut, so meals outweighed drink-only events two to one in the relation split and the people ranking. Counted once now, and the Summary card numbers changed with it"),
  bullet("\u2705 (v3.7) CORRECTED — the fetch ended at the last day 23:59, so a post-midnight record on the FINAL day of a range was dropped. Interior days were always safe, because the next day records were already inside the range. Padded on both sides now, in the summary as well as the trend — the same fix drinking took at v3.6"),
  bullet("\u2705 (v3.7) CORRECTED — an absent food.spiciness value was read as L, so the whole stretch predating the field rendered as a full band of not-spicy. Only explicitly recorded days count now, and a bucket with none totals zero and draws as a gap"),
  bullet("\u2705 (v3.7) Widget controls — grain × count Segmented pairs importing the WeightTrendView option lists, a separate short count (3/6/12) for Composition and People, the resolved-range line formatted from the SERVER-echoed grain, and the Period-mode disable removed"),
  bullet("\u2705 (v3.7) Chart conversions — the four box plots → three lines each (Avg/Max/Min); Spicy → zero-based stacked area in the scale own band order; Relation → stacked area keeping the 100% mix; Composition and People unchanged on the short count"),
  bullet("\u2705 (v3.21, 26 Oct) Spicy days strip replaced by Daily diet · carbs — carbs index below 4 blue, 4–8 amber, over 8 red; tooltip lists each record with 인분 and 🌶; calendar pop-up. diet.summary returns days"),
  bullet("\u2705 (v3.21, 26 Oct) Shared strips: whole period with future days (‘not yet’) in Diet, Drinking, Exercise and Sleep; calendar pop-up marks months"),
  bullet("\u2705 (v3.7) DietTrendView.tsx rewritten; the trend tab, grain, count, short count and server-echoed grain now live in DietWidget, because the widget is what fetches and has to know which count list the active tab wants"),
);

C(h3("Sub-items for #59 (Calendar):"));
C(p("Built in steps on 27–28 Sep, each rendered with real API responses before delivery. Design Doc §14 carries the rules; this list is what exists."));
C(bold("Done — data and API"));
C(
  bullet("✅ /api/calendar: events touching a range in a display zone, or per-day counts (shape=days); candidate query with ±15 h padding, a 31-day look-back and a separate branch for longer records; diagnostics for verification"),
  bullet("✅ Log index { userId, duration.totalSeconds } for the 34 records longer than 31 days (reading and study periods; the longest 474 days)"),
  bullet("✅ /api/calendar/options, /settings (calendar_settings collection), /record, /search"),
  bullet("✅ Verified: Bowel July 2021 = 39 in Seoul time (equals the Summary), 36 in London time; noStart 0, noOffset 0; 주역 역전 found across its whole period"),
);
C(bold("Done — views"));
C(
  bullet("✅ Month: bars (all-day, 24 h+) and chips (start day only), lanes and +N more, full window height, ISO week column, time shown only in wide cells"),
  bullet("✅ Week and Day: 24-hour grid, pieces cut at midnight, 15-minute minimum, clusters with Google-style widening, strip with bars and reading, now line, ISO week in the corner"),
  bullet("✅ Year: twelve months, has-records numbers, the shared day pop-up; Schedule: one month as a list, Today always scrolls to today"),
  bullet("✅ Shared day pop-up with Reading & study, ‹ › and arrow keys, Open day; record clicks open the Search detail pane"),
  bullet("✅ Toolbar: collapsible filters (per device), Today, ‹ ›, month picker on the title, view switch; view and date in the address"),
);
C(bold("Done — filters and search"));
C(
  bullet("✅ Time zone picker (device by default, not remembered), activity type, Reading & study switch, categories with a 13-colour palette, Hidden activities folded at the bottom (default 정식 운동, 약식 운동) — all but the zone saved to the account"),
  bullet("✅ Search: toolbar box + 상세 검색 (기간 with its own 초기화, 필드 조건 rows, 제외 단어); contains matching, all words required, quoted phrases; newest first, 200 shown of up to 2,000; ← / Escape return; filters apply. Verified 42 / 39 / 6 against known counts"),
  bullet("✅ Menu order Calendar · Insights · Search · Spending; home page opens the Calendar"),
);
C(bold("Deliberately not done"));
C(
  bullet("DESCOPED for now — colouring days by a measure (Sleep, Bowel …) in Month and Year: too many colours hurt readability; revisit once everything else has settled"),
  bullet("DEFERRED — a 3-day view for phones (Hyoje will ask when needed)"),
  bullet("PHASE 5 — creating a record from an empty slot, moving one by dragging"),
);

C(h3("Sub-items for #63 (Journeys Widget):"));
C(bold("Done — data"));
C(
  bullet("\u2705 Survey (scripts/check-transport-data.ts): 8,297 이동 rows; From / To / Purpose / Method filled 99–100% every year; ReturnType only on legs arriving at 집"),
  bullet("\u2705 Clean-up in the sheet (scripts/check-transport-cleanup.ts): missing purpose / method / From / To, zero durations, overlaps and ReturnType placement all at zero; remaining flags confirmed intentional (회사차, 대리, 자전거 logged as 도보, dominant mode for combined legs, area names in Place, long drives); spelling variants standardised; 내집 → 라클라스 집; M5422 버스 → M5422번 버스"),
  bullet("\u2705 favorite_place: FavoritePlace sheet, model, parser with validation, npm run migrate-favorite-place; 11 rows (four homes, 회사, two sites, three cars)"),
);
C(bold("Done — API and Summary view"));
C(
  bullet("\u2705 Journeys from legs: 30-min gap, To = next From, same purpose, never across 집 (8,297 legs → 6,993 journeys); flights split out"),
  bullet("\u2705 Commute: 출근 = first commute of the day (moves between workplaces left out); 퇴근 incl. 퇴근길 식사 / 볼일 with the stop’s time removed (legs summed); 6 am rule for evening times"),
  bullet("\u2705 Getting home: All, From work, After work dinner, After dinner with friends; golf excluded from both dinner groups"),
  bullet("\u2705 metric=transport.summary with all / weekday / weekend blocks and a checks section"),
  bullet("\u2705 JourneysWidget: Overview (per-day figures, three pies with every category, Most often with), Commute (time strip by method combination), Getting home (box plots), Places (top lists)"),
);
C(bold("Done — geocoding, distance and map (9–18 Oct)"));
C(
  bullet("\u2705 Survey (scripts/check-place-names.ts): 1,801 names after favorite_place resolution; 3+ uses = 449 names, ~76% of legs; names used from 2+ homes are the same place, not chain branches (one name = one point)"),
  bullet("\u2705 Source chosen: OpenStreetMap (Nominatim), because Kakao and Google terms forbid keeping results; trial run on 448 names, then scripts/geocode-places.ts (near-home search, name tidying, branch-name fallback, cache)"),
  bullet("\u2705 PlaceCoord sheet + place_coord + npm run migrate-place-coord; homes, sites and personal places entered by hand; 252 points corrected by Hyoje"),
  bullet("\u2705 Distances: straight line by real names; kmCoverage shown as ‘% known’ (80% in the month to 13 Oct); Distance added to the Share by switch"),
  bullet("\u2705 Speed check: legs faster than their method allows get no distance; checks.tooFast lists the pairs (4 pairs over all history at first check). Lost before the 18 Oct push and RESTORED 19 Oct: 3 legs, all at 라비에벨"),
  bullet("\u2705 Places map on Google Maps (key restricted to log.fargaze.co + localhost, Maps JavaScript API only; billing account in KRW): dots by arrivals, lines by journeys, 5 labels, click to highlight, 50 km start view; missing-places pop-up with Copy names; 4 : 6 lists"),
);
C(bold("Done — Trend view (18–19 Oct)"));
C(
  bullet("\u2705 transport.ts split: prepareTransport (all-history work, once) + cutPeriod / blocksFor; Summary output unchanged, checked against the old code"),
  bullet("\u2705 transport-trend.ts + metric=transport.trend (default Month × 24, to yesterday, all / weekday / weekend per bucket); every month bucket equals the Summary for that month; Month × 120 in about 0.1 s"),
  bullet("\u2705 JourneysTrendView: Per day (Count / Time / Distance, ‘% known’, under 50% known = no point), Mix (Purpose / Method stacked shares), Commute (출근 / 퇴근 Session band + km per commute), Getting home (four groups, three lines), People (rank flow, short count, Relation filter)"),
  bullet("\u2705 No minimum count (one commute = a real band); empty buckets are gaps and lines stop at them; logging-free months before 19.06 dropped"),
  bullet("\u2705 Rows: pills + All / Wkday / Wkend, then the tab switches + grain × count, then the date range"),
  bullet("\u2705 Shared charts: CssTrendChart breakOnNull and listOrder (Diet, Drinking, Journeys list Max · Avg · Min); CssDualLineChart names and notes"),
  bullet("\u2705 Summary touches: commute ‘% known’, people per relation (most frequent relation shown), Most often with rows tightened"),
);
C(bold("Pending"));
C(
  bullet("\u2B1C Ongoing: correct points and add missing names (Design Doc §12.7 routine) — no fixed end. First fix: the 라비에벨 point (all 3 speed-check legs)"),
  bullet("\u2B1C Markers for the 2020 role change and the move to the UK on Month charts — on hold (Hyoje)"),
  bullet("\u2B1C Usage per car (내차 via favorite_place) — not a priority"),
);
C(note("Logging convention agreed: for 퇴근길 식사, log office → restaurant and restaurant → 집 both with purpose 귀가 and put 퇴근길 식사 후 귀가 on the last leg. 식음 is for 회식 and 친목. A meal after a late meeting is 퇴근길 식사 or 업무회식 as appropriate, not 근무 후 귀가."));

C(h2("Phase 5 — Data Entry (cutover done 14 Nov; improving while running)"));
C(p("Plan: Design Doc §15. (The Data Entry Plan document guided the work from 19 Oct to the go-live; retired 11 Dec 2026 — Hyoje.) Cutover done 14 Nov 2026."));
C(
  bullet("\u2705 65. Nightly backups to Google Drive and a rehearsed restore into fargaze-log-test (22 Oct) — Design Doc §12.8"),
  bullet("\u2705 66. Read-only survey: master tabs and the sheet columns that use them; typed vs formula columns; which columns each activity uses (23 Oct) — Design Doc §15.4, §10.1.5; full re-migration §11.6"),
  bullet("\u2B1C 67. Master lists out of the migration; one generic admin editor in production (replaces old item 6, master collection management UI). Activities are created only here; renaming, merging or deleting an activity or category is applied to historical records, and before cutover must also reach the sheet. IN PROGRESS — Design Doc §15.5:"),
  bullet("\u2705 67.1 List descriptions, change log (master_change), reference lists one document per value, read-only pages with record counts and missing values, Mark repeated (24 Oct)"),
  bullet("\u2705 67.2 Add / edit / delete in place with server checks and logged sheet steps; used and name columns locked (24 Oct)"),
  bullet("\u2705 67.3 Rename, move and merge for activities and cost categories: preview, sheet steps, records and Calendar settings changed in one transaction, Undo until the next migration; code names locked; pending-change gate in the migration (25 Oct, tested on fargaze-log-test)"),
  bullet("\u2705 67.4 Migration checks every row before deleting anything and refuses unknown values (all lists with records); --check and --full; master loaders removed (25 Oct)"),
  bullet("\u2705 67.5 Rename and merge for the nine reference lists, records following; dropdown combinations (가족|친목) follow; values the code looks for locked. Used for the People-type clean-up: 친목 → 친구, 업무친목 → 업무친구, 업무지인 merged into 업무친구 (8 Nov, Design Doc §15.5.11). Place names done in 67.6"),
  bullet("\u2705 67.6 Gear menu with pinned shortcuts; menu bar for narrow screens; case-insensitive order; place points — alphabet bar, record counts with favourite places resolved, rename and merge, Map and 📍 Here (26 Oct)"),
  bullet("\u2705 67.7 Place points after the trip: search on the map, tap a place’s icon, one ‘Use this point and name’ button, no sheet steps for place points (5 Nov, Design Doc §15.5.8)"),
  bullet("\u2705 67.8 Place details ‘A - B’: the longest name with a point wins, renames follow, counts and missing points, favourites too; with it the place points page tools — Changed column, foldable parts, Missing points with + Add point, Exclude / Put back and Rename for a name with no point (7 Nov, Design Doc §15.5.9–15.5.10)"),
  bullet("\u2705 67.9 Rename and merge for ingredients, alcohol items and bowel values, past records and open plans following (25 Nov, Design Doc v4.37 §15.5.12)"),
  bullet("\u2705 68. Staging tab and Staging migration, with the duplicate and year-tab checks — done 26 Oct (npm run staging; stops on a food or drink without ingredients, an alcohol unit without its item, a duplicate or a record already there; Design Doc §11.7)"),
  bullet("\u2705 69. Test database — reduced 26 Oct: local dev on fargaze-log-test (.env.development.local), refreshed by the restore-to-test workflow; no sync script"),
  bullet("\u2705 70. Edit feature with its change list — test database first, then production. Designed 26–27 Oct (Design Doc §15.6): one form on the record’s own shape (reused by #71), one change-list line per changed cell, deleted records to log_trash, bulk Find & replace for text fields. Steps: 1 single-record API (done 27 Oct) · 2 bulk API (done 5 Nov) · 3 edit page and Record changes (done 7 Nov) · 4 Find & replace page (done 8 Nov) · 5 test, then production (done 8 Nov)"),
  bullet("\u2B1C 71. Entry app: one flexible form (field-group rules per activity, category as fallback, seeded from the survey), offline-first PWA on Android, changeable start / end time zones, on the test database; comparison report against production (replaces old items 1, 2 and 4). Must cover open activities (History sheet) and future plans (Future sheet); 심리 측정 as one more field group with a one-off import of the Happiness tab (recommended, awaiting Hyoje)"),
  bullet("    71 progress (Design Doc §15.7): 1 entry API (done 8 Nov) · 2 /entry pages, now Today (done 9–10 Nov; Required / Shown on /admin/activity done 17 Nov; repeats done 24–25 Nov on the form, §15.7.12 — the Repeats page dropped; records and Today’s Delete done 25 Nov) · pilot go-live 10 Nov (real use in production) · 3 offline PWA (done 11–12 Nov, on in production 12 Nov) · 4 trial — replaced by the pilot · 5 History / Future already in the system (12 Nov), #72 and #74 done 13–14 Nov · improvements from daily use 13–14 Nov (§15.7.10)"),
  bullet("\u2705 72. Export from the database to a spreadsheet in the year-tab layout, proven on test — done 13 Nov (Design Doc §15.8): a separate FarGaze Export file with the whole history, one tab per year; changed years nightly (GitHub Action, 02:53 UTC), --all by hand; every row read back through the migration’s reader; • and ‖ as separators from 14 Nov"),
  bullet("\u2705 73. Year rollover: migration tab names from a setting; in early January merge 2026 into ~2025 → ~2026 and add a 2027 tab — brought forward and done 26 Oct (tab names checked against the stored archive year; wrong-tab records refused; npm run migrate -- --full --rollover; Design Doc §11.8); production check passed 26 Oct; reminders set for 12 Dec, 1 Jan and 2 Jan"),
  bullet("\u2705 74. Cutover — the 2026 tab frozen at midnight 13/14 Nov as ~2026.11.13; no January rollover (dropped 12 Nov; npm run migrate blocked); the sheet-repeating features removed 14 Nov (Design Doc §15.8.5). Left for Hyoje: stop the Google Calendar sync (Apps Script)"),
  bullet("\u2705 75. Google Calendar sync from the app — replaces the Apps Script (stopped 14 Nov): a ‘Google Calendar · Family’ tick on the form; one way (the app → Google) after each save, on Today / Calendar loads and nightly (Vercel Cron 03:17 UTC); a plan’s event moves to its record; old Apps Script events taken over when their record changes; npm run gcal checks the setup. Built and tested on production 26 Nov (Design Doc §15.9)"),
  bullet("\u2705 76. The Calendar’s Hide list — entries ‘category – activity’ or ‘category – All’ for records, plans or both, with the fixed switches (ticked = hidden), replacing the category ticks; Today’s Coming up unaffected; hidden activities and category colours on /admin/calendar-settings. Done 26 Nov (Design Doc §15.10)"),
  bullet("\u2705 Running on Vercel Pro (26 Nov) — the free plan’s 4 hours of Active CPU could not carry daily use; background work cut by half or more (Design Doc §15.9.7)"),
  bullet("\u2705 Daily-use improvements 27 Nov — Repeat number boxes, Copy recent’s red / blue Now, swipe on the Calendar (Day, 3 days, Week, Month, search Month) and Today’s side calendar, the side calendar’s height and ☰ filters (Design Doc §15.7.15, §15.10.2)"),
  bullet("\u2705 Widget improvements 27 Nov (Hyoje’s list) — Drinking Summary layout and Trend tabs; Exercise Trend cell pop-up by day; Interactions Summary and Trend on the RECORD as the unit (mixed slices “가족 + 친구”), rows lined up across, Count / Time, a Relation filter, By activity, 15 people; the shared pie legend to the right; one duration format (“2d 03h 05m”) for every page (Design Doc §15.11)"),
  bullet("\u2705 77. Time Use (new widget, 28 Nov) — recorded hours of the period and what they went on: overlaps split evenly, 평일 업무 / 휴일 근무 as background → 일상 업무, meals by cross activity, 타인 / (기간) / quiet 음료 / Hidden activities left out; switches 수면, 일상 업무, Category | Activity; Trend in hours per day (stacked area), tap a point for its breakdown (Design Doc §15.12)"),
  bullet("\u2705 78. How Often (new widget, 28 Nov; asked for as Frequencies) — one card per item: last done and a bar chart of every N days over 5y / 3y / 1y / 6m / 3m / 1m (days ÷ days done) and the days since, each bar with a dashed line across; counted by days on each record’s end day; today-based, 타인 counted. Items: an activity, a title (category › activity › title) or Contains (an activity’s titles containing a keyword); one shared Add pop-up with one search; cards kept in insight_settings until × (Design Doc v4.41 §15.13)"),
  bullet("\u2705 79. Since Then (new widget, 28 Nov) — time since the first record started or the last one ended (“8y 8m 25d”, days, the date) and a quiet note near round numbers (every 100 / 1,000 days, each year); the same items and pop-up as How Often (Design Doc v4.41 §15.14)"),
  bullet("\u2705 80. Improvements of 29 Nov — Time Use: a record wholly inside another takes its time in full, 기록 and 기념 left out, 간식 split by cross activity, a tap on an activity lists its records, colours that don’t move with the switches; Insights: Planned cards, Hobbies & Interests and Financial Status groups, Interactions in Time & Habits; Today: no flicker on End now, “needs details” for records ended before their details, Done for all-day plans; the form: Now colour on plans, keyboard dates, a copy of a future plan keeps its date; the Calendar keeps its time zone; Repeat on day 29–31 in shorter months (Design Doc v4.42 §15.15)"),
  bullet("DROPPED (Hyoje, 29 Nov): exercise items in How Often / Since Then (a title or Contains covers them) and a 5y/3y toggle"),
  bullet("\u2705 81. The names the code looks for as per-user settings (2–4 Dec, Design Doc §15.16): 35 settings in name_settings on /admin/names (Settings on /admin), Hyoje’s names as defaults; every page reads them; Korean screen text in English; a rename or merge moves the settings, open plans, repeat rules and the Calendar’s Hide list, and Undo puts them back; the code-name locks removed. With it: repeats with an end date or N times made in full (≤ 10 years / 1,000 plans), a Repeats row in the detail pane, the Insights compact filter and Fold / ↑ Top, Time Use’s 80% | 90% | 100% list (29 Nov), the sheet-era tab counts removed; (v3.44) the form’s suggestions clear at once after a rename; (v3.45) repeats across time zones: the first plan only on a rule date, Coming up by the viewer’s day; (v3.46) Time Use’s bar follows Category | Activity, 90% first; (v3.47) “Favourite places” → “Place labels”, Place suggestions by use alone"),
  bullet("    81 known limits: Find & Replace and currency renames don’t move name settings; an alcohol rename doesn’t change repeat rules"),
  bullet("\u2705 82. Production fixes 2–3 Dec: End date jumping to tomorrow while a time was typed; a zone code wrong for its date (BST in December) — swapped in the form when only its partner fits, else a warning on save; duplicate stamps and lost stamp notes on a weak signal; the service worker timer that showed “On phone” after every End now"),
  bullet("\u2705 86. Overlaps as layers and Time Use Split | Sum (5 Dec, Design Doc §15.17): Sum counts every record whole, Split counts every minute once; each overlap chosen by Hyoje on the later record — interrupt, share or in the background — by which activity mattered more (older records: the 29 Nov rule). The form asks (its own start; records starting during it); one-tap starts interrupt with Share instead; Today tags paused / shared / background, End when paused; the detail pane’s Split row; export CL / CM; npm run overlaps for reviewing recent days. Dropped on the way: a Parallel activities list, an interruptions list, a length rule. Also: a record’s Edit from the Calendar returns to its view and date"),
  bullet("\u2705 87. The pane and all-day plans (5–6 Dec, Design Doc §15.7, §15.17): the detail pane waits up to 0.8 s and is drawn whole (Repeats and Split rows in one answer); an all-day plan stays a plan until Done / Done now / Start now (all day OR sometime that day); form fixes (Return type only on 귀가 to 집, a cost with no amount in the home currency)"),
  bullet("\u2705 88. Form and Now page (8 Dec, Design Doc §15.18): Today renamed Now; counts on Stamps, Coming up, In progress and Done; folds kept per device; the name Stamp stays; small + Add links on heading lines; inputs ~30 px; × clears long boxes; Food: Type pills on the left, Carbs / Fat / Spicy on the right, the Whole meal tick saved, a Portions column"),
  bullet("\u2705 89. Cards follow renames, moves and merges, with undo (9 Dec); How Long (new widget, 9 Dec, §15.19): how long something usually takes, average and count per window; How Often and How Long windows before the item’s first day are n/a"),
  bullet("\u2705 90. Now page speed (9 Dec): the overlap tags no longer scan every record (new index {userId, end.datetime}; home ~50–90 ms); line charts no longer loop beside long gaps"),
  bullet("\u2705 91. Base currency as a setting (10 Dec, before the demo): default KRW, the demo GBP; new rows go on top (foods, drinks, alcohol, items, exercises, people groups)"),
  bullet("\u2705 92. Whole meal portions with pins (10–11 Dec, §15.18.2): typing a % pins a food, the others share the rest keeping their ratios; a new food shares only the unpinned part; Even link. Hyoje 11 Dec: no issue felt — done; a change will be a new request"),
  bullet("\u2705 93. Offline edits of what Now shows (11 Dec, §15.20): Now’s items open in /entry/edit with no or a weak signal; an edit waits in the outbox and is merged field by field (the phone wins). Field testing continues in daily use"),
  bullet("\u2705 94. The 11 Dec connection incident (§15.21): Atlas over its limits after the offline-edit warm-ups (per-item requests sent all at once by an old service worker). Fixed the same day after a written review Hyoje approved: one offline pack per changed Now (6 database calls whatever the number of items), no per-item jobs for the service worker, attachDatabasePool (idle connections close in 5 s), [db] log lines, the Calendar catch-up once per user, and home no longer sent twice per Now. Deployed; Atlas stable. A second free cluster for test.log and the demo deferred (Hyoje: the demo isn’t critical yet)"),
  bullet("\u2705 95. Since Then shows the Descriptive badge like the other widgets (was Facts; 11 Dec)"),
  bullet("\u2705 96. Plan notifications (14 Dec, §15.23): per plan, a 🔔 chip beside Google Calendar — At the start and / or 10 minutes before, Off by default; a repeat carries it. A per-minute check reads only plans whose alert is due (one indexed read a minute). Turned on per device on /admin/notifications. log only. Live once Hyoje adds the two VAPID keys"),
  bullet("\u2705 97. Kept pages (16 Dec, §15.24): the five menu pages behave like tabs — once visited they stay open and come back as left (filters, tabs, search, scroll) with no requests; after a save elsewhere they reload their data once; Now reloads on every return; the menu stays at the top"),
  bullet("\u2705 98. Cross activity of a new record (16 Dec, §15.25): a running 여행(기간) / 출장(기간) gives 여행 / 출장, else the record before carries over; Now shows the cross activity beside the place"),
  bullet("\u2705 99. A kept draft (16 Dec, §15.26): a form with unsaved changes waits while you check Calendar or Search; a strip under the menu brings it back"),
  bullet("\u2705 100. Sweep and efficiency review (17 Dec, §15.27): hidden pages stop measuring and close one-off menus; three indexes for queries by activity and by food / drink item"),
  bullet("\u2705 101. Cross activity colours on Now (17 Dec, §15.25.3), chosen in Names; fixed: the first pick in a form’s drop-down jumped to Now (§15.26.1)"),
  bullet("\u2705 102. Multi-day all-day plans and records on Now: Start / Started as planned / End (all day), Done only from the planned end day; On phone says why (18 Dec, §15.28)"),
  bullet("\u2705 103. Started at… / Done at… / Ended at… on Now: a day and time picked from the long-press menu (18 Dec, §15.29)"),
  bullet("\u2705 104. How Long: Split | Sum switch as Time Use’s (18 Dec, §15.30) — Split’s load to be measured in the logs"),
  bullet("\u2705 105. Regression checks: delivery rules, save-rules test table, audit of 18 Dec (§15.31)"),
  bullet("\u2705 83. Permanent tests: npm test (node:test via tsx, no database), 160 tests in tests/ (17 Dec); run before every build"),
  bullet("\u2B1C Wrapping up Phase 5 (Hyoje, 27 Nov): a restore rehearsal on fargaze-log-test (done 24 Nov, another queued 27 Nov); the widget improvements (done); three new kinds of widget (all done 28 Nov: Time Use, How Often, Since Then); the Korean names as settings (done 4 Dec); then the demo and marketing below"),
  bullet("\u2705 Before English demo data: the activity and category names the code looks for move into a per-user setting (agreed 25 Oct) — done as 81"),
  bullet("\u2B1C 84. Demo site with English mock data (design started 11 Dec, Design Doc §15.22): its own site and database; user id ‘demo’; visitors may change anything, rebuilt every night and topped up when opened; base currency GBP; English names through the name settings; sign-in through a list of allowed emails Hyoje manages (flow to be discussed after the mock data). Done before it: the ‘hyoje’ names in the routes (8 Dec), base currency (91)"),
  bullet("\u2B1C 85. Marketing material (after the demo)"),
  bullet("DESCOPED from MVP: old item 3, custom fields per user (single user); old item 5, push reminders — after cutover (done 14 Dec as 96)"),
);
C(spacer());

C(h1("6. Open Questions & Backlog"));
C(h2("6.1 Open Questions"));
C(table(["#","Question","Status"],[
  ["1","Free-trial period duration?","Open"],
  ["2","Subscription pricing?","Open"],
  ["3","Mobile — React Native or PWA?","Open"],
  ["4","AI provider for fact search / insight suggestions?","Open"],
  ["5","Data-retention policy?","Open"],
  ["6","Master collections — user-editable via UI in Phase 5?","Answered 19 Oct: yes — admin pages in production; the database becomes their truth (#67)"],
  ["7","Atlas Search index — dynamic mapping or explicit field mapping?","Open"],
  ["8","food.foods[].ingredients in the Atlas Search index, or analytics-only?","Open"],
],[700,5900,2760]));
C(spacer());
C(h2("6.2 Backlog (deferred / nice-to-have)"));
C(
  bullet("\u2B1C foodsItemSchema.amount String → Number — housekeeping; the API uses parseFloat, so non-blocking"),
  bullet("\u2B1C Drinking / Interactions Summary-vs-Trend colour sources differ (Summary uses barColors; Trend keeps its own) — intentional for now, may revisit"),
  bullet("\u2B1C Insights page: widgets render in fixed WIDGETS-array order. The CSS-columns layout repacks by height but there is no drag-to-reorder — the Cost dashboard has @dnd-kit + localStorage persistence that could be ported"),
  bullet("\u2B1C WidgetCard header divider — briefly removed on a wrong diagnosis, then restored. The stray line was a chart gridline escaping upward, not the divider; no change is outstanding"),
  bullet("\u2B1C Search UI — no numeric filter for exercise[].loadKg. The field is listed in Design Doc §7.4 as available to aggregate, but the search page offers no control for it"),
  bullet("\u2B1C Retire the old mode=trend route paths and their parameters \u2014 interactions.summary&mode=trend, drinking.summary&mode=trend and diet.summary&mode=trend, with computeDrinkingTrendBucket, computeDailyScoresLegacy and computeDietTrendBucket \u2014 once the UIs no longer call them. Delete them together"),
  bullet("\u2B1C CssRestChart is now UNUSED: the Drinking Rest tab moved to CssStackedAreaChart at v3.6. Left in place rather than deleted mid-patch; its REST_BUCKET_ORDER and colour-map exports are still imported and must survive any removal"),
  bullet("\u2B1C Weight and Exercise still carry private copies of the grain/window/bucket helpers; they can adopt trend-window.ts when next touched"),
  bullet("\u2B1C Per-series stroke width / opacity on CssTrendChart \u2014 the Amt(day) design called for max and min to be thinner as well as lighter, but a series carries only a colour. Lighter colours alone were used instead. (v3.10) The RIGHT-hand series can now be drawn faint with rightSeries.dim; left-hand series still carry only a colour"),
  bullet("\u2B1C Summary card does not read dryDaysAtEnd \u2014 a fully dry period therefore shows a blank average with nothing in its place. Rare in the data; wire it in when the widget is next open"),
  bullet("\u2B1C CssDailyChart x-axis labels are M/D with no year, so a multi-year period is hard to read (visible on the Bowel Day score). Also affects Diet and Exercise modals"),
  bullet("\u2B1C MetricPieBlock and HintLabel live in SleepWidget.tsx and are now imported by Bowel AND Journeys — the third user arrived, so extraction to _components is due"),
  bullet("\u2B1C Calendar: correct four records that end before they start — 6ab7da3f5ef99b2c70d6c1eb and 6ab7da3f5ef99b2c70d6c1f4 (Dec 2019), 6ab7da445ef99b2c70d71fd8 (Jul 2021), and three in 2025 (ids from /api/calendar?from=2025-01-01&to=2025-12-31, diagnostics.endBeforeStartIds). Until then they draw as points"),
  bullet("\u2B1C Calendar: colour days by a measure in Month and Year (deferred 27 Sep); a 3-day phone view (Hyoje, later)"),
  bullet("\u2B1C Journeys: usage per car; per-day averages count trips abroad as normal days (see #63)"),
  bullet("\u2B1C Widget backlog by Insights group (Hyoje, 9 Oct): Work & Social — workplace analysis (meetings, 보고, working hours, weekend work); Places & Travel — Place, Travel & business trips; Hobbies & Interests — Reading (books per year, what), Study, Movies (how often, what), Golf (how often, score and quality); Finances — Interest, Real-estate tax, Income, Income tax; Everyday Life — Bath, Haircut, Nail trimming, Fuel, Purchases (how often, offline / online, average spend); Time Use — logged vs unlogged time and what logged time goes on"),
  bullet("\u2B1C Calendar search takes ~1.2 s for a broad all-years term (contains matching scans the collection). Add a text index only if it starts to feel slow"),
);
C(spacer());

C(h1("Appendix — Development Rules & No-Regression Policy"));
C(h2("A.1 Core Development Rules"));
C(
  bullet("Never work on two widgets simultaneously — complete and verify one before starting another"),
  bullet("Never give full file replacements for shared files (stats/route.ts, bars.tsx, GlobalFilterBar.tsx) — always provide targeted str_replace patches"),
  bullet("Exception: full replacement is acceptable when Hyoje explicitly requests it AND uploads the latest version of the file first"),
  bullet("When a full replacement is unavoidable, explicitly state which other widgets or features may be affected"),
  bullet("Never assume the output directory file is the same as what is deployed — always ask Hyoje to upload the current file when working on shared code"),
);
C(h2("A.2 Shared File Change Protocol"));
C(table(["File","Used by","Rule"],[
  ["src/app/api/insights/stats/route.ts","All widgets","Targeted patches only. Always read current version first. Verify session?.user?.userId is used."],
  ["src/app/insights/_components/charts/bars.tsx","Diet, Drinking, Interactions summaries","Targeted patches only. Shared summary-bar primitives (Title / BarRow / BarSection). Changing the geometry or the {pct}% ({count}) value format affects all three summaries."],
  ["src/app/insights/_components/charts/css-chart-components.tsx","DrinkingWidget, DietWidget, WeightWidget","Full replacement acceptable when Hyoje uploads latest version. compressWeekLabels() is shared — preserve it. CssVerticalBoxPlotChart has THREE call sites (Diet Summary compact, Diet Trend, Drinking Amt(day)) plus Weight Summary and, from v3.4, Exercise (one chart per box) — check all six before changing its label layout. CssTrendChart is consumed by Sleep, Drinking, (v3.5) ExerciseTrendView AND (v3.10) BowelTrendView \u2014 its v3.5 props (rightSeries, xBand, maxXLabels, showValues, compressXLabels) are default-off and must stay that way, and the whole-section replacement between the CssTrendChart and CssVerticalBoxPlotChart header comments is the proven safe patch shape for it. WARNING: the bold-last-label style block is duplicated across FIVE chart components in this file; anchor any patch on a uniquely-named identifier such as hasXLabels, never on the style line alone. (v3.6) CssStackedAreaChart is the LAST section in the file and has no trailing header comment — use fine-grained anchors there. CssDualLineChart was replaced whole-section at v3.6, between its own header and the formatBucketLabels comment. (v3.7) CssVerticalBoxPlotChart lost its Diet Trend call site when those four tabs became three-line charts, so it now has FIVE, not six. highlightable on CssStackedAreaChart is OFF by default and every area call site must pass it explicitly \u2014 forgetting it is what silently disabled hover on the new Diet Relation tab. Its v3.6 additions (rightLine/formatYRight on the area chart, maxXLabels/showValues on the dual chart, series label) are all default-off or behaviour-preserving and must stay that way. Verify every multi-line anchor with Python str.count() before applying — grep -c counts LINES and silently miscounts multi-line patterns."],
  ["src/app/insights/_lib/format.ts","All widgets via chart-components","Targeted patches only. formatBucketLabel handles month, week (raw + compressed), and day formats."],
  ["src/app/insights/_components/GlobalFilterBar.tsx","Insights page","Targeted patches only. Activity Type filter commits on Apply."],
  ["src/app/insights/_components/WidgetCard.tsx","All widgets","Targeted patches only. Changes affect every widget simultaneously."],
  ["src/app/insights/_components/ModalShell.tsx","Diet, Exercise, Calendar","(v3.4) Targeted patches only. (v3.11) optional actions slot, default absent. Portal modal on document.body; it exists specifically to escape widget-card overflow:hidden, so do not reparent it into the card."],
  ["src/lib/migration/transform.ts","migrate, fill, reconcile, scan scripts","Targeted patches only. parseFoodIngredients / loadValidLevel2 are shared. Keep IngredientMaster import at top of file. (v3.9) The bowel vocabulary block is appended at the END of the file and needs BowelScore imported at the top."],
  ["src/app/insights/_widgets/SleepWidget.tsx","Sleep, Bowel","(v3.9) MetricPieBlock, HintLabel and Seg are exported and imported by BowelWidget — changing their props or layout changes both widgets. unit and legendCols default to Sleep’s behaviour."],
  ["src/app/insights/_components/charts/Histogram.tsx","Drinking, Bowel","(v3.9) hover, hoverPlacement and height are default-off / 64px; Drinking passes none of them."],
  ["src/app/_components/LogDetailPanel.tsx","Search, Calendar","(v3.11) The record detail pane and its formatters. A field added here appears on both pages; it renders through a portal at z-60, above ModalShell, so it can open from the Calendar pop-up."],
  ["src/lib/calendar/calendar.ts","Every Calendar view, the events and search APIs","(v3.11) The ONE place the Calendar applies time zone offsets (toInstant). Keep it pure; the rules are Design Doc §14.2–14.3."],
  ["src/app/calendar/_lib/month-layout.ts","Month, Week/Day strip, Year, Schedule, Search","(v3.11) layoutWeek works for any column count — the Week (7) and Day (1) strips use it too."],
  ["src/lib/insights/bowel.ts","Bowel Summary AND Trend","(v3.10) The Trend runs buildBowelSummary per bucket — a change to any Summary rule changes the Trend too, which is the intent. Check a Month bucket against the Summary for the same month after any rule change."],
],[3000,2600,3760]));
C(spacer());
C(h2("A.3 Regression Prevention Checklist"));
C(
  bullet("Sleep widget: Summary shows duration/bedtime/wake/quality. Trend shows all 4 metrics with correct week labels."),
  bullet("Interactions widget: Summary shows the two-column stats grid + full-width PeopleBars (no tabs). Trend shows all 5 chart types with correct week labels."),
  bullet("Drinking widget: Summary shows the box plot, the two-column bar block (Drink Type / Occasion | Relation / People), the rest histogram and session time (no tabs). Trend shows all 9 metrics correctly."),
  bullet("Ingredients: after migrate + fill, inspect shows 0 Not Defined and reconcile shows 0 gap. Spot-check new-notation rows parse from parentheses."),
  bullet("Global filter: All 4 time modes work including Week mode (ISO week numbers). Activity Type multi-select commits on Apply."),
  bullet("Auth: All widgets return data (not 403). Confirm session?.user?.userId is read correctly."),
  bullet("Weight widget: Summary shows the box plot with printed values, both composition bars, the delta strip and one legend. Filtering to a pre-InBody month gives un-segmented bars; LATEST still shows the most recent date overall."),
  bullet("Bowel widget: September 2026 shows 21/25 days, Avg 6.7, 1 bad day; 2025 shows Avg 2.0 and 48 bad days. Day-score hover lists every movement. Three histograms side by side at two-column width, stacked at three-column width. (v3.10) × on days with no movement. Trend: July 2021 Month bucket shows average −0.4 and 7 bad days, the same as the Summary for July 2021; Month × 120 starts at 19.06 and every x-axis year is marked."),
  bullet("Calendar: July 2021 in Seoul time — Month shows W26–W30 and 9 Jul reads ▶ 자치통감6 +1; the Busan trip bar runs 24–28 Jul across two week rows; Week 19–25 Jul fills the window; search 활동명 대변 with 기간 July 2021 gives 42, and 39 with 제외 단어 실패."),
  bullet("Dark mode: All charts render correctly in both light and dark mode."),
);
C(h2("A.4 API Route Safety"));
C(
  bullet("The userId line must always read: const userId = (session as any)?.user?.userId;"),
  bullet("Never use (session as any)?.userId — this was the source of a major regression."),
  bullet("stepBack() and currentPeriod() must use ISO week calculation (Jan 4 reference, not Jan 1)."),
);
C(h2("A.5 Ingredient & Master-Table Rules"));
C(
  bullet("ingredient_master is the single source of truth for the level2 vocabulary — never hard-code VALID_LEVEL2 in transform.ts."),
  bullet("Run migrate-ingredient once; re-run only when the Ingredient sheet changes (renames, new values, regrouping)."),
  bullet("Daily sequence after any source change: npm run migrate → fill-historical-ingredients.ts → fill-historical-drinks.ts → inspect (both) → reconcile. The two fills are independent; order between them does not matter."),
  bullet("The fill script treats [\"Not Defined\"] as refillable, so it is safe to run after every migrate; it skips items that already have real ingredients."),
  bullet("Before re-migrating old rows, run scan-bad-parens.ts and clean any legacy descriptive parentheses ((국만)/(국물)/(밥만)/content lists)."),
  bullet("Ingredient parsing applies to food.foods[] and food.drinks[] — never to food.alcohols[]."),
  bullet("To update alcohol_conversion: edit AlcoholConv sheet → npm run migrate-alcohol (no log re-migration needed)."),
  bullet("(v3.9) To update bowel scores or add a bowel value: edit the Bowel sheet → npm run migrate-bowel. A score change needs nothing else; a NEW value must be loaded before the next npm run migrate, or its rows are rejected. Check the Errors count after every migrate."),
);

C(h2("A.6 Google Sheets Column Insertion Rules"));
C(p("Inserting a column into the source sheets moves every column after it. Three places depend on column position, and they do not all update themselves."));
C(table(["Place","Updates itself?","What to do"],[
  ["Calendar staging sheet formula","Yes","Uses A1-style references (Active!CG:CG). Google Sheets rewrites them on insert. Open the sheet and confirm, but no edit is normally needed."],
  ["Calendar sync Apps Script","No","Uses getRange(row, number). Edit finalizeSourceRow and clearSourceStatus by hand. Remember getRange is 1-based while the design doc index is 0-based — add one."],
  ["rowToDocument.ts and migrate.ts","No","Shift every affected index, and widen the fetch range."],
],[2600,1800,4960]));
C(spacer());
C(
  bullet("Do not tick Q1 on the Calendar sheet until the Apps Script is patched and saved. An unpatched run writes Synced markers and event IDs into whichever columns now sit at the old positions, and then re-inserts every event as a duplicate."),
  bullet("Run one test row before a full sync."),
  bullet("Re-comment the ~2025 block in migrate.ts after any full re-migration."),
  bullet("Update Design Doc §10.1.5 and §13 in the same session as the code change."),
);
C(spacer());

C(new Paragraph({ children: [new TextRun({ text: "FarGaze — Service Concept & WBS v3.59 — 17 December 2026", italics: true })], spacing: { before: 240 }, alignment: AlignmentType.CENTER }));

const doc = new Document({
  styles: {
    default: { document: { run: { font: "Arial", size: 22 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 32, bold: true, font: "Arial" }, paragraph: { spacing: { before: 280, after: 160 }, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 26, bold: true, font: "Arial" }, paragraph: { spacing: { before: 200, after: 120 }, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 23, bold: true, font: "Arial" }, paragraph: { spacing: { before: 140, after: 80 }, outlineLevel: 2 } },
    ],
  },
  numbering: { config: [
    { reference: "bullets", levels: [
      { level: 0, format: LevelFormat.BULLET, text: "\u2022", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 280 } } } },
      { level: 1, format: LevelFormat.BULLET, text: "\u25E6", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1080, hanging: 280 } } } },
    ]},
    { reference: "numbers", levels: [
      { level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 280 } } } },
    ]},
  ]},
  sections: [{ properties: { page: PAGE }, children }],
});
Packer.toBuffer(doc).then(buffer => {
  fs.writeFileSync("FarGaze-WBS-v3.59.docx", buffer);
  console.log("Wrote FarGaze-WBS-v3.59.docx (" + buffer.length + " bytes), " + children.length + " elements");
});