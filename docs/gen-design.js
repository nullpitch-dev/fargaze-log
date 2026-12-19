const fs = require('fs');
const { Document, Packer, Paragraph, TextRun, LevelFormat, AlignmentType, HeadingLevel } = require('docx');
const H = require('./docx-helpers.js');
const { h1, h2, h3, p, note, bold, bullet, num, spacer, table, TextRun: TR } = H;

const PAGE = {
  size: { width: 12240, height: 15840 },
  margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
};

const children = [];
const C = (...xs) => xs.forEach(x => children.push(x));


// ===== TITLE =====
C(
  new Paragraph({ children: [new TextRun({ text: "FarGaze Log", bold: true, size: 48 })], spacing: { after: 120 } }),
  new Paragraph({ children: [new TextRun({ text: "Data Design & Requirements Document", size: 32 })], spacing: { after: 60 } }),
  new Paragraph({ children: [new TextRun({ text: "Version 5.02  |  17 December 2026  |  Hyoje / Claude", size: 24 })], spacing: { after: 240 } }),
);
C(p([new TextRun({ text: "Structure: ", bold: true }), new TextRun("Part I Foundations · Part II Data · Part III Features · Part IV Operations · Appendices. The body is the complete, always-current source of truth; the changelog below carries one line per version. Work status, open questions and the backlog live in the separate WBS, not here.")]));

// ===== VERSION HISTORY =====
C(h1("Version History"));
C(table(
  ["Version", "Date", "Headline"],
  [
    ["1.0","25 Apr 2026","Initial data design & requirements"],
    ["1.1","25 Apr 2026","Exercise → array; incremental sync; dedup key"],
    ["1.2","28 Apr 2026","Migration scope → archive-only; dedup → delete + re-insert"],
    ["1.3","29 Apr 2026","Phase 4 start; duration.totalSeconds; Atlas Search index"],
    ["1.4","30 Apr 2026","Schema implemented; dead-file cleanup"],
    ["1.5","30 Apr 2026","Atlas autocomplete dual-mapping; regex fallback"],
    ["1.6","30 Apr 2026","Auth & three-layer security model"],
    ["1.7","1 May 2026","Cost analysis dashboard specified"],
    ["1.8","2 May 2026","Spending dashboard; userId from session; handover added"],
    ["2.0","17 May 2026","Insights framework & first widgets (#53, #56)"],
    ["2.7","20 May 2026","Drinking widget started; alcohol_conversion; 6am threshold"],
    ["2.8","21 May 2026","Drinking widget complete; CSS BoxPlot / Histogram"],
    ["2.9","22 May 2026","Drinking Trend (8 tabs); CSS chart suite"],
    ["3.0","29 May 2026","food.spiciness field added"],
    ["3.1","4 Jun 2026","Food ingredient taxonomy; daily routine & master-table procedures"],
    ["3.2","5 Jun 2026","Drink ingredient taxonomy"],
    ["3.3","12 Jun 2026","Diet widget Summary; categoryColors palette"],
    ["3.4","14 Jun 2026","Insights API split into per-widget compute modules"],
    ["3.5","20 Jun 2026","Diet widget Trend; CssRankFlowChart; unified Relation/People naming"],
    ["3.6","25 Jun 2026","Insights polish pass; bars.tsx; search per-field phrase + sortable columns"],
    ["4.0","27 Jun 2026","Full restructure into Parts I–IV; durable spec separated from status; Transformation merged into a single transitional Migration section (Field Mapping · Strategy · History) with durable derivations moved to the Schema; uniform widget template; search ingredient display and per-tab Trend Method filter captured"],
  ["4.1","18 Jul 2026","Weight widget Summary (#54) — new \u00a79.3.5; bodyFatPercent corrected to a stored percent (was documented as a decimal) in \u00a75.2 and \u00a710.1.4; non-compact CssVerticalBoxPlotChart now prints max/avg/min values on the last bucket instead of the name legend, tooltip gained P75/P25"],
  ["4.2","19 Jul 2026","Weight widget Trend completes #54 — \u00a79.3.5 Trend written; new metric=weight.trend (granularity × buckets × optional end) in \u00a79.2; new shared CssStackedAreaChart and Segmented components; weight-colors.ts extracted; gridline inPlot guard applied across all four CSS charts; x-label thinning changed to a fixed stride walked back from the newest bucket"],
  ["4.3","26 Jul 2026","Exercise source columns BU (\ubd80\ud558) and BV (\ubc29\uc2dd) inserted \u2014 exercise[].loadKg and exercise[].setStyle added in \u00a75.2 and \u00a77.4; \u00a710.1.5 column layout rewritten, total columns 84 \u2192 86 and migration fetch range A:CG \u2192 A:CI; new \u00a713 documents the Google Calendar sync Apps Script, whose write targets moved to CG/CH"],
  ["4.4","29 Jul 2026","Exercise widget (WBS #58) shipped \u2014 new \u00a79.3.6, src/lib/insights/exercise.ts and ExerciseWidget.tsx; ModalShell extracted from DietWidget to \u00a7_components; emphasizeLast prop added to CssVerticalBoxPlotChart; \u00a75.2 setStyle CORRECTED \u2014 \ucd1d marks a day total with an unknown set split, not a rest-pause set; \uacc4\ub2e8 \uc624\ub974\uae30 \ucda9 records converted to \ubd84 so every item now carries exactly one unit"],
  ["4.5","7 Aug 2026","Exercise Trend view completes the widget \u2014 \u00a79.3.6 Trend written; new metric=exercise.trend and exercise.itemTrend (Weight-style grain \u00d7 buckets window) in src/lib/insights/exercise-trend.ts; new ExerciseTrendView.tsx and the Summary/Trend toggle in ExerciseWidget; CssTrendChart extended \u2014 optional right-axis series (the load line, resolving the v4.4 deferral), band-centred x positions, label thinning, hideable point values, uncompressed labels, a two-line hover tooltip, tiled hover zones and index keys"],
  ["4.6","11 Sep 2026","Drinking rest scoring REDESIGNED \u2014 a rest score now belongs to a drinking day and equals the dry days directly before it (\u00a79.3.3), replacing the per-calendar-day score; Drinking Trend converted to the Weight-style grain \u00d7 count window via the new shared src/lib/insights/trend-window.ts (also behind the Interactions conversion shipped alongside it); new metric=drinking.trend runs three bounded queries per REQUEST in place of three per bucket including an all-time scan; Drinking charts converted \u2014 Amt(day) box plot \u2192 three lines, Type/Occasion/Relation \u2192 stacked areas, Rest \u2192 stacked area with a right-axis rest line, Session \u2192 right-axis duration line with the arrows and captions dropped; CssTrendChart and CssDualLineChart gain the shared hover card; CssStackedAreaChart gains an optional right-hand axis; per-bucket dot size scales with bucket count"],
  ["4.7","12 Sep 2026","Diet Trend converted to the Weight-style grain × count window — new metric=diet.trend backed by computeDietTrend in diet.ts, ONE bounded query for the whole window with in-memory bucketing, replacing the per-bucket path that re-queried and re-read ingredient_master for every bucket; the four daily metrics now arrive as average/max/min per bucket and render as three lines; Spicy and Relation become stacked areas, Composition and People stay on the short count with their existing charts. THREE data corrections in §9.3.4: companions were counted TWICE for every food-bearing record and are now counted once on the food-or-drink rule; the fetch window lost post-midnight records on the LAST day of any range and is now padded on both sides; spiciness treated an absent value as not spicy and now counts only explicitly recorded days, so the stretch predating the field reads as a gap rather than a full band. The Diet Trend view moved into its own DietTrendView.tsx with the tab state lifted into DietWidget"],
  ["4.8","13 Sep 2026","MIGRATION TIMEZONE BUG FIXED \u2014 parseDateTime built every instant with new Date(y,m,d,...), which reads the wall clock in the MIGRATION MACHINE\u2019s zone (Europe/London), displacing every record by the UK\u2019s current offset: zero in GMT, one hour in BST. computeTotalSeconds then applied the record\u2019s real offsets on top, so the displacement cancelled on ordinary records and did NOT cancel on any record spanning a UK clock change \u2014 corrupting durations by an hour even for Korean records \u2014 while the one genuine GMT\u2192BST record was corrected twice. Near-midnight summer records were also assigned to the WRONG DAY, affecting Drinking and Diet. parseDateTime now uses Date.UTC and stores the naive local wall clock; offsets are applied in computeTotalSeconds and nowhere else (\u00a75.3). timezoneOffset switched from parseInteger to parseNumber \u2014 IST 5.5 had been truncated to 5. Full re-migration of all years (\u00a710.3.5). SLEEP WIDGET REBUILT \u2014 \u00a79.3.1 rewritten: seven night-assignment rules (8am day boundary, 8pm nap cutoff, timezone-crossing and 15-hour ceiling), new metric=sleep.summary and metric=sleep.trend backed by a shared buildSleepDays pass in sleep.ts; Summary becomes four metrics each with an average, a band pie and a per-day HeatStrip; Trend collapses Duration/Bedtime/Wake into one Session band on CssDualLineChart with Quality as a percent stacked area, on the Weight-style grain \u00d7 count window with leading empty buckets trimmed"],
    ["4.9","26 Sep 2026","Bowel Movement widget (WBS #62) Summary shipped — new §9.3.7. bowel.quality and bowel.characteristics become String[] parsed from ‘+’-joined cells (§5.2, §10.1.4). New Bowel sheet and bowel_score collection (§4.1, §6.8, §12.5) hold the allowed values AND their scores; the daily migration rejects any bowel value not in it, the same way ingredients are validated. The day-score index is defined and verified against all years: movement score = amount + quality + characteristics; day score = the MEAN of the day’s movement scores plus a frequency penalty (3rd movement −2, each after −3); days without a movement score −1/−3/−5/−7/−10; bad day below −3; scored from 2019-09-19 only, because characteristics were not recorded before. metric=bowel.summary. CssDailyChart gained hoverFor; Histogram gained per-bar hover cards and a height prop; MetricPieBlock and HintLabel exported from SleepWidget with unit and legendCols. Stale v4.7 footer corrected"],
    ["4.10","27 Sep 2026","Bowel Movement Trend view shipped — §9.3.7 Trend written. New metric=bowel.trend on the shared grain × count window, anchored at min(period end, YESTERDAY). buildBowelTrend runs buildBowelSummary once per bucket over the bucket’s own dates, so no rule is restated and a Month bucket always equals the Summary for that month — verified on July 2021 and January 2026. New BowelTrendView.tsx with eight tabs: Score (average line + faint bad-day share), Per day / Gap / Duration (percent stacked areas on the Summary’s criteria, each with an average line on the right axis), Quality (all nine values, hard → normal → loose), How it went, Other signs (NOT normalised — each band is % of movements) and Time of day. Summary: a day with no movement is marked × on the Day score; Time of day labels read 5:00~. Shared charts, all additions default-off: CssDailyChart markerFor; CssTrendChart zones, notes and rightSeries.dim; CssStackedAreaChart zeroIsValue. CssTrendChart now thins x labels BEFORE shortening them, so the year appears on the first drawn label of each year, and its hover card shows the full label with the year — this changes Diet and Drinking tooltips for the better; callers passing compressXLabels={false} are unchanged"],
    ["4.11","28 Sep 2026","CALENDAR (WBS #59) shipped — new §14. A Calendar page (first in the menu, and the home page) with Day, Week, Month, Year and Schedule views plus Search, following Google Calendar. TIME ZONES follow Google: a timed record is one moment (its naive wall clock minus its own offset) shown in ONE display zone — this device’s by default, switchable, not remembered; all-day records stay on their logged dates. §5.3 amended: the Calendar is the one reader that applies offsets at read time; nothing stored changes. New endpoints /api/calendar (events, or per-day counts), /options, /settings, /record and /search. New collection calendar_settings (§6.9) and a Log index on { userId, duration.totalSeconds } for records longer than 31 days (the reading periods, the longest 474 days). Reading & study (독서(기간), 공부(기간)) share ONE row with a show/hide switch. Calendar search uses the Search page’s 상세 검색 fields but CONTAINS matching, newest first, up to 200 (§14.8). The record detail pane moved out of search/page.tsx into src/app/_components/LogDetailPanel.tsx and is shared; ModalShell gained an optional actions slot; the garbled Search hint line was fixed. Four sheet records end before they start (§14.10)"],
    ["4.12","9 Oct 2026","JOURNEYS WIDGET (이동, WBS #63) Summary shipped — new §9.3.8. Consecutive 이동 rows are joined into journeys (gap ≤ 30 min, To = next From, same purpose, never across 집); flights are reported on their own line; a journey belongs to its local start date with the 6 am rule. Four tabs: Overview (per-day figures, By purpose / By method / With whom pies, Most often with), Commute (출근 = the first commute of the day; 퇴근 includes 퇴근길 식사 / 볼일 with the stop’s time left out), Getting home (귀가 시간 box plots: All, From work, After work dinner, After dinner with friends; golf excluded from the two dinner groups), Places (top places and routes). New metric=transport.summary. New collection favorite_place (§6.10) resolves 집 / 회사 / 사이트 / 내차 to the real place by period; new procedure §12.6. Global filter now opens on Period = the month ending yesterday (§9.2.1), and todayStr uses the local date. MetricPieBlock gains an optional legendDetail. Distances and the map wait for geocoding"],
    ["4.13","18 Oct 2026","JOURNEYS DISTANCE AND MAP. New collection place_coord (§6.11) from a new PlaceCoord sheet: one point per From / To name, after 집 / 회사 / 사이트 / 내차 are resolved. Points come from OpenStreetMap (Nominatim) through scripts/geocode-places.ts, which writes a CSV to paste into the sheet, plus hand entry for homes, sites and personal places; npm run migrate-place-coord loads it (§12.7). Kakao and Google search results were rejected because their terms forbid keeping results. Distance = straight line between the two points; a leg whose straight line beats its method’s speed limit (도보 15, 기차 350, 비행기 1,100, others 150 km/h; legs under 2 km never flagged) is treated as having no distance and listed in checks.tooFast. The Places tab gains a Google Maps map (JourneyMap.tsx: dots sized by arrivals, lines by journeys, 5 permanent labels, click to highlight, start view = busiest place + 50 km), 4 : 6 top-10 lists and a pop-up of places without a point. New env vars NEXT_PUBLIC_GOOGLE_MAPS_API_KEY and NOMINATIM_EMAIL. INSIGHTS PAGE: widgets grouped into foldable sections (Health with Inputs / Outcomes, Work & Social, Places & Travel), fold state per device, folded groups not mounted (§9.2.1)"],
    ["4.14","19 Oct 2026","JOURNEYS TREND VIEW shipped — §9.3.8 Trend written; WBS #63 complete. New metric=transport.trend on the shared grain × count window, anchored at min(period end, YESTERDAY). transport.ts split into prepareTransport (everything that needs all of history, done ONCE: journeys, names, distances, speed check, workplaces, 퇴근 trips, first commutes) and a per-period cut; the Summary runs it once, the Trend once per bucket, so a Month bucket always equals the Summary for that month (checked on every month of a synthetic 2½-year history; Month × 120 builds in about 0.1 s). New transport-trend.ts and JourneysTrendView.tsx: five tabs — Per day, Mix (Purpose / Method), Commute (Sleep-Session band + distance), Getting home (Latest / Average / Earliest lines) and People (rank flow with the Relation filter). SPEED CHECK RESTORED: it was written for v4.13 but lost before the push, so v4.13 shipped without it; restored to the v4.13 rule, it flags 3 legs over all history, all at 라비에벨. Summary: commute sides gain kmCoverage; people carry journeys per relation and their category is now the most frequent one, not the first logged; Most often with rows tightened. Shared charts, all additions default-off: CssTrendChart breakOnNull and listOrder (Diet, Drinking and Journeys three-line charts now list Max · Avg · Min top to bottom, like the lines); CssDualLineChart names and notes. MAP KEY (changed 18 Oct after the v4.13 docs): GOOGLE_MAPS_BROWSER_KEY, server-only, served by GET /api/maps-key to signed-in users only, so it no longer appears in the public /_next/static files; NEXT_PUBLIC_GOOGLE_MAPS_API_KEY retired (§2.4, §9.3.8, Appendix B)"],
    ["4.15","22 Oct 2026","PHASE 5 (DATA ENTRY) STARTED — new §15 records the plan agreed with Hyoje on 19–20 Oct (the live plan is the Data Entry Plan document): master lists move to the database first with admin pages; logs stay in the sheet while the app is built on a test database; a Staging tab and migration, an edit feature, and a disposable test database synced by period; cutover targeted on or before 1 Jan 2027 on any day, after which the app is the truth, the sheet is frozen and a nightly export writes the database to a spreadsheet. The entry app is ONE flexible form like a sheet row (category opens default field groups and sets required fields; any group on any record), offline-first on Android, with start and end time zones changeable per record. NIGHTLY BACKUPS shipped (§12.8): GitHub Actions mongodump → Google Drive via rclone at 02:00 UTC, 30 days kept, plus a restore-to-test workflow; first restore matched all 12 collections (46,038 log records). New Atlas users backup-reader (read only) and test-restore (readWrite on fargaze-log-test only); admin password rotated. Google Cloud: Desktop OAuth client for rclone (drive.file), consent screen published with Branding home page, privacy link and authorised domain fargaze.co; new public page /privacy (§3.3). Database size checked: 62 MB of data (39 MB stored), about 15% of the free tier. Year rollover agreed: in early January 2026 is merged into ~2025, renamed ~2026, and a 2027 tab added; the migration’s tab names move to a setting before then"],
    ["4.17","24 Oct 2026","MASTER LISTS MOVE TO THE DATABASE (WBS #67, steps 1–2 of 5). New admin pages at /admin (gear icon at the right of the menu): one generic table editor for all 18 lists (activities, cost categories, nine reference lists, alcohol conversion, ingredients, bowel scores, time zones, exchange rates, favourite places, place points), driven by src/lib/admin/lists.ts. Each list page shows how many records use each row, values used in records but missing from the list (the amber box), and the changes since a chosen date. Add / edit / delete in place with server checks; every change is logged in the new master_change collection (§6.12) with the sheet step to repeat by hand and a Mark repeated tick (§15.5). On a row records use, the columns records point to are locked until rename / merge (step 3); place-point names and favourite-place labels and names are always locked on existing rows. reference_lists changed to one document per value (§6.3); food.drinks.note, food.foods.note and food.alcohols.item retired (alcohol items live only in alcohol_conversion); migrateReferenceLists removed from migrate.ts. activity_master: an activity name is unique across categories (§6.2) — 시험 split into 시험(회사) / 시험(개인). DATA CLEAN-UP by one-off scripts: three ~2025 activity categories, one alcohol item, three cost categories, two nutrient levels, one people method; historical-fill ingredient names corrected (기타해산물 → 기타 해산물, 야채 육수 → 채소 육수, 춘장 → 짜장) in the records and in fill-historical-ingredients.ts; added 통신 › 휴대폰, 업무지인 and SGD (1,048). LESSON: every master loader and the 23 Oct survey read from row 2, so row 1 was never read; only the Cost tab had data there (휴대폰) and it now has a header. §11.6 changed: a full re-migration no longer reloads any master list — the database is their truth. Record offsets are kept for good (§15.2)"],
    ["4.16","23 Oct 2026","SHEET SURVEY (WBS #66) done — new scripts/survey-sheets.ts + src/lib/survey/sheetSurvey.ts, read-only. §10.1.5 gains the source of every column (typed, formula or either; the master tab each formula or dropdown reads; what the database stores). All 46,060 records pass the migration code, none refused, every year × category count matches the database. FULL RE-MIGRATION 23 Oct (~2025, 2026 and every master list, then the ingredient and drink fills and place_coord) — new §11.6 procedure; every master list in step with the sheet, IST stored as 5.5. Sheet facts corrected: the Active file is Active_2026Aug22 with Calendar, Happiness, FavoritePlace and PlaceCoord tabs (§4.1); records are pasted into the year tab as plain values (§4.3, §11.2); Activity P / Q / R are empty and the Bowel sheet is the only home of the bowel values (§4.1, §12.5); the migration reads cells as displayed, so accounting formats (brackets for negatives, ‘-’ for zero) lost values until changed to plain numbers (§11.6). §15: field-group rules are PER ACTIVITY with the category as fallback; activities are created only on the master page, and renaming, merging or deleting one applies to historical records; open (History) and future (Future) records must be covered by the entry feature; 심리 측정 (Happiness tab) recommended as one more field group with a one-off import, no sheet column insertion"],
    ["4.18","25 Oct 2026","RENAME, MOVE AND MERGE (WBS #67 step 3) for activities and cost categories, with past records following (§15.5.4). Edit a row on /admin/activity or /admin/cost: a new name renames it, a new category moves it, the name of another row merges it into that row (that row’s values win; the old row is deleted); ‘Rename a category’ renames a whole category or merges it into an existing one. Every change is previewed first (records, years, 2026 vs earlier, warnings, numbered sheet steps with exact ranges and expected counts), then the list, the records and the Calendar settings change in one transaction. Undo until the next migration (records are matched by the IDs saved in master_change.recordIds); a merge only until it is ticked. Names the site’s code looks for (수면, 대변, 독서(기간), 공부(기간); categories 생리, 이동, 운동) are shown locked and refused. master_change gains extra { title, plan, counts }. The pending-change gate from step 4 is in migrate.ts already: the daily migration stops, deleting nothing, while any change is unticked. Rule agreed 25 Oct: any admin feature that changes past records is tried on fargaze-log-test first (§15.2). Tested on fargaze-log-test by Hyoje on 25 Oct"],
    ["4.19","25 Oct 2026","THE MIGRATION REFUSES UNKNOWN VALUES; MASTER LOADERS REMOVED (WBS #67 step 4). scripts/migrate.ts now reads and checks EVERY row before deleting anything; one refused row stops the run and nothing is deleted. A value is refused when its master list in the database does not have it — the same rule as the admin pages’ missing-values box, from the usage specs in lists.ts, so every list with records is covered: activity + category, cost detail + category, reference values, alcohol item + unit, ingredients, bowel values, time-zone codes and currencies. Also refused: an activity name whose category is empty or an error such as #N/A (skipped silently before), a leading value with an empty partner (a cost detail with no category, an alcohol item with no unit), and any row the parser cannot read. The report groups refusals by reason with the sheet rows. New options: --check reads and checks only (safe on production) and --full replaces uncommenting the ~2025 block. New module src/lib/migration/checkRecords.ts. Removed (git keeps them): migrate-alcohol-conversion, -ingredient, -bowel-score, -favorite-place, -place-coord and their npm scripts, and migrateCostMaster / ActivityMaster / TimezoneMaster / ExchangeRate from migrate.ts. §11 and §12 rewritten for the admin pages"],
    ["4.20","26 Oct 2026","ADMIN USABILITY AND PLACE POINTS (§15.5.5–15.5.7). The gear icon opens a menu: All master lists plus shortcuts, pinned with ☆ / ★ on /admin and kept per user in a new collection admin_settings (§6.13; starter: Activities, Cost categories, Place points, Ingredients). The menu bar fits narrow screens (under 520 px, e.g. the Fold 6 outer screen): the FARGAZE word is hidden and the links sit closer, which also removes the empty strip that appeared on every page there. Every list sorts with case ignored (collation en, strength 2). Place points: alphabet bar (ㄱ–ㅎ, A–Z, #), Source column hidden (values kept), Note narrow and not searched; a Records column counting Place (location.activity), From and To, with 집 / 회사 / 사이트 / 내차 resolved through favourite places as Journeys does; rename and merge with past records and favourite-place periods following, Undo as for activities (src/lib/admin/renamePlace.ts); a place a favourite-place period names can’t be deleted. Map column and 📍 Here: check and move a point on Google Maps (shared loader src/app/_components/google-maps.ts; PointPicker). Usage counts no longer collect record IDs where they need not (Atlas free tier: 100 MB per $group, allowDiskUse ignored). Tested on fargaze-log-test by Hyoje on 26 Oct"],
    ["4.22","26 Oct 2026","THE STAGING MIGRATION (WBS #68, new §11.7). A Staging tab in the Archive file (left of 2026, same layout, records from row 4) holds only records waiting for the server. npm run staging (and --check, which writes nothing) only ADDS records and never edits: it stops while a change on /admin is unticked; checks every Staging row with the daily migration’s checks (prepareSheet); and stops, writing nothing, when a food or drink has no ingredients (written without brackets; Hyoje, 26 Oct: the fill scripts run only with a full migration, so Staging needs them typed — a shared, database-free rule in src/lib/records/ingredients.ts that the entry app will use too), or a record (activity + title + start + end; an all-day record by its dates — the title because one Amazon order is several 구매 records at the same time, Hyoje 26 Oct) is in Staging twice or is already in the database (Hyoje, 26 Oct: Staging is an upload tool; a change to a record goes through the edit feature or a full migration). A Staging record with no match in its year tab is a warning only. Everything is inserted in one transaction; the report says which rows to clear. Shared sheet reading and the change gate moved into src/lib/migration/sheet.ts; prepareSheet now returns each record’s row number, and (both migrations) refuses an alcohol unit or amount without its item — more units or amounts than items in AX–AZ, which the parser would drop quietly (Hyoje, 26 Oct). §11.1, §11.2 and §15.3 updated: day to day, new records go up by Staging and the full migration is for past changes"],
    ["4.23","26 Oct 2026","YEAR TABS AND THE ROLLOVER (WBS #73, new §11.8), brought forward by Hyoje so the one hard deadline is safe. Both migrations take the Archive file’s tab names from the sheet (the one archive tab ~N, a 4-digit tab per later year) and check them against N, stored as admin_settings.archiveUntil (§6.13; absent = 2025). The daily migration rebuilds every year tab, --full adds the archive, each tab clearing only its own years; a record in the wrong tab is now refused (before, a 2025 row in the 2026 tab was added again on every daily run). npm run migrate -- --full --rollover, after the January merge, moves N on only if the run succeeds; a half-done merge, a missing year tab or two archive tabs stop the run. The /admin rename steps name the tabs from N with a count per tab. TEST DATABASE (WBS #69) REDUCED: no sync script — local dev reads fargaze-log-test from .env.development.local (scripts still read .env.local, production), and test is refreshed by restore-test.yml (§2.4, §15.2). Nightly backup moved to 02:23 UTC (§12.8)"],
    ["4.24","27 Oct 2026","THE EDIT FEATURE (WBS #70, new §15.6), designed with Hyoje 26–27 Oct; step 1 of 5 (the single-record API) built. The form edits the record in its own shape (a list of foods, people as method / type / person), never the sheet’s comma, | and + strings; the checks run on the record (master lists, ingredients for added or changed items, the same record twice, the sheet’s separators refused in list values until cutover). Each save is one change-list entry (master_change, list records) with ONE LINE PER CHANGED CELL — tab, how to find the row, column, what changed (naming the food or the people group), the whole cell before and after — and one Mark repeated tick; unticked, it blocks the migrations. A record moving to another year tab: delete the row there, add it here. Delete moves the record whole to the new collection log_trash (§6.14); Undo until a migration rebuilds the year. Bulk Find & replace in records (title, additional info, online / other location, notes, purchase item and unit, food and drink item names) is step 2. WEEKDAYS ARE CALCULATED (Hyoje, 27 Oct): the migrations no longer read columns L and S; start / end.weekday come from the date (weekdayOf), the form has no weekday field and the change list no weekday lines; one full migration recalculates every record. Year tabs and the rollover (v4.23) marked done: production check passed 26 Oct"],
    ["4.25","27 Oct 2026","EDIT FEATURE STEP 1 DONE (checked on production: all 46,132 records come back unchanged through the form; the 28 broken-time records fixed in the sheet and a full migration run, which also recalculated every weekday) and STEP 2 BUILT: bulk Find & replace in records (§15.6.3) — fields, whole value or part of the text, the James → James Potter skip, two-pass sheet steps, regular expressions for list cells, per-record lines when a date or activity filter is used, one change-list entry (kind replace, §6.12) with Undo. People names added to the fields (Hyoje’s 길동이 → 홍길동 example; names have no master list). STAGING NOW CHECKS THE RECORD RULES too (§11.7): a 귀가 trip to 집 without a return type had passed it"],
    ["4.26","5 Nov 2026","#70 STEP 2 DONE (bulk Find & replace API, pushed). PLACE POINTS AFTER HYOJE’S TRIP (§15.5.7–15.5.9): search in the map pop-up (Places API (New)); tapping a place’s icon selects that place; one main button “Use this point and name” with a Use this name tick box; place-point changes need no sheet step any more (the PlaceCoord tab is read by nothing) — a rename or merge of a used name still does. PLACE DETAILS agreed (§15.5.9, to build after #70 step 3): “A - B” where only A has a point; the longest name with a point wins. Documents are now updated once per finished step (Hyoje, 28 Oct)"],
    ["4.27","7 Nov 2026","#70 STEP 3 DONE (pushed 7 Nov): THE EDIT PAGE /records/<id> and RECORD CHANGES (§15.6.4–15.6.6), shaped by six rounds of Hyoje’s testing 5–7 Nov. English labels everywhere, the record pane too, with an Edit button; checked as you type; the Check card shows PLAIN change lines (‘Added 라면 (밀, 고기 국물) 1 인분 to Foods’, ‘Removed 민아 from 대면 · 가족’), each with an × that puts that part back, and the sheet cells folded below; Saved screen with Mark repeated and Undo; Record changes page in the gear menu with a count. New rules: Relationship follows People (the sheet’s formula in G; a method shared by every group is written once, as the sheet does); a people group needs a name; a journey added to a record must be whole, and a 이동 record must have its whole journey (Staging too). Form helpers: time picker, type-to-search for alcohol and cost category, notes folded, cost typed in KRW or in a currency with a rate (KRW calculated; the rate is not stored), body fat (kg) from weight × %, a whole-meal amount shared by portions. ‘Transport’ is called Journey on screen"],
    ["4.28","7 Nov 2026","67.8 PLACE DETAILS “A - B” DONE (pushed 7 Nov, §15.5.9) and PLACE POINTS PAGE TOOLS (§15.5.10), shaped by Hyoje’s testing the same day. A name uses the point of the longest name that has one (src/lib/places/details.ts); Place points counts each record once under the point it uses, ‘12 (5 with details)’, and the detail names open under the row; renaming a point carries everything under it — records, favourite periods and child points — with a regular-expression sheet step; refused: a child point landing on a name already taken (merge too) and a new name that starts with the old one and “ - ”. Journeys joins legs and finds workplaces by the point’s place. The page: Note out of the table, a Changed column, foldable parts (Places open, the rest folded, remembered per browser), Missing points (3 / 6 / 12 months or all; names with no point listed under A; + Add point, Exclude, Rename) and Excluded with Put back (admin_settings.pointExcluded, §6.13). Rename a name with no point: exact text in Place / From / To and favourite periods, preview, Undo (e.g. ‘Brooklands College 302’ → ‘Brooklands College - 302’). Hyoje does not want Location filled automatically for 이동 records"],
    ["4.29","8 Nov 2026","#70 DONE: STEP 4, THE FIND & REPLACE PAGE (§15.6.3), tested by Hyoje on fargaze-log-test and pushed (15b643a). /records/replace in the gear menu: field, match, Find with values already used, Replace with, optional dates and activity, a Preview button; rows show date · activity · before → after and open the record pane; a Saved screen with Mark repeated and Undo. Items (purchase item and unit, food and drink item) can now be replaced as part of the text; a food or drink part replace is refused when the text appears in any record’s ingredients, which the sheet cell also holds. The step-2 routes had not been saved as built (the preview code sat at /api/records/replace, apply was not routed); now /api/records/replace (fields, used values, apply) and /preview. SHEET STEPS everywhere: the counts to expect in bold, the text to find and to put copied with a click (src/app/_components/SheetSteps.tsx). THE MIDDAY RULE: all-day records resolve 집 / 회사 / 사이트 / 내차 at 12:00 on their date (§15.5.6). Place points Delete now counts records as the list does (a favourite label with the point’s own name no longer blocks it)"],
    ["4.30","8 Nov 2026","#67.5 RENAME AND MERGE FOR THE REFERENCE LISTS (new §15.5.11), asked for by Hyoje on 8 Nov for his People-type clean-up (from an activity perspective to a person perspective: 친목 → 친구, 업무친목 → 업무친구, 업무지인 merged into 업무친구; 경조사 to be split record by record later). The nine reference lists now follow like activities: a new value renames, a value the list already has merges (the old row is deleted, records take the kept value — records are changed, never deleted); preview, one change-list entry, Undo until the next migration (a merge only before the tick). People lists: the dropdown combinations (가족|친목, no records) follow the rename; sheet steps for BB / BC are a regular expression matching the value as a whole | part, run twice; groups that end up side by side with the same method and type (업무친구|업무친구) are left as they are, because the migration reads them as the same people. Undo keeps, per record, exactly which fields changed (extra.hits). Values the code looks for are locked both ways. New src/lib/admin/renameRef.ts. Tested by Hyoje on fargaze-log-test and in production 8 Nov (92a2139). Ingredients, alcohol items and bowel values: after cutover (WBS 67.9). The #71 entry-app design was started and parked the same morning"],
    ["4.52","6 Dec 2026","The detail pane is drawn at once (§15.17): its Repeats and Split rows come in one answer (GET /api/entry/details) that the pane waits for, up to 0.8 s; kept 20 s per record. Hyoje: the Split row came ~0.5 s late and pushed the rows below."],
    ["4.51","6 Dec 2026","Form fixes found by Hyoje (§15.7): Return type only on a 귀가 trip to 집 (it showed whenever a record had one, and stayed after Purpose changed); a cost with no amount starts in the home currency on the edit form too (it reopened as KRW); ‘Tab 2026’ removed from the edit form’s heading (sheet era)."],
    ["5.02","19 Dec 2026","Now: every cross activity but the default (평시) is tinted — those in none of the three lists in soft violet (Hyoje, 19 Dec; violet, as amber is 업무’s) (§15.25.3)."],
    ["5.01","19 Dec 2026","Now: Ongoing moved above Done, and its heading counts the records still to fill in — “Ongoing (3 · 2 to fill in)” (Hyoje, 19 Dec: yesterday’s Fill in records seemed to vanish at midnight; they had moved to Ongoing, which always starts folded)."],
    ["5.00","18 Dec 2026","Done as planned refuses a timed plan whose planned end has a date but no time (it saved a record that never closes; found in the 18 Dec audit, Hyoje chose to refuse it) (§15.31.3)."],
    ["4.99","18 Dec 2026","Regression checks (Hyoje, 18 Dec): rules for every delivery, the save-rules test table, and the audit of the day’s deliveries — two unasked changes fixed (the form’s Done as planned on a timed plan; Now’s Done as planned for odd planned ends) (§15.31)."],
    ["4.98","18 Dec 2026","Fix (Hyoje, 18 Dec: a 식사 plan refused for Foods): v4.91 made no plan wait for its required details; a timed plan with no end time may wait again, as before (§15.28.3)."],
    ["4.97","18 Dec 2026","Done as planned on a timed plan, first in its long press once its planned end has passed (Hyoje, 18 Dec: he meant it for a 12:00 school pick-up and tapped Started as planned, which put it in In progress) (§15.29.5)."],
    ["4.96","18 Dec 2026","How Long’s switch: the cards stay (faded) while the other mode loads, and each mode’s answer is kept while the page is open (Hyoje, 18 Dec: Sum → Split lagged 0.5–0.8 s; the server took ~0.3 s after v4.95) (§15.30.2)."],
    ["4.95","18 Dec 2026","How Long Split’s read bounded at both ends (measured 18 Dec: 2.7–3.3 s, almost all in reading the records around the cards); limit: a record over two days long wrapped round a card’s record is not read (§15.30.2)."],
    ["4.94","18 Dec 2026","How Long gets Time Use’s Split | Sum switch (Hyoje, 18 Dec): Split = each record’s share by Time Use’s Split rules; Sum (the default) = as before (§15.30; §15.19.1 notes it)."],
    ["4.93","18 Dec 2026","Started at… / Done at… / Ended at… on Now’s long-press menus: a small box with the day and time, filled in with the planned time or now (Hyoje, 18 Dec: a plan started a few minutes late, a bill paid at 11:10) (§15.29)."],
    ["4.92","18 Dec 2026","On phone’s reason in plain words (Hyoje, 18 Dec: the address was too technical): “The server didn’t answer within 6 s (saving a plan)” (§15.28.5)."],
    ["4.91","18 Dec 2026","Multi-day all-day plans and records (Hyoje, 18 Dec: the winter break done on its first day showed nowhere). Start (all day) / Started as planned (all day) / End (all day); Done only from the planned end day (the server refuses it before); a record started all day is In progress on its day, Ongoing after; all day at both ends or timed at both ends. On phone shows why the page kept a save (§15.28)."],
    ["4.90","17 Dec 2026","Form fix and Now colours (Hyoje, 17 Dec). The first pick in any drop-down of an untouched form jumped to Now with the Unsaved strip: the drop-down closes through Back, and the v4.87 rule (step over old forms) took that for arriving on an old form (§15.26.1). Now shows the cross activity in a soft colour — 골프 green, 업무 amber, 여행 and 출장 blue, 평시 and any other plain; which ones is set in Names (§15.25.3)."],
    ["4.89","17 Dec 2026","SWEEP AND EFFICIENCY REVIEW (new §15.27, Hyoje 17 Dec). Kept pages: hidden pages no longer measure or follow scrolling (the hidden Calendar re-drew on every change of the page’s size elsewhere; hidden Insights followed every scroll), and re-measure when shown (a resize or fold while hidden left them wrong); one-off menus and pickers close when their page is left. Server: three indexes — by activity (How Often / Since Then / How Long cards, Sleep, Bowel, the cross activity’s periods each looked through every record of all years) and by food / drink item (the form’s ingredients fill). New standing rule: a change that alters an app-wide assumption lists it and sweeps the code for what relies on it before delivery."],
    ["4.88","17 Dec 2026","Kept pages fix (Hyoje, 17 Dec): the “Saved · Undo” toast came back every time Now was revisited. Now’s address after a save (?saved=…&id=…) was remembered as where Now was left, so its menu item went back to it. One-off notes (saved, id, deleted, queued, from, why) are no longer part of where a page was left, and Now shows the toast once per address."],
    ["4.87","16 Dec 2026","Kept draft follow-up (Hyoje, 16 Dec: new New / Edit forms appeared when going Back). Back / Forward onto a form that isn’t the waiting draft — saved, cancelled, discarded or left unchanged — steps over it; Back only ever brings back the draft."],
    ["4.86","16 Dec 2026","A KEPT DRAFT (new §15.26, Hyoje 16 Dec). A form with unsaved changes left through the menu bar waits hidden instead of asking “Leave without saving?”; an amber strip under the bar (“✎ Unsaved: 식사 · Back to it · ×”) brings it back as left. One draft at a time: another form asks “Discard the unsaved …?” (No → back to the draft). Only while the app is open (Hyoje: just to check Calendar or Search). 159 tests; clicked through at 1000 and 344 px."],
    ["4.85","16 Dec 2026","Kept pages fix (Hyoje, 16 Dec): the Calendar’s day pop-up stayed on top of the edit form opened from its detail pane. Pop-ups drawn on the page body (createPortal: the day pop-up, the detail pane, Insights’ modals and the Spending and Insights drop-downs, the chart tooltip, the form’s pickers) escaped the hidden page’s box; keptPortal now draws them only while their page is on screen, and they come back with it."],
    ["4.84","16 Dec 2026","Small follow-ups (Hyoje, 16 Dec). Now’s Copy recent list closes and its search clears when Now is left — with kept pages (§15.24) it was still open, with the old search, after a copy (not intended: a side effect of keeping the page). §15.25 notes: planned trips do not count for the suggestion (Hyoje: a cancelled trip would mean undoing plans); a copy keeps the copied record’s time, so its suggestion is for that time until Now is tapped."],
    ["4.83","16 Dec 2026","CROSS ACTIVITY OF A NEW RECORD (new §15.25, Hyoje 16 Dec). To avoid saving 평시 while travelling: a running 여행(기간) / 출장(기간) gives 여행 / 출장; else the record before carries over; else 평시. Loose by Hyoje’s choice (업무 and 골프 have no exact rule). Filled until changed by hand, with a small “From 여행(기간)” / “As the record before” under the field; read with the overlap check the form already sends (no extra request). Now shows each item’s cross activity after its place. 158 tests; form and Now rendered at 344 and 1000 px."],
    ["4.82","16 Dec 2026","SMALL CHANGES (Hyoje, 16 Dec; §15.24.4). Spending’s filters: one line on a wide screen (the Fold’s inner screen), two on a narrow one (Period; then Activity type, Leave out items, Show); the label shortened to “Leave out items” (the full wording on hover). Calendar’s first view on a touch screen: Month when the screen is 640 px wide or more (the inner screen), 3 days when narrower (the outer screen); a computer keeps Month. Repeat fix: “This and following” on a plan saved after its start (so it became a record) left that date free in the new repeat, and the fill made it again — the done plan now counts as the new repeat’s first occurrence."],
    ["4.81","16 Dec 2026","KEPT PAGES (new §15.24, Hyoje 16 Dec: approved and built). The five menu pages behave like tabs: once visited they stay open, hidden behind the page on screen, and come back as they were left — filters, tabs, drill-downs, search, scroll — with no requests. After a save anywhere in the app each other kept page reloads its data once when next shown (its choices kept); Now reloads on every return. Menu items go back where each page was left (Calendar’s view and day); the page you are on → its plain address. Hidden pages: the address bar’s query held, keys and the Calendar’s minute tick paused. The menu stays at the top. 154 tests; production build checked and clicked through at 1000 and 344 px."],
    ["4.80","14 Dec 2026","PLAN NOTIFICATIONS (new §15.23, Hyoje 14 Dec: approved and built). Per plan, a 🔔 chip beside Google Calendar with two ticks — At the start, 10 minutes before — Off by default (no Sleep notifications unless ticked); a repeat carries it to its plans. Near-future only: each ticked plan holds plan.alertAt, and a per-minute Vercel Cron reads only plans whose alertAt has come (a partial index; one read a minute, finding nothing most minutes). Each sent once (keyed by the start, so a moved plan notifies again); never late (a reminder after the start, or a start alert 15+ min late, is dropped). Per device: /admin/notifications, “Notify me on this device”, with Send a test. log only (VAPID keys); test.log and the demo answer at once. 150 tests; production build checked."],
    ["4.79","14 Dec 2026","NOW SHOWN AS THE CALENDAR DOES (Hyoje, 14 Dec, from 카드값 인출 at 18:00 KST = 09:00 GMT shown as “18:00” and sorted above 10:23). Times are the viewer’s clock, with the record’s own time and zone beside them when that zone’s clock differs: “9:00 (18:00 KST)”, “16:30–17:00 (1:30–2:00 KST)”. Every list is ordered by the real moment. Done today, In progress and Ongoing take their day where the viewer is (this replaces v4.45’s “still use the record’s own dates”): Done at 02:00 KST on the 15th is in Done on the 14th in London (Hyoje). All-day records keep their own date; the record pane and the form keep the record’s own time and zone; stamps (made on the device) are unchanged. 143 tests; Now rendered with KST and GMT items."],
    ["4.78","14 Dec 2026","FORM FIX (Hyoje, 14 Dec: a repeating 체중 plan showed BODY · REQUIRED, but once started, its Edit page had no Body card, and an added one said only BODY). The edit form used the activity’s field rules only for new entries and plans. Now an existing record gets them too whenever saving will insist on the required groups — still open (as loaded or as edited) or flagged as needing details, the server’s own test (records/edit.ts): the shown and required sections open by themselves and say “· required”. A finished record opens as it is. GET /api/records/<id> now also returns needsDetails. Checked on a rendered form (open 체중 → Body · required; finished → no Body)."],
    ["4.77","14 Dec 2026","TIME USE FIX (Hyoje, 14 Dec: 수면 15h 28m on today’s Trend point, while its records gave 5h 34m). “Per day” divided by the part of the period that had passed — today at 08:38 = 0.36 of a day — so this morning’s sleep was stretched to a 24-hour day. The agreed rule (§15.12) is per CALENDAR day: a day still running now counts as one whole day, so today’s point shows what was recorded so far; a period’s per-day figures divide by the days it touches. 139 tests."],
    ["4.76","13 Dec 2026","Demo live at demo.fargaze.co (Hyoje, 13 Dec). Fix found on its first Now: a repeat plan (the Sunday video call) and the generated record for the same event would both show, the plan then overdue. Now the top-up runs the app’s repeat fill first, writes today, and settlePlans marks each of today’s rule plans that a generated record covers as done (linked to it, doneBy confirmed); all demo rules are ‘ask’ (an ‘auto’ rule would make the app write a second record). 138 tests."],
    ["4.75","13 Dec 2026","§15.22.7 STEP 3 BUILT — the writer: src/lib/demo/write.ts (assertDemo; dayDocs through buildRecord; writeDays in batches of 200 at ≤ 50 writes a second; writeSmall replaces the master lists, settings, repeat rules, one-off plans, stamps and presets; buildAll, nightly, topUp), src/lib/demo/extras.ts, scripts/demo-build.ts (npm run demo:build), /api/cron/demo (Vercel Cron 04:41 UTC; does nothing unless DEMO_SITE=1), the top-up in /api/entry/home (DEMO_SITE=1 only), auth.ts (the owner signs in as demo on the demo site). 137 tests; production build checked. Not run against a database yet."],
    ["4.74","13 Dec 2026","§15.22 after Hyoje’s review of the sample days: the children’s activities are named as Alex’s part in them (Putting the kids to bed, Helping with homework, Taking the kids swimming — as Hyoje’s own 공부 봐주기); the school run is two journeys, Home → School with the children and School → Home alone (return type After the school run), then work at home; no Christmas cross activity (Christmas at home is Normal, just off work). Now 26,306 records to 12 Dec 2026, 14.6 a day, 30.0 MB. Hyoje stays on the classic project with the handover (13 Dec)."],
    ["4.73","13 Dec 2026","§15.22 APPROVED (Hyoje, 13 Dec) with 5 years from 1 Jan 2022, never dropped, and Google Calendar as a later step. STEP 1 BUILT: the pure generator src/lib/demo/ (seed, cast, stories, day, masters). 1 Jan 2022 – 12 Dec 2026: 25,927 records (14.3 a day), 29.6 MB of documents measured (indexes not counted), 206 master rows; every record passes buildRecord and the master-list check (as the app’s save); the same date gives the same records and IDs; the stories checked in tests (average bedtime 38 min earlier in Apr–Dec 2023 than in Apr–Dec 2022; runs longer, none while injured, 21.1 km on 12 Oct 2025; Lisbon in WEST; the flight home from New York EDT → BST). One unmarked overlap left in 25,927 (a car wash during a late breakfast). Next: Hyoje reviews sample days, then the writer and the first build."],
    ["4.72","11 Dec 2026","THE DEMO (new §15.22, PROPOSED, WBS 84): Alex Morgan’s 3 years made by a pure, date-seeded generator that writes forms and passes them through the app’s own buildRecord (so the demo obeys every rule the real site does); its own Vercel project and database fargaze-log-demo on the same cluster (Hyoje 11 Dec: no second cluster for now), so the generator is gentle with it: the 3 years are built once, slowly, and each night only the days visitors touched, yesterday and the window’s two ends are rewritten. Also: Since Then shows the Descriptive badge (was Facts; Hyoje 11 Dec)."],
    ["4.71","11 Dec 2026","§15.21 APPROVED BY HYOJE AND BUILT (11 Dec): POST /api/entry/offline (the pack: 6 database calls whatever the number of items, each copy what its own route answers); the page saves it into the worker’s data cache when Now changed or the pack is over 2 h old; the worker’s warm message keeps only 3 pages + 4 data lists (ingredients moved there) and ignores item lists; attachDatabasePool with maxIdleTimeMS 5 s; [db] log lines; syncSoon claimed once per user (gcal_state.soonAt). Also found while counting: every Now load sent home twice (the zones arriving re-ran the load) — fixed. Checked with the production build and the real worker (15.21.7)."],
    ["4.70","11 Dec 2026","THE 11 DEC CONNECTION INCIDENT AND HOW THE APP SENDS REQUESTS (new §15.21, PROPOSED, awaiting Hyoje’s approval; no code yet). Facts from the Atlas chart, the Vercel logs and the code; what is proven and what is reasoned kept apart. Two limits of the free cluster, not one: 500 connections per node and 100 operations a second (above it Atlas queues). Connections stayed open 5–20 min after the burst: held by idle Vercel instances. Design: one offline pack per Now instead of 2–3 requests per item, written to the cache by the page (the worker does no data warm-ups, so an old worker can’t be given new work); attachDatabasePool; a connect log line; syncSoon once per user; test.log and the demo on a second free cluster. Corrects the reasoning of v4.68 and §15.20.3."],
    ["4.69","11 Dec 2026","WARM-UP GUARD (§15.20, Hyoje 11 Dec): a reload of Now while a warm-up batch ran sent the whole batch again (the page marked items only when the batch ended, and the new page knew nothing of it). Now: one queue in the service worker for every warm-up message (never more than one request at a time in all); a URL already queued or running is skipped; each saved copy is reported at once to every open page (tellWarmed), so a reloaded Now marks it too. Tested with the real worker and a reload mid-batch: 19 fetches for 17 URLs (was one full batch per reload), one at a time."],
    ["4.68","11 Dec 2026","WARM-UPS ONE AT A TIME (§15.20, 11 Dec): Atlas alerted twice (14:36, 14:45 UK) — the primary reached ~400 connections from about 14:35 to 14:45, during Hyoje's first Nows after the field-test fixes (6ebef23). The service worker fetched every warm-up URL at once (Now's fresh list: up to 3 per item); Vercel ran many function copies, each with its own MongoDB pool (maxPoolSize 5 + monitoring). Now the worker fetches them one after another. Likely cause from the timing and the code; not proven (Vercel logs would show the burst)."],
    ["4.67","11 Dec 2026","LEAVE WITHOUT SAVING ON PLANS (bug, Hyoje 11 Dec): every plan (수면, 저녁 준비, 통학버스 맞이) asked 'Leave without saving?' on Cancel with nothing changed, online too; records didn't. A plan opens like a new entry, with Whole meal ticked when nothing would be lost (11 Nov) — also on a plan with no food — and the saved tick (food.wholeMeal) follows the tick, so the form differed from the stored plan. Now the form as it opened also counts as unchanged (RecordEditor openKey). Also: a repeating plan's repeat is read within 4.5 s (readWithin), as the record's."],
    ["4.66","11 Dec 2026","OFFLINE EDITS, FIRST FIELD TEST (§15.20.3, Hyoje 11 Dec): Coming up opened, In progress didn't, some Done panes said No signal. Causes: the edit form also waits for the record's repeat, which was never saved, and with a weak signal and no copy the service worker waits for the network for good; and Now marked items as saved when it asked, not when they were saved (the first Now after the update, still on the old worker, and any weak-signal Now marked them for good). Fixed: the repeat is saved too; reads give up (repeat 4.5 s, record and pane 8 s); an item counts as saved only when the worker confirms it."],
    ["4.65","11 Dec 2026","OFFLINE EDITS OF WHAT NOW SHOWS (new §15.20, Hyoje 11 Dec: at a club house with a weak signal a tap on an In progress title did nothing and an edit was lost). Now's items open in /entry/edit (?id= / ?plan=), kept on the phone; items new or changed on Now are saved in the background; Save waits about 5 s, then keeps the edit in the outbox; the server merges only the changed fields (the phone wins on the same field). Repeats and the overlap questions about other records still need a signal."],
    ["4.64","11 Dec 2026","PORTIONS, A NEW FOOD (§15.18.2, Hyoje 11 Dec): a new food joins the unpinned foods and they share what the pinned leave, the new one an equal part — A pinned 50% + B, add C → B 25%, C 25% (v4.63 gave C 33.3% of the whole meal and B 16.7%, and with A pinned at 70% left 133% red). No pins: 100 ÷ foods as before; pinned at 100%: the new food starts at 0."],
    ["4.63","11 Dec 2026","WHOLE MEAL PORTIONS WITH PINS (§15.18.2, Hyoje 10–11 Dec: sometimes one food's portion is fixed, sometimes the others should shrink evenly). Typing a % pins that food (a pin by its box; tap to release); the unpinned foods share what is left so the total stays 100%, keeping their ratios; a new food starts at an equal share taken from the unpinned ones; Even (under Portions) gives the unpinned equal shares; pinned alone over 100% → nothing moves, Portions red. Pins are page-only like portions."],
    ["4.62","10 Dec 2026","BASE CURRENCY AS A SETTING (§15.18.3, Hyoje 10 Dec; before the demo): costs are stored and added up in the user's base currency — name setting baseCurrency, default KRW (Hyoje's site unchanged), the demo GBP; cost.amountKRW keeps its name. No ₩ or KRW written into the pages any more: the form, the detail pane, Spending (table unit ₩1,000 for a currency without decimals, else 1), Search, the change list, the Exchange rates list. A foreign cost's base amount is rounded to the base currency's decimals (pence). NEW ROWS ON TOP: the heading '+ Add' links put the new food / drink / alcohol / item / exercise / people group first; rows keep stable keys so a row's own state stays with it."],
    ["4.61","9 Dec 2026","LINE CHARTS BESIDE LONG GAPS (Hyoje 9 Dec: 팔굽혀펴기 and 달리기 trend lines looped where a short step follows a long gap). The shared curve (smoothPath, tension 0.2) now limits each control point's pull to half of its own section's width, keeping its direction, so the curve never runs backwards. Evenly spaced points pull 0.4 of the width and are drawn exactly as before."],
    ["4.60","9 Dec 2026","NOW PAGE SPEED (§15.18.3; Hyoje 9 Dec: the Now page takes 0.5–3 s). The overlap tags on every Now load (and the form's overlap check) asked for records started before tomorrow and ended in the last 3 days or not at all; with only the start index, that matched every record ever and checked each end. Now two parts, each served by a new index { userId, end.datetime }: records ending after the time, records with no end. Same records as before. The server log's '[timing] home' line now also shows the planned ends and the overlaps."],
    ["4.59","9 Dec 2026","HOW OFTEN AND HOW LONG AFTER HYOJE'S FIRST LOOK (§15.13, §15.19, 9 Dec): windows reaching back before the ITEM's first day are n/a except the shortest, which is cut at that day (*) — a 정수기 filter first changed this March no longer shows 'every 913 days' on 5y, and 아침 준비 recorded for 27 days shows only 1m (was: cut at the user's first record). Both show the count under each bar (How Often: days done; How Long: records), 1,000 and more as '1.2k'. How Long: the median taken away, two cards per row like How Often. The bar numbers use a tighter type so they fit the Fold's outer screen."],
    ["4.58","9 Dec 2026","HOW LONG (new widget, §15.19; asked for and designed with Hyoje on 9 Dec): how long something usually takes (정원 물주기, 손톱 깎기, 목욕, 부모님 영상 통화). Time & Habits, after How Often; items and Add pop-up as How Often; counted per record (a 1 h and a 2 h 목욕 on one day average 1.5 h); records with a start and end time only, whole real length; by end day over 5y · 3y · 1y · 6m · 3m · 1m: the average as the bar, the median and the number of records under it, then Last. Cards in insight_settings.howLong (§6.15), following renames like the other cards."],
    ["4.57","9 Dec 2026","HOW OFTEN AND SINCE THEN CARDS FOLLOW RENAMES (§15.18.3, bug found 9 Dec when Hyoje moved 식사 준비, 식사 정리 … from 생활 to 가사): a card kept the old category, found nothing and showed –. An activity rename, move or merge and a category rename or merge on /admin/activity now carry the cards over in the same transaction; the preview says so; Undo puts each widget's cards back while they are still as the change left them. Cards broken by a move made before this are re-added by hand."],
    ["4.56","8 Dec 2026","Now page (§15.18.1, Hyoje 8 Dec): Stamps and Coming up fold too, and Stamps shows its count; each list's fold is kept on the device; a new stamp unfolds Stamps so its note box shows. The name Stamp stays (Hyoje: its main use is catching the time when a full entry isn't possible; notes and to-dos on a stamp are an extra use)."],
    ["4.55","8 Dec 2026","Food & drink follow-ups (§15.18, Hyoje 8 Dec): the level pills fill Type's height so their bottom lines up with 음료/간식 · 음주; the Whole meal tick (now labelled Whole meal) and + Add keep their place, the total sits beside Foods; the note under the whole-meal amount is replaced by a third column, Portions, with the foods' total share, red unless 100%; a new form no longer opens Food & drink (the tick alone is not content). Fixes a v4.54 slip."],
    ["4.54","8 Dec 2026","FORM AND NOW PAGE IMPROVEMENTS (new §15.18, Hyoje 8 Dec): the menu and page Today is renamed Now; Coming up, In progress and Done show their counts and Done folds (remembered on the device); the Whole meal tick is saved on the record (food.wholeMeal, §5.2) and the form reopens with it on, and with it off the foods' total shows; Food's Carbs / Fat / Spicy are three short rows beside Type; × clears long boxes; the phone keyboard's Done key on name and ingredient boxes, and a word typed there is added when the box is left; every '+ Add …' is a small link on its heading line; Repeat and the Google Calendar tick share a row and the Time help sits behind a ?; boxes about 30 px tall; People's Remove group is a ×; the Activities list keeps a category on one line; Insights loses its subtitle. Debug routes: test-sheets removed; data-check and db-stats read the signed-in user only."],
    ["4.53","6 Dec 2026","Wording only (§15.7, Hyoje 6 Dec): an all-day plan is ALL DAY or SOMETIME THAT DAY — not always the latter. Done (all day) records the first, Done now the second; the rule of v4.50 is unchanged."],
    ["4.50","6 Dec 2026","ALL-DAY PLANS STAY PLANS UNTIL DONE (§15.7, Hyoje 6 Dec). An all-day plan is a plan whose time is not decided yet: it stays in Coming up until Done, Done now or Start now — also when its day comes or passes, and when its form moves it to today or a past date. A new all-day entry for TODAY is a plan (until v4.49 it was a record at once, from 00:00); a past day is a record, a later day a plan. A record whose date moves to a later day, all-day ones included, goes back to Coming up. Today no longer lists an all-day record with no End dated today or later under In progress, and ‘until’ is left out when the planned end has no time to show. Found by Hyoje: an overdue all-day plan moved to today on its form became an open record (‘since tomorrow · All day · until ·’ after a second move)."],
    ["4.49","5 Dec 2026","The record pane’s Someone else’s place gets the same Map / + link as Place (§15.7, Hyoje)."],
    ["4.48","5 Dec 2026","OVERLAPS AS LAYERS AND SPLIT | SUM (new §15.17, Hyoje 5 Dec; tested by him on test.log). Time Use has two views: Sum (every record its whole length — what did I do, and for how long) and Split (every minute counted once — where did my hours go). In Split, each overlap is decided by Hyoje on the later record (log.overlap, §5.2): INTERRUPT (it takes the time; what ran pauses), SHARE (split evenly) or IN THE BACKGROUND (takes no time while the other runs) — by which activity matters more, not by shape or name. Unchosen records keep the 29 Nov rule (inside → interrupt, otherwise share). The form asks in the Time section; one-tap starts interrupt with a ‘Share instead’ toast; Today tags paused / shared / background and offers End when paused; the detail pane shows each record’s Split time (‘1h 20m of 2h · interrupted by … · shared by …’); the export adds CL / CM (ROW_FORMAT 4); npm run overlaps lists recent cases. Replaces the 29 Nov ‘innermost wins’ rule and the short-lived Parallel activities setting. Also: a record’s Edit opened from the Calendar returns to the same view and date (§15.7)."],
    ["4.47","5 Dec 2026","PLACE LABELS (Hyoje, 5 Dec): the admin page “Favourite places” is renamed “Place labels” — its rows (집, 회사, 이준관 집, Morrisons …) are labels that mean a different real place in each period, not favourites; messages say “place-label period”. The collection (favorite_place), the page address (/admin/favorite-place) and code names stay. The Place, From and To suggestions no longer put the labels first: every name ranks by use alone (§15.16.6); a label nobody has used yet is not offered until it is."],
    ["4.46","4 Dec 2026","TIME USE SUMMARY (§15.12.2, §15.16.4): the 100% stacked bar follows the Category | Activity switch (on Activity, one segment per activity), and on Activity each activity has its own colour in the bar and the list, as in the Trend (was its category’s); the list shows 90% of the recorded time first (was 80%). §15.12.2 brought up to date (it still said the first 6 lines + ▾)."],
    ["4.45","4 Dec 2026","REPEATS AND COMING UP ACROSS TIME ZONES (§15.16.7), from Hyoje’s KST bill (“매월 5일, 주말이면 다음 월요일, 06시 KST”): written down that a repeat’s dates, its weekend move and its zone code all follow the rule’s own zone (the start’s zone row, e.g. Asia/Seoul for KST). Fixed: a plan made to repeat stayed on its own date even when the rule moves it (Sat 5 Dec kept, Mon 7 Dec made too) — now it is kept only on one of the rule’s dates; and Coming up judged a plan’s day by the plan’s own zone (06:00 KST on 5 Dec = 21:00 GMT on 4 Dec was missing on the 4th) — now by the viewer’s. The Place suggestion list stays one list (Hyoje, 4 Dec)."],
    ["4.44","4 Dec 2026","THE FORM’S SUGGESTIONS written down in full (§15.16.6), from the code, after Hyoje asked why a renamed place was still offered: which values each box suggests (Place, From and To and Someone else’s place share one list: names in those four fields plus every point name, favourite labels first in Place / From / To), the order, the filter, where the list is kept; and the 4 Dec fix — every rename, merge, Missing-points rename, Find & Replace and their Undo now clear it at once (forgetFormUsed), and a server’s memory copy is used only while it is still the saved one. The Missing-points Rename (since v4.28, §15.5.10) is pointed to from §15.16.2."],
    ["4.43","4 Dec 2026","KOREAN NAMES AS SETTINGS AND 2–4 DEC FIXES (§15.16, §6.16). Every Korean name the code looked for (수면, 대변, 평일 업무, 식사, 기록, 타인, 집, 나쁨 / 보통 / 좋음 …) and a few English ones (GBP, na / n/a, H / M / L) is now one of 35 per-user settings in name_settings, edited on /admin/names; unset ones use Hyoje’s names. A rename or merge on the admin pages moves the setting too, along with open plans, repeat rules and the Calendar’s Hide list, and Undo puts them back; the old locks on code names are gone. Korean screen text turned into English. Repeats with an end date or a number of times are made in full (up to ten years / 1,000 plans); the detail pane shows a record’s repeat. Insights: a compact global filter and Fold / ↑ Top buttons; Time Use’s list shows the lines making 80% / 90% / 100% of the time (29 Nov). Fixes: an End date jumping to tomorrow while a time was typed; a zone code wrong for its date (BST in December) now a warning; duplicate stamps and lost stamp notes on a weak signal; the service worker’s timer making Today show “On phone” after every End now. Permanent tests: npm test (45)."],
    ["4.42","29 Nov 2026","29 NOV IMPROVEMENTS (§15.15). Time Use: a record wholly inside another takes that time in full (the 일상 업무 way; partial overlaps still split evenly); 기록 and 기념 left out; 간식 split by cross activity like 식사 / 음료 / 음주; a tap on an activity lists its records with what each gave; colours ranked as if 수면 and 일상 업무 were on, so the switches don’t move them. Insights: slim Planned cards (Place, Travel & Business Trip, Golf, Reading, Study, Movie), new groups Hobbies & Interests and Financial Status, Interactions moved to Time & Habits, Work & Social removed. Today: End now no longer flickers back on a slow signal; ended-but-unfinished records keep their end and show “needs details” in In progress (log.needsDetails); an all-day plan’s button is Done. Form: the Now colour also on an opened plan and within 5 s; a start typed by keyboard no longer throws the ends; a copy of a future plan keeps its date. Calendar: the time zone is remembered (calendar_settings.timeZone). Repeat: monthly on day 29–31 in a shorter month — skip, the last day, or the 1st of the next month (log_repeat.monthShort)."],
    ["4.41","28 Nov 2026","HOW OFTEN AND SINCE THEN (new widgets, §15.13, §15.14; asked for by Hyoje on 27 Nov as Frequencies and Since then, designed and built on 28 Nov). Both pick their items with one shared Add pop-up: one search over category › activity › title, three kinds of item — an activity, a record title (whole, under its own activity) and Contains (an activity’s records whose title contains a keyword, any case: 구매 › 생활 + 장보기); cards are kept in a new collection insight_settings (§6.15) until ×; counted up to today, the global filters not used, 타인 records counted. HOW OFTEN: one card per item — last done and a bar chart of ‘every N days’ over 5y · 3y · 1y · 6m · 3m · 1m (window days ÷ days done) and the days since, each window bar drawing a dashed line across so it shows where ‘Since’ reached; counted by days, a record counting on its END day. SINCE THEN: First (since the earliest record started) or Last (since the latest one ended); ‘8y 8m 25d’, the days and the date, and a quiet note when a round number is within 7 days (‘1,000 days in 3 days’, ‘9 years today’). The Time Use group renamed ‘Time & Habits’ and holds all three."],
    ["4.40","28 Nov 2026","WIDGET IMPROVEMENTS (new §15.11, Hyoje’s list of 27 Nov): Drinking Summary — Relation joins the left column, People fills the right; Drinking Trend — the old Freq tab dropped, Rest renamed Freq and first, Amt(sum) / Amt(ave); Exercise Trend — a tap on a timeline cell opens that week / month by day with each day’s sets; Interactions Summary rebuilt on the RECORD as the unit (a record with 가족 and 친구 counts once, in a “가족 + 친구” slice), pies whose rows line up across Interactions and Unique people, Count / Time, a Relation filter, By activity (category → activity, folds to 6 lines), 15 people in 3 columns; the Interactions Trend on the same rule. SHARED: the pie’s legend to the right (10 px) and a 76 px pie; one duration format for every page (“2d 03h 05m” past a day). TIME USE (new widget, §15.12): recorded hours of the period, what they went on (overlaps split evenly; 평일 업무 / 휴일 근무 as background → 일상 업무; meals by cross activity; 타인, (기간), quiet 음료 and the Hidden activities left out), switches for 수면, 일상 업무 and Category / Activity, and a Trend (hours per day, stacked area; tap a point for its breakdown)."],
    ["4.39","27 Nov 2026","VERCEL CPU (new §15.9.7): the free plan’s 4 hours of Active CPU ran short after daily use began (10–18 min a day); Pro taken; Today’s links no longer prefetch, the offline warm-ups are rarer and skip fresh copies, the middleware no longer runs for /api (every route checks the sign-in itself; the old debug routes too), the Google library loads only when an event is sent. DAILY-USE FIXES (§15.7.15): the Repeat number boxes can be cleared; on a copy, Start’s Now is red when the copied start has passed and blue when it is still to come. SWIPE (new §15.10.2): on a phone, Day / 3 days / Week / Month, search’s Month mode and Today’s side calendar move to the next or previous period with a sideways swipe. THE SIDE CALENDAR: the right height when Today is scrolled, and ☰ for the Calendar’s filters."],
    ["4.38","26 Nov 2026","GOOGLE CALENDAR SYNC FROM THE APP (new §15.9; §13’s Apps Script retired): a ‘Google Calendar · Family’ tick on the form; one way, the app → Google, in the background after each save, on Today / Calendar loads and nightly (Vercel Cron); a plan’s event moves to its record; old Apps Script events taken over when their record changes; exact times with each point’s own zone. THE CALENDAR’S HIDE LIST (new §15.10): the category ticks replaced by entries ‘category – activity | All’ for records, plans or both, with the fixed switches, ticked = hidden; hidden activity names and category colours moved to /admin/calendar-settings. A refused press settled elsewhere leaves Waiting to send (§15.7.15). The build’s type check kept under its memory limit (§15.9.6)."],
    ["4.37","25 Nov 2026","RENAME AND MERGE FOR INGREDIENTS, ALCOHOL ITEMS AND BOWEL VALUES (WBS 67.9, new §15.5.12): as for the reference lists — type a new name (rename) or another row’s name (merge), preview, past records and open plans follow, Undo; no sheet steps. SPEED AND A WEAK SIGNAL (new §15.7.14): a tap on an in-app link no longer hangs with a weak signal (the service worker gives up on the RSC request after 2.5 s / 0.4 s, so the page loads itself from the saved copy); Copy recent’s search results are saved for offline; the form’s suggestion lists are kept in the database (entry_cache) and on the phone, so New / Edit open at once; Today’s reads run together, with two new indexes on log; [timing] lines in the server log."],
    ["4.36","25 Nov 2026","REPEATS COMPLETE (§15.7.12). A record’s edit form has the repeat field: a record made to repeat starts the repeat on its date and counts as that day’s occurrence (doneAs); it can be saved with nothing else changed. A record that came from a repeat shows the repeat greyed, with ‘change or stop it from one of its plans’ (GET /api/entry/repeats?record=<id> → ruleOfRecord). Today’s long press on a repeating plan offers Delete this event / Delete this and following events / Delete all events (Today’s items carry repeatId and occurrence). Fixes: Custom… ‘After 10 times’ left as shown saved 1 time; every 2+ weeks now made about 13 months ahead too (every 4 weeks looked as if it stopped)."],
    ["4.35","25 Nov 2026","REPEATS AS GOOGLE CALENDAR DOES THEM (new §15.7.12), built 24–25 Nov. ‘Does not repeat ▾’ under Start / End on the New form and a plan’s form: Daily, Weekly on (the day), Monthly on day N, Monthly on the Nth / last (weekday), Annually on (the date), Annually on 음력 (the lunar date), Every weekday, Custom… (every N days / weeks / months / years, weekday chips, monthly by day or by weekday, Ends never / on / after N times). Two things Google lacks: yearly on a LUNAR date (Korean lunar calendar from Intl ‘dangi’; birthdays, 제사, 설, 추석) and monthly on day N moved off a weekend to the Friday before or the Monday after (salary, a bill); plus Count as done. Changing or deleting a repeating plan asks This event / This and following events / All events. Repeats two weeks or more apart are made about 13 months ahead (closer ones 60 days). Fixes: repeat actions opened from the Calendar did nothing (24 Nov); an end date now removes plans after it. CALENDAR (§14.5, §15.7.13): Day / 3 days / Week rewritten as Google Calendar draws overlaps — columns, a piece layered only when its titles would not clash, widened over free columns; Back no longer returns to a saved form; Calendar search results as Schedule or Month, with matching open plans under Coming up, counted apart."],
    ["4.34","22 Nov 2026","IMPROVING WHILE RUNNING, 17–22 NOV (new §15.7.11). /admin/activity gained Required and Shown columns: each activity’s field groups edited as chips, the category’s shown grey when it has none; the activities the code looks for by name can change only their groups. Today acts at once: Start and End show straight away and are sent in the background (6 s, then the phone’s queue under the same record ID); a refused press stays in Waiting to send with its time, with Try again. Faster offline fallback (2.5 s page, 3.5 s data, then a quiet retry). A side calendar on Today (the Day view; beside Today on the Fold’s inner screen and a computer, over it on the outer screen) and a date navigator for Day, 3 days and Week; the Calendar opens in 3 days on a touch screen. Calendar Rows can hide 평일 업무 and 음료 at 집 / 회사 / 사이트 / 2단지 when done alone. Fixes: editing a plan no longer finds itself as a duplicate; a record still going whose start moves into the future goes back to Coming up; Done now and Start now work on an overdue plan; spaces type in Place and Detail; Place + Detail on the edit form; every route end on the Places map has a dot; the ▲ / ▼ markers stay under pop-ups. Also: sleep quality as pills, Notes folded, Map / + beside the place in the record pane."],
    ["4.33","14 Nov 2026","THE EXPORT (#72) IS DONE AND THE SHEET IS FROZEN (#74), new §15.8. A separate spreadsheet, FarGaze Export, holds every record in one tab per year (2010, 2018 … 2026), in the year-tab layout the migration reads, plus CJ record id and CK planned end; npm run export rewrites only the year tabs whose rows changed (a fingerprint per tab), --all rewrites everything, and a nightly GitHub Action runs it at 02:53 UTC. Every row is read back through the migration’s own reader (--check, --verify): 46,484 records read back exactly in production on 14 Nov. The Archive file’s 2026 tab was frozen at midnight 13/14 Nov and renamed ~2026.11.13 (a keepsake, never updated). The export file separates items with • and people groups with ‖, so the app now accepts commas, + and | in names and notes. Nothing is repeated in the sheet any more: Mark repeated, the sheet steps and the waiting counts are gone; the change list stays as the history with Undo. Also 13–14 Nov (§15.7.10): Ended at start and = Start; Done by start time; Copy in the record pane; open plans in Copy recent; + New ▾ on the Calendar, back to the Calendar after saving; Food & drink in one row per item, + Note beside the ingredients; activities ordered by the last 30 days; End follows Start."],
    ["4.32","12 Nov 2026","THE ENTRY APP IS IN DAILY USE (§15.7.5–15.7.8). Pilot go-live 10 Nov: Hyoje enters real records in production; the sheet stays the backup until cutover. Step 3 OFFLINE built 11–12 Nov in three slices and switched on in production 12 Nov: a service worker keeps the app and its lists on the phone; new entries, stamps and the buttons on Today (Start, End, Done now, Started / Ended as planned) wait in an outbox with phone-made IDs and are sent in order. Entry renamed TODAY. Calendar: records quiet (tinted), plans solid, records still going dashed after now, unconfirmed plans ringed red; overlapping events layered instead of split; a 3-day view; markers for events above / below; plans open read-only. Back closes pop-ups. Drop-downs became pills or a sheet of pills. Copy recent keeps one row per place. Insights include today (except the per-day widgets). Fixes: Vercel functions moved to Dublin next to Atlas (much faster); the HTTP 500s (a schema clone after use) fixed. Repeats page moved to after cutover"],
    ["4.31","10 Nov 2026","THE ENTRY APP (WBS #71, new §15.7), steps 1 and 2 built 8–10 Nov and tested by Hyoje on test.log.fargaze.co: Home at /entry (the landing page) with Coming up, In progress, Done and Ongoing; New, Copy recent and Stamp; plans in log_plan with Start now, Done as planned and Done now; drafts (an open record may wait for its details); the planned end (End is when it ended; plans and records still going carry plannedEnd); repeats (page still to build); presets built and hidden; long-press menus; ingredients filled from the latest record; npm run plans for a Plan tab; the Calendar draws open plans and records still going. Records made in the app carry origin: app (no sheet steps). Next: step 3, offline"],
    ["4.21","26 Oct 2026","DAILY STRIPS FOR DIET AND DRINKING; ONE RULE FOR FUTURE DAYS; MONTHS IN THE CALENDAR (§9.3.3, §9.3.4, §9.3.9). Diet: the Spicy days strip is replaced by Daily diet · carbs — each day coloured by its carbs index (below 4 blue, 4–8 amber, over 8 red), tooltip listing every food- or drink-bearing record of the day (time, meal type, items, 🌶 on a meal rated H, servings in 인분 or a drink-only record’s shared amount), opening upwards; diet.summary gains days. Drinking: a Daily drinking strip under the drinks row (below 4 blue, 4–10 amber, over 10 red), tooltip with the day’s total and each record’s items as logged and drinks; drinking.summary gains rangeStart, rangeEnd and days. Shared colours and band rule in src/app/insights/_lib/day-bands.ts. Strips and calendars in Diet, Drinking, Exercise and Sleep now cover the whole period and draw days from today on as future days (faint, no border, ‘not yet’; futureFrom = localToday()); exercise.summary gains rangeStart / rangeEnd. The calendar pop-up marks months: ‘Oct 1’ in bold on each 1st and on the first day shown, and a stepped line along each month boundary. Checked by Hyoje on 26 Oct"],
  ],
  [1100, 1300, 6960]
));
C(spacer());

C(new Paragraph({ children: [new TextRun({ text: "Part I · Foundations", bold: true, size: 28 })], spacing: { before: 280, after: 140 } }));

// ===== 1. OVERVIEW & GOALS =====
C(h1("1. Overview & Goals"));
C(p("This document is the durable specification for FarGaze Log — a personal life-analytics platform built on ~7 years of daily logs. It describes what the system is: source data, schema, transformation rules, supporting collections, search, the dashboards, and the operational procedures. It deliberately excludes work status and open questions, which live in the WBS."));

C(h2("1.1 Source Data Summary"));
C(
  bullet("~43,000 rows, 86 columns of daily life activity data (86 from v4.3 after columns BU/BV insertion; 84 from v3.1; was 83 in v3.0 after column AO insertion — no new source column was added for ingredients, which are embedded in the existing food item column via parenthesis notation)"),
  bullet("~7 years of continuous logging by Hyoje"),
  bullet("Maintained in two Google Sheets files across five data sheets"),
  bullet("Supporting master data in five additional sheets (Ingredient sheet added v3.1)"),
);

C(h2("1.2 Data Summary"));
C(table(["Item","Value"],[
  ["Total log documents","~43,123 (41,326 from ~2025, 1,797 from 2026)"],
  ["Documents with foods","6,154"],
  ["Food items total","15,375 — all with ingredients populated, 0 Not Defined (v3.1)"],
  ["Documents with drinks","~5,006"],
  ["Drink items total","~5,462 — all with ingredients populated, 0 Not Defined (v3.2)"],
  ["Documents with exercise","1,214 — one exercise item per document"],
  ["Exercise days","613 distinct days; 282 of them hold two or more records"],
  ["Exercise vocabulary","12 distinct items across 5 units (개, 층, km, 분, 초) — the units are not comparable to each other"],
  ["Date range","2018 to present"],
  ["Cost categories","22 clean categories (see Section 8.2)"],
  ["Ingredient taxonomy","73 level2 values across 16 level1 groups (ingredient_master) — food + drinks"],
  ["Primary currency","KRW — cost.amountKRW always populated; foreign amounts also stored"],
  ["User","userId = hyoje"],
  ["Atlas Search index","log_search — autocomplete + text dual-mapping on all text fields"],
],[3000,6360]));
C(spacer());

// ===== 2. ARCHITECTURE & STACK =====
C(h1("2. Architecture & Stack"));
C(p("How the system is built and deployed. The data model itself is covered in Part II."));

C(h2("2.1 Target Database"));
C(
  bullet("Database: MongoDB Atlas (M0 free tier, AWS Europe Ireland)"),
  bullet("Cluster: fargaze-log"),
  bullet("Architecture: user-isolated collections — each user manages their own schema"),
);


C(h2("2.2 Repository & Deployment"));
C(table(["Item","Value"],[
  ["GitHub repo","nullpitch-dev/fargaze-log"],
  ["Production URL","https://log.fargaze.co"],
  ["Local dev","~/projects/fargaze-log on WSL2 (Ubuntu)"],
  ["Deployment","Vercel — auto-deploys from main branch"],
  ["Node version","24.x (Vercel runtime)"],
],[2600,6760]));
C(spacer());

C(h2("2.3 Tech Stack"));
C(table(["Layer","Technology","Notes"],[
  ["Framework","Next.js 15 (App Router)","src/app directory structure"],
  ["Language","TypeScript","Strict mode"],
  ["Styling","Tailwind CSS v4","Dark mode via prefers-color-scheme; light: stone palette, dark: zinc palette"],
  ["Database","MongoDB Atlas M0","AWS Europe Ireland; mongoose ODM"],
  ["Search","MongoDB Atlas Search","Index: log_search; autocomplete + text dual-mapping"],
  ["Auth","Auth.js (NextAuth) v5","Google OAuth; EMAIL_TO_USER_ID in src/auth.ts"],
  ["Drag & Drop","@dnd-kit/core + @dnd-kit/sortable","Used in spending pivot table"],
  ["Charts","Custom CSS + SVG components","CSS-first; SVG only for curved line paths in trend charts"],
  ["Maps","Google Maps JavaScript API (v4.13)","Journeys Places map only; loaded by a script tag when the tab opens, with the key fetched from GET /api/maps-key (v4.14); no Map ID, plain style arrays; dots and labels drawn by one custom OverlayView"],
  ["Hosting","Vercel","Environment variables set in Vercel dashboard"],
  ["Backups","GitHub Actions + rclone → Google Drive (v4.15)","Nightly mongodump of fargaze-log at 02:23 UTC (v4.23), 30 days kept; restore-to-test workflow (§12.8)"],
],[2000,2800,4560]));
C(spacer());

C(h2("2.4 Environment Variables"));
C(table(["Variable","Where","Purpose"],[
  ["MONGODB_URI","Vercel + .env.local","MongoDB Atlas connection string"],
  ["MONGODB_URI (local dev)",".env.development.local","(v4.23) fargaze-log-test, through the test-restore user (readWrite on fargaze-log-test only). next dev reads this file before .env.local, so localhost shows test data; the scripts read only .env.local and stay on production. Optional: a Preview-scoped MONGODB_URI on Vercel for previews"],
  ["GOOGLE_CLIENT_ID","Vercel + .env.local","Google OAuth client ID"],
  ["GOOGLE_CLIENT_SECRET","Vercel + .env.local","Google OAuth client secret"],
  ["NEXTAUTH_SECRET","Vercel + .env.local","Auth.js session encryption key"],
  ["NEXTAUTH_URL","Vercel + .env.local","https://log.fargaze.co"],
  ["GOOGLE_OWNER_EMAIL","Vercel + .env.local","hyoje.choi@gmail.com — maps to userId hyoje"],
  ["GOOGLE_SERVICE_ACCOUNT_FILE","Vercel + .env.local","Service account JSON filename (in /myfiles) for Google Sheets API"],
  ["SPREADSHEET_ID_ACTIVE","Vercel + .env.local","Google Sheets file ID for Active spreadsheet (incl. AlcoholConv, Ingredient sheets)"],
  ["SPREADSHEET_ID_ARCHIVE","Vercel + .env.local","Google Sheets file ID for Full Archive (~2025 + 2026)"],
  ["ANTHROPIC_API_KEY","Vercel + .env.local","Anthropic API key (for future LLM features)"],
  ["GOOGLE_MAPS_BROWSER_KEY","Vercel + .env.local (server-only)","(v4.14) Browser key for the Journeys map, served by GET /api/maps-key to signed-in users only. It replaced NEXT_PUBLIC_GOOGLE_MAPS_API_KEY, which Next.js copied into the /_next/static files that the middleware leaves public, so anyone could read it without signing in. A Maps JavaScript key always reaches the browser that uses it, so Google’s restrictions remain the real protection: the websites http://localhost:3000/* and https://log.fargaze.co/* and the Maps JavaScript API only; Vercel preview URLs therefore show no map. Billing account (KRW) linked to the project; usage sits inside the free monthly allowance. The key shown in an earlier screenshot was rotated and the old one deleted (18 Oct)"],
  ["NOMINATIM_EMAIL",".env.local only","(v4.13) Contact address OpenStreetMap asks every Nominatim caller to send; read by scripts/geocode-places.ts"],
  ["BACKUP_MONGODB_URI","GitHub Actions secret","(v4.15) Connection string of Atlas user backup-reader (built-in role Only read any database), used by backup.yml and to count production records in restore-test.yml. No database in the path: the workflow names it"],
  ["RESTORE_MONGODB_URI","GitHub Actions secret","(v4.15) Connection string of Atlas user test-restore (specific privilege readWrite on fargaze-log-test only), so a restore can never write to production"],
  ["RCLONE_CONFIG","GitHub Actions secret","(v4.15) The whole rclone.conf from WSL: remote gdrive, type drive, scope drive.file, with the Desktop OAuth client’s id and secret and Hyoje’s token. Holds Drive access to the files rclone created only"],
],[3000,2400,3960]));
C(spacer());

C(h1("3. Authentication & Access Control"));
C(h2("3.1 Overview"));
C(p("FarGaze Log uses Google OAuth via NextAuth (Auth.js v5) for authentication. Access is restricted to explicitly whitelisted Google accounts mapped to internal userIds."));
C(h2("3.2 Google Account to userId Mapping"));
C(p("The mapping from Google email to internal userId is maintained in src/auth.ts as a static lookup table (EMAIL_TO_USER_ID). The actual email values are stored in environment variables, not hardcoded in source. On first sign-in, the jwt callback receives the Google user object, looks up the email in EMAIL_TO_USER_ID, and stores the resulting userId in the JWT token cookie. On all subsequent requests, userId is read directly from the token."));
C(table(
  ["Environment Variable", "Value", "Maps to userId"],
  [["GOOGLE_OWNER_EMAIL", "hyoje.choi@gmail.com", "hyoje"]],
  [3120, 3120, 3120]
));
C(spacer());
C(h2("3.3 Three-Layer Security Model"));
C(table(
  ["Layer", "Location", "What it does"],
  [
    ["Middleware","Edge runtime — runs before every request","Checks userId in session; redirects unauthenticated or unmapped users to sign-out → sign-in"],
    ["API route","Server — /api/*","Returns 403 if userId is null or missing from session. CRITICAL: read as (session as any)?.user?.userId"],
    ["Data query","MongoDB","All queries filter by userId — data is always user-isolated"],
  ],
  [1800, 3000, 4560]
));
C(spacer());
C(p("(v4.15) One public path: /privacy is excluded in the middleware matcher ('/((?!_next/static|_next/image|favicon.ico|privacy).*)'), because the Google consent screen links to it and Google must open it without signing in. The page states that the app is single-user and that the backup tool sees only the files it creates."));
C(note("Note: Even if someone bypasses the middleware (e.g. direct API call), they still hit the API 403 and receive no data. Even if they bypass that, MongoDB only returns documents matching their userId."));
C(h2("3.4 Access for Other Users (Current)"));
C(
  bullet("Add their Google email and a new userId to EMAIL_TO_USER_ID in src/auth.ts"),
  bullet("Add GOOGLE_USER2_EMAIL (or similar) to environment variables on Vercel and in .env.local"),
  bullet("Ensure their data in MongoDB uses their userId as the owner field"),
);
C(h2("3.5 Multi-User Roadmap (Phase 5)"));
C(
  bullet("A users collection in MongoDB will store Google email → userId mappings"),
  bullet("The EMAIL_TO_USER_ID lookup in auth.ts will be replaced by a database query"),
  bullet("User onboarding and access management will be handled through a UI"),
  bullet("No code changes will be required to grant or revoke access"),
);


C(new Paragraph({ children: [new TextRun({ text: "Part II · Data", bold: true, size: 28 })], spacing: { before: 280, after: 140 } }));

C(h1("4. Source Data & Entry Types"));
C(h2("4.1 File 1: Active_2026Aug22"));
C(p("Contains current working data and all master/reference sheets."));
C(table(
  ["Sheet", "Purpose", "Entry Types"],
  [
    ["Active","Current data entry — entries within last 7 days","Normal, Ongoing, All-day"],
    ["Future","Future plans and appointments, not started yet. Not migrated; the entry feature must cover them (v4.16)","Future (known end), Future (unknown end), All-day"],
    ["History","Open activities: started but not finished, e.g. books read in parallel over weeks. Not migrated; how the entry feature handles them is still to be designed (v4.16)","Ongoing (started >7 days ago, no end time)"],
    ["Cost","Master table for cost categories","Reference data"],
    ["Activity","Master table for activities (A activity, B category) and reference lists (C–O; L is not loaded). (v4.16) Columns P / Q / R are empty: the bowel values live only in the Bowel sheet","Reference data"],
    ["TimeDiff","Timezone master and exchange rates","Reference data"],
    ["AlcoholConv","Alcohol unit conversion table (added v2.7)","Reference data — 54 rows (item × unit → drinks); 와인/ml added v3.1"],
    ["Ingredient","Food ingredient taxonomy (added v3.1) — level1 / level2 columns, header row 1","Reference data — 73 level2 values across 16 level1 groups (음료 and 당류 added v3.2)"],
    ["Bowel","(added v4.9) Bowel value scores — three independent column pairs, value | score: A|B amount, C|D quality, E|F characteristics; header row 1. The only home of the bowel values (v4.16)","Reference data — 4 amounts, 9 qualities, 11 characteristics; loaded into bowel_score (§6.8)"],
    ["FavoritePlace","(v4.12) Which real place 집 / 회사 / 사이트 / 내차 meant in each period (§12.6)","Reference data — loaded into favorite_place"],
    ["PlaceCoord","(v4.13) One point per From / To name (§12.7)","Reference data — loaded into place_coord"],
    ["Calendar","Helper sheet for the Google Calendar sync (§13.2): one ARRAYFORMULA + QUERY reading Active, Future and TimeDiff","Derived — never migrated"],
    ["Happiness","(v4.16) 심리 측정 records (스트레스 인지, 행복감 인지, 피로도), logged here without adding columns to the entry layout; 260 formulas reading Activity and TimeDiff. Not migrated (§15)","Not yet in the database"],
  ],
  [1700, 3400, 4260]
));
C(spacer());
C(h2("4.2 File 2: Full Archive_2026Mar06"));
C(table(
  ["Sheet", "Purpose", "Entry Types"],
  [
    ["2026","Current year archive — entries moved from Active when older than 7 days","Completed entries"],
    ["~2025","Full historical archive — all prior years","Completed entries"],
  ],
  [1700, 4400, 3260]
));
C(spacer());
C(h2("4.3 Data Flow"));
C(
  bullet("Daily activities are entered in the Active sheet"),
  bullet("Future appointments are entered in the Future sheet"),
  bullet("When a future entry becomes today, it is moved to Active"),
  bullet("Completed Active entries are copied into the 2026 sheet and pasted as plain values: the 2026 tab holds no formulas and no dropdowns (checked v4.16)"),
  bullet("Ongoing items older than 7 days that are not yet closed stay in History"),
  bullet("At year end, 2026 data moves to ~2025 and the sheet is renamed ~2026"),
);
C(note("Important: Movements between sheets are purely organisational and do not require any MongoDB sync action — the MongoDB record stays unchanged regardless of which sheet the row is in."));
C(note("Note: Active, History, and Future sheets are managed directly in Google Sheets and are NOT migrated to MongoDB. These will be brought into scope in Phase 5 when the data entry feature is built."));
C(note("(v4.16) Header rows: the Active, Future and History sheets have TWO header rows (group, label) and records start on row 3; the year tabs have THREE (group, label, English key) and records start on row 4. The labels are worded differently between the two, but the columns line up. In the Active sheet the rows above the Preset row are the current records; the Preset row and the presets below it are templates."));


C(h2("4.4 Entry Types by Sheet"));
C(table(
  ["Sheet","Start time","End time","Duration","Meaning"],
  [
    ["Future","exists","exists","normal","Scheduled appointment with known duration"],
    ["Future","exists","empty","#NUM","Appointment with unknown end time"],
    ["Future","empty","empty","0","All-day future event"],
    ["Active","exists","exists","normal","Completed or future activity within 7 days"],
    ["Active","exists","empty","#NUM","Ongoing activity started today or within 7 days"],
    ["Active","empty","empty","0","All-day event"],
    ["History","exists","empty","#NUM","Long-running ongoing activity started >7 days ago"],
    ["2026 / ~2025","exists","exists","normal","All closed/completed archived entries"],
  ],
  [1560, 1400, 1400, 1400, 3600]
));
C(spacer());
C(h2("4.5 Multi-day & Midnight-spanning Entries"));
C(p("Entries that span midnight or multiple days are fully supported. Since start date and end date are stored as separate fields, the datetime computation naturally handles all cases. No special logic is required — compute start.datetime and end.datetime independently from their respective date/time fields."));
C(h2("4.6 Dynamic State Computation"));
C(p("Entry state is computed dynamically at query time based on the current datetime — not stored as a static flag. This prevents stale state values."));
C(table(
  ["Condition","State"],
  [
    ["start.datetime > now","Future"],
    ["start.datetime = null AND allDay = true","Future (all-day)"],
    ["start.datetime <= now AND end.datetime > now","Ongoing"],
    ["start.datetime <= now AND end.datetime = null","Ongoing (no end time yet)"],
    ["end.datetime <= now","Completed"],
  ],
  [5360, 4000]
));
C(spacer());
C(h2("4.7 The allDay Flag"));
C(p("One static flag is stored: allDay (Boolean). Set to true when both start and end hour fields are empty, indicating a full-day event with no specific time."));
C(h2("4.8 Rows to Skip During Migration"));
C(p("Skip a row if ANY of the following conditions are true:"));
C(
  bullet("activity category is null, empty, #N/A, or starts with #"),
  bullet("activity field equals \"Preset\" — and all rows below are also skipped"),
  bullet("Row is a header row (activity category = \"activity category\", \"activity\", or \"categoryLevel1\")"),
);
C(p("Do NOT skip rows where:"));
C(
  bullet("Duration is #NUM — these are valid ongoing or open-ended entries"),
  bullet("End time is empty — these are valid future or ongoing entries"),
);
C(note("(v4.16) Two consequences found by the survey. A row with an empty category is Hyoje’s end-of-sheet marker (~2025 row 41344) and is meant to be skipped. An activity missing from the Activity sheet makes the category formula show #N/A, and the row is then skipped silently — not counted as an error. In the sheet that #N/A is the check that an activity exists; it is deliberate that column B has no dropdown."));



C(h1("5. MongoDB Log Collection Schema"));
C(h2("5.1 Design Principles"));
C(
  bullet("All fields are optional — entries will only populate a subset of fields"),
  bullet("Multi-value fields (purchase, food.drinks, food.foods, food.alcohols, exercise, people) use arrays of objects"),
  bullet("datetime fields are computed from year/month/day/hour components in the source sheet"),
  bullet("userId is present on every document for multi-user isolation"),
  bullet("Entry state (future/ongoing/completed) is computed dynamically, not stored"),
  bullet("No unique index on the log collection — re-migration uses delete-all + re-insert strategy"),
  bullet("duration.totalSeconds is computed from start and end wall-clock values using timezoneOffset; d/h/m/s sub-fields are not stored. The offsets are applied in \u00a75.3 and NOWHERE else."),
  bullet("food.foods[] and food.drinks[] each carry an optional ingredients: string[] field populated from level2 taxonomy values (foods added v3.1, drinks added v3.2). food.alcohols[] does NOT have this field."),
  bullet("Collection name: log (singular)"),
);
C(h2("5.2 Complete Field Reference"));
C(note("Derived from src/models/Log.ts (v3.1). Field descriptions from v1.8 Section 5.2, updated for v3.0 and v3.1 changes."));

C(bold("Meta"));
C(table(["Field Path","Type","Source Column","Notes"],[
  ["_id","ObjectId","—","Auto-generated by MongoDB"],
  ["userId","String","—","Owner of this entry. Required."],
  ["createdAt","Date","—","Record creation timestamp (auto, timestamps:true)"],
  ["updatedAt","Date","—","Record update timestamp (auto, timestamps:true)"],
  ["allDay","Boolean","start hour + end hour","true when both start and end hour are empty"],
],[2400,1400,2400,3160]));
C(spacer());

C(bold("sync"));
C(table(["Field Path","Type","Source Column","Notes"],[
  ["sync.status","String","Sync_Status","\"Synced\", blank"],
  ["sync.eventId","String","Event_ID","Google Calendar event ID"],
  ["sync.export","String","Export","\"Y\", \"U\", blank"],
],[2400,1400,2400,3160]));
C(spacer());

C(bold("activity"));
C(table(["Field Path","Type","Source Column","Notes"],[
  ["activity.category","String","activity category","\"식음\", \"이동\", \"수면\", etc."],
  ["activity.name","String","activity","\"식사\", \"이동\", \"수면\", etc."],
  ["activity.title","String","title","Free text — event title or description"],
  ["activity.additionalInfo","String","additional_info","Free text — supplementary details"],
  ["activity.crossActivity","String","cross activity","\"평시\" etc. — cross-cutting activity tag"],
  ["activity.relationship","String","관계","\"혼자\", \"함께\", \"타인\""],
],[2400,1400,2400,3160]));
C(spacer());

C(bold("start"));
C(table(["Field Path","Type","Source Column","Notes"],[
  ["start.timezone","String","start TimeZone","\"BST\", \"GMT\", \"KST\""],
  ["start.datetime","Date","start year/month/day/hour","The NAIVE LOCAL wall clock, encoded as if it were UTC \u2014 deliberately NOT a true instant. 23:00 KST is stored as 23:00Z. Every consumer reads a local calendar date or clock time back out of it, so a range query on this field IS a local-date range. Built with Date.UTC (v4.8); see \u00a75.3."],
  ["start.year","Number","start 년",""],
  ["start.month","Number","start 월",""],
  ["start.day","Number","start 일",""],
  ["start.weekday","String","(calculated)","일–토. (v4.24) Calculated from the start date by weekdayOf (transform.ts); the sheet’s column L is no longer read — 4,351 stored weekdays did not match their dates"],
  ["start.hour","String","start 시","\"9:00\", \"14:30\""],
  ["start.timezoneOffset","Number","start 시차","UTC offset in hours, FRACTIONAL where the zone is (9 KST, 1 BST, 5.5 IST, 5.75 Nepal). Read with parseNumber \u2014 parseInteger truncated IST to 5 until v4.8."],
],[2400,1400,2400,3160]));
C(spacer());

C(bold("end"));
C(table(["Field Path","Type","Source Column","Notes"],[
  ["end.timezone","String","end TimeZone",""],
  ["end.datetime","Date","end year/month/day/hour","The NAIVE LOCAL wall clock, encoded as if it were UTC \u2014 see start.datetime. A timezone-crossing record can therefore carry an end clock EARLIER than its start clock (the 2024-08-14 Seoul\u2192LA flight ends 13:30 on the date it began 23:30); that is correct, and only duration.totalSeconds knows the true elapsed time."],
  ["end.year","Number","end 년",""],
  ["end.month","Number","end 월",""],
  ["end.day","Number","end 일",""],
  ["end.weekday","String","(calculated)","(v4.24) Calculated from the end date; column S is no longer read"],
  ["end.hour","String","end 시",""],
  ["end.timezoneOffset","Number","end 시차","UTC offset in hours, fractional where the zone is. Differs from start.timezoneOffset only on a record that crossed zones while it ran."],
],[2400,1400,2400,3160]));
C(spacer());

C(bold("duration"));
C(table(["Field Path","Type","Source Column","Notes"],[
  ["duration.totalSeconds","Number","start + end + offsets","Computed from UTC-normalised timestamps. null for single all-day events or missing end. See Section 5.3 for formula."],
],[2400,1400,2000,3560]));
C(spacer());

C(bold("location"));
C(table(["Field Path","Type","Source Column","Notes"],[
  ["location.activity","String","Activity 장소","Physical location of activity"],
  ["location.online","String","Online 장소","Online platform or URL"],
  ["location.other","String","타인 장소","Other person's location"],
],[2400,1400,2400,3160]));
C(spacer());

C(bold("cost"));
C(table(["Field Path","Type","Source Column","Notes"],[
  ["cost.amountKRW","Number","비용(원)","Korean won amount"],
  ["cost.amountForeign","Number","비용(외화)","Foreign currency amount"],
  ["cost.currency","String","통화","\"GBP\", \"USD\", etc."],
  ["cost.categoryDetail","String","비용구분상세","Detailed cost sub-category"],
  ["cost.category","String","비용 Category","Top-level cost category"],
],[2400,1400,2400,3160]));
C(spacer());

C(bold("purchase[]"));
C(table(["Field Path","Type","Source Column","Notes"],[
  ["purchase[].item","String","구매항목","Purchase item name"],
  ["purchase[].amount","String","량","Quantity purchased"],
  ["purchase[].unit","String","단위","Unit of quantity"],
],[2400,1400,2400,3160]));
C(spacer());

C(bold("food"));
C(table(["Field Path","Type","Source Column","Notes"],[
  ["food.type","String","유형 (col AL)","5 canonical values: 아침, 점심, 저녁, 음료/간식, 음주"],
  ["food.carbs","String","탄수 (col AM)","\"H\", \"M\", \"L\" — carbohydrate level"],
  ["food.fat","String","지방 (col AN)","\"H\", \"M\", \"L\" — fat level"],
  ["food.spiciness","String","매운맛 (col AO — v3.0)","\"H\", \"M\", \"L\" — spiciness level. Optional — blank when not applicable."],
  ["food.drinks[].item","String","음료 항목 (col AP)","Drink item name. Parenthesis ingredient notation stripped at migration (see 6.7)."],
  ["food.drinks[].amount","String","섭취량 (col AQ)",""],
  ["food.drinks[].unit","String","음료단위 (col AR)",""],
  ["food.drinks[].note","String","추가정보 (col AS)","Category tag: \"커피\", \"차\", blank"],
  ["food.foods[].item","String","음식 항목 (col AT)","Food item name. Parenthesis ingredient notation stripped at migration (see 6.6)."],
  ["food.foods[].amount","String","섭취량 (col AU)",""],
  ["food.foods[].unit","String","음식단위 (col AV)","Predominantly 인분"],
  ["food.foods[].note","String","추가정보 (col AW)","Free text note"],
  ["food.foods[].ingredients","String[]","음식 항목 (col AT, in parens) — NEW v3.1","Array of level2 taxonomy values, e.g. [\"쌀\",\"계란\"]. [\"Not Defined\"] when no parenthesis notation present. default: undefined (absent until populated)."],
  ["food.drinks[].ingredients","String[]","음료 항목 (col AP, in parens) — NEW v3.2","Array of level2 taxonomy values, e.g. [\"커피\",\"우유\"]. [\"Not Defined\"] when no parenthesis notation present. default: undefined. The drink note tag (커피/차) is preserved separately."],
  ["food.alcohols[].item","String","술 항목 (col AX)","Canonical alcohol item name — 24 items defined"],
  ["food.alcohols[].amount","String","섭취량 (col AY)",""],
  ["food.alcohols[].unit","String","술단위 (col AZ)",""],
  ["food.alcohols[].note","String","추가정보 (col BA)","Brand name or free text note"],
  ["food.wholeMeal","Boolean","—","(v4.54, §15.18) true when the foods were entered as one whole-meal amount (the form's tick), only with two or more foods; absent otherwise. App only; not exported"],
],[2400,1200,2200,3560]));
C(spacer());

C(bold("people[]"));
C(table(["Field Path","Type","Source Column","Notes"],[
  ["people[].method","String","수단","\"대면\", \"영상\""],
  ["people[].category","String","성격","\"가족\", \"생활\", etc."],
  ["people[].target","String","대상","Individual person name — one document per person"],
],[2400,1400,2000,3560]));
C(spacer());

C(bold("transport"));
C(table(["Field Path","Type","Source Column","Notes"],[
  ["transport.from","String","출발지","Departure location"],
  ["transport.to","String","도착지","Destination"],
  ["transport.purpose","String","목적","Trip purpose"],
  ["transport.method","String","수단","Transport method"],
  ["transport.returnType","String","귀가 유형","Return trip type"],
],[2400,1400,2000,3560]));
C(spacer());

C(bold("bowel"));
C(p("Carried by activity.category = 생리, activity.name = 대변 records only; one record is one movement. All three values are validated against bowel_score (§6.8) during migration."));
C(table(["Field Path","Type","Source Column","Notes"],[
  ["bowel.amount","String","량 (BJ)","One value: 보통 / 많음 / 적음 / 아주 적음. 보통 and 많음 both score 0 — a larger amount is not a direction, only a small one is."],
  ["bowel.quality","String[]","질 (BK)","(v4.9, was String) ‘+’-joined cell split into a list, e.g. 무름+설사 → [‘무름’,‘설사’]. About 3% of movements carry two or three values, most often 좋음+묽음."],
  ["bowel.characteristics","String[]","특징 (BL)","(v4.9, was String) ‘+’-split list holding two kinds of value: HOW IT WENT — 편하게 / 급하게 / 힘들게, never two at once, occasionally none — and OTHER SIGNS — 복통 수반, 복통 심함, 잔변감, 냄새 심함, 가스 많음, 뜨거움, 바지에, 길에서, any number. Only recorded from 2019-09-19: before that an empty value means UNKNOWN, not 편하게."],
],[2400,1400,2000,3560]));
C(note("Empty lists are not stored: the schema declares both arrays with default: undefined, so a record without bowel data carries no empty arrays."));
C(spacer());

C(bold("body"));
C(table(["Field Path","Type","Source Column","Notes"],[
  ["body.weight","Number","체중","kg"],
  ["body.muscleMass","Number","골격근량","kg"],
  ["body.bodyFat","Number","체지방량","kg"],
  ["body.bodyFatPercent","Number","체지방률","Stored as a PERCENT (21.265 = 21.3%), not a decimal. Verified against live data v4.1 — earlier versions of this document stated 0.207 = 20.7%, which was wrong."],
],[2400,1400,2000,3560]));
C(spacer());

C(bold("sleep"));
C(table(["Field Path","Type","Source Column","Notes"],[
  ["sleep.quality","String","수면 질",""],
],[2400,1400,2000,3560]));
C(spacer());

C(bold("exercise[]"));
C(table(["Field Path","Type","Source Column","Notes"],[
  ["exercise[].item","String","운동 항목","Exercise name. Plus-split applied at migration time."],
  ["exercise[].amount","Number","양/강도","Amount or intensity"],
  ["exercise[].unit","String","운동단위","Unit. From v4.4 every item carries exactly one unit: 계단 오르기 was logged in both 층 and 분 and the 층 records were converted to 분. See §9.3.6 for the travel-time caveat on back-filled 분 amounts."],
  ["exercise[].loadKg","Number","부하","(v4.3) Weight lifted, in kg. Blank for bodyweight exercises. Repeated across plus-split items, not divided like amount."],
  ["exercise[].setStyle","String","방식","(v4.3; meaning CORRECTED v4.4) Blank means one unbroken set. 총 marks a DAY TOTAL whose set breakdown is unknown — back-filled onto older records where the day's figure survives but the per-set split does not. It is NOT a rest-pause set. Verified distinct values across the whole collection: null (1,159) and 총 (51). Repeated across plus-split items."],
],[2400,1400,2000,3560]));
C(spacer());

C(bold("Other fields"));
C(table(["Field Path","Type","Source Column","Notes"],[
  ["reading.title","String","독서 항목","Book or study title"],
  ["movie.title","String","영화 항목","Film or theatre title"],
  ["golf.score","Number","골프 스코어",""],
  ["golf.approach","Number","어프로치",""],
  ["golf.putts","Number","퍼팅수",""],
  ["income.gross","Number","수입 세전","Gross income"],
  ["income.net","Number","수입 세후","Net income"],
  ["travel.city","String","출장여행 도시","City of travel"],
  ["travel.theme","String","주제","Travel theme or purpose"],
  ["notes","String","비고","Free text notes"],
  ["overlap","String","—","(v4.48, §15.17) How this record met what was running at its start: 'interrupt' | 'share' | 'background'; null = not chosen (Time Use reads it by the 29 Nov rule). App only; exported as CL / CM"],
],[2400,1400,2000,3560]));
C(spacer());



// ===== 5.3 DERIVED FIELDS =====
C(h2("5.3 Derived Fields"));
C(p("A few fields are never entered directly — they are derived from other stored fields and stay valid regardless of how an entry was created (sheet migration today, native data entry in Phase 5). Entry state (Section 4.6) and the allDay flag (Section 4.7) are derived in the same spirit."));
C(bold("duration.totalSeconds"));
C(p("Computed from the start and end timestamps; the source sheet's d/h/m/s columns are never stored."));
C(table(["Case","Condition","totalSeconds"],[
  ["Normal event","start and end both exist","(endUTC − startUTC) in seconds"],
  ["Same start and end","startUTC = endUTC","0"],
  ["All-day, single day","allDay = true, no end date","null"],
  ["All-day, multi-day","allDay = true, end date exists","(endDate − startDate) × 86400"],
  ["Data error (no end in archive)","end is null, start exists","null — treated gracefully"],
],[2600,3400,3360]));
C(spacer());
C(p("UTC conversion formula:"));
C(
  bullet("startUTC = start.datetime − (start.timezoneOffset × 3600 seconds)"),
  bullet("endUTC = end.datetime − (end.timezoneOffset × 3600 seconds)"),
  bullet("totalSeconds = endUTC − startUTC"),
);
C(note("timezoneOffset is stored per entry (read from the 시차 source column during migration); no separate timezone-master lookup is required."));
C(spacer());
C(bold("THE WALL-CLOCK INVARIANT (v4.8) — do not violate"));
C(p("start.datetime and end.datetime hold the NAIVE LOCAL WALL CLOCK, encoded as if it were UTC. They are deliberately NOT true instants. A bedtime of 23:00 KST is stored as 23:00Z and reads back as 23:00 wherever and whenever it is read. Hyoje\u2019s rule: the clock on the wall at the time is the truth, and start.timezone records WHERE that wall was."));
C(p("It follows that the offsets must be applied in computeTotalSeconds and NOWHERE ELSE. Applying them in parseDateTime as well double-counts them; applying them in neither leaves duration wrong across a zone change."));
C(p("(v4.11) The invariant is about what is STORED. One reader converts at READ time: the Calendar (§14.2) turns each timed record into a true moment with the same formula — naive wall clock minus that end’s own offset — in toInstant() in src/lib/calendar/calendar.ts, then shows it in a display zone. It writes nothing back. Every other consumer (Insights widgets, Search, Cost) keeps working on the logged local dates and wall clocks, so a Calendar count and a widget count for the same month can differ by the records that cross midnight in the display zone. Example: Bowel July 2021 is 39 by logged date and in the Calendar shown in Seoul time, 36 in London time."));
C(bold("Why this is written down"));
C(p("Until v4.8 parseDateTime ended with new Date(y, m, d, h, min, 0). That constructor interprets the wall clock in the MIGRATION MACHINE\u2019s timezone \u2014 Europe/London \u2014 so every datetime in the database was displaced by the UK\u2019s current offset: zero in winter, minus one hour in BST. Writing London\u2019s offset as L and the record\u2019s as O, computeTotalSeconds produced (end clock \u2212 start clock) \u2212 (L_end \u2212 L_start) \u2212 (O_end \u2212 O_start). The middle term does not belong. On an ordinary record L is identical at both ends, the term is zero, and the answer came out right BY CANCELLATION \u2014 which is why the defect survived years of correct-looking output."));
C(p("It stopped cancelling in two places. Any record spanning a UK clock change had one end read as GMT and the other as BST, leaking 60 minutes \u2014 including Korean records, because London switched even though Seoul did not. And the single genuine UK clock-change record was handled correctly by the constructor and then corrected a second time by the offset subtraction. Separately, near-midnight summer records were displaced onto the wrong calendar day, which silently moved Drinking and Diet day assignment for any record within an hour of midnight between late March and late October."));
C(p("The fix is one call: Date.UTC(y, m, d, h, min, 0). Eleven sleep records changed duration, plus any other activity spanning 02:00 on a switch night. Verified against fourteen cases before release; see \u00a710.3.5."));
C(spacer());
C(bold("Fractional timezone offsets"));
C(p("Offsets are NOT integers. IST is 5.5, Nepal 5.75, Iran 3.5, Newfoundland \u22123.5, parts of Australia 9.5, the Chatham Islands 12.75. rowToDocument.ts reads both offsets with parseNumber; using parseInteger truncated IST to 5 and put a 30-minute error into every Indian record until v4.8. The Mongoose schema type was already Number \u2014 the truncation was upstream of the database, and Mongo stores a fractional offset as a double automatically."));

C(h1("6. Supporting Collections"));
C(h2("6.1 cost_master"));
C(table(["Field","Type","Notes"],[
  ["userId","String","Owner"],
  ["category","String","Top-level cost category"],
  ["categoryDetail","String","Detailed sub-category (records: cost.categoryDetail)"],
],[2400,2000,4960]));
C(note("Note: Unique index on userId + categoryDetail — a detail belongs to one category. Edited on /admin/cost since 24 Oct 2026 (§15.5)."));
C(h2("6.2 activity_master"));
C(table(["Field","Type","Notes"],[
  ["userId","String","Owner"],
  ["name","String","Activity name"],
  ["category","String","Activity category"],
],[2400,2000,4960]));
C(note("Note: (v4.17) Unique index on userId + name — an activity name is unique across ALL categories (24 Oct 2026), so moving an activity to another category changes its category rather than adding a row. The only duplicate, 시험, was split into 시험(회사) and 시험(개인). Edited on /admin/activity (§15.5)."));
C(h2("6.3 reference_lists"));
C(p("(v4.17) One document per VALUE since 24 Oct 2026 (until then one document per list holding an array). Converted by scripts/prepare-master-admin.ts; the old documents were saved to myfiles/admin/reference_lists-before-2026-10-24.json. Edited on the admin pages; no longer loaded from the sheet."));
C(table(["Field","Type","Notes"],[
  ["userId","String","Owner"],
  ["listName","String","Reference list identifier, e.g. transport.method"],
  ["value","String","One allowed value"],
  ["order","Number","Position in the list, as the sheet showed it; a new value goes last"],
],[2400,2000,4960]));
C(note("Note: Unique index on userId + listName + value. Nine lists, each from one Activity-tab column: activity.crossActivity (C), activity.relationship (D), nutrient_level (E: carbs, fat and spiciness), food.type (G), transport.purpose (I), transport.method (J), transport.returnType (K), people.method (M), people.category (N). Retired 24 Oct: food.drinks.note (F) and food.foods.note (H) — no dropdown read them — and food.alcohols.item (O): alcohol items live only in alcohol_conversion, where each has a unit and a conversion."));
C(h2("6.4 timezone_master"));
C(table(["Field","Type","Notes"],[
  ["userId","String","Owner"],
  ["code","String","Timezone abbreviation (e.g. KST, BST, GMT)"],
  ["offsetUTC","Number","UTC offset in hours (e.g. 9 for KST, 1 for BST). Fractional where the zone is \u2014 IST 5.5. parseFloat in migrate.ts, so the fraction survives here."],
  ["ianaTimezone","String","IANA timezone name (e.g. Asia/Seoul)"],
  ["city","String","Representative city"],
],[2400,2000,4960]));
C(spacer());
C(note("This collection does NOT feed migration. Each log record\u2019s timezoneOffset comes from column N of the log sheet directly; the migration never looks anything up. timezone_master was a reference copy of the TimeDiff tab; (v4.17) it is now edited on /admin/timezone and (v4.19) the migration refuses a record whose zone code is not in it. It lagged the sheet after the v4.8 IST correction. The collection name is timezone_master, singular."));
C(spacer());
C(h2("6.5 exchange_rate"));
C(table(["Field","Type","Notes"],[
  ["userId","String","Owner"],
  ["currency","String","Currency code (e.g. GBP, USD)"],
  ["rateToKRW","Number","Exchange rate to Korean won"],
],[2400,2000,4960]));
C(spacer());
C(h2("6.6 alcohol_conversion (added v2.7)"));
C(p("A dedicated collection storing the unit conversion table for alcohol items. One document per item × unit combination (54 documents total as of v3.1, after the 와인/ml row was added)."));
C(table(["Field","Type","Notes"],[
  ["userId","String","Owner"],
  ["item","String","Canonical alcohol item name (e.g. 소주, 맥주, 와인)"],
  ["unit","String","Unit of measurement (e.g. 잔, 병, ml, l, 도쿠리, cc, pint, 캔, 컵, 통)"],
  ["unitTo50ml","Number","How many 50ml soju-sized units this unit represents"],
  ["alcoholRatio","Number","Alcohol content relative to standard soju (1.0 = same as soju)"],
  ["drinks","Number","Final drinks value: unitTo50ml × alcoholRatio. Primary field used in calculations."],
],[2200,1600,5560]));
C(spacer());
C(note("Note: 1 drink = 1 소주잔 equivalent (50ml at ~20% ABV). The drinks field on each alcohol entry = amount × convMap[item][unit].drinks."));
C(p("Seeded from the AlcoholConv sheet by npm run migrate-alcohol until v4.19; since 24 Oct 2026 edited on /admin/alcohol (§15.5). The loader was removed in v4.19."));
C(p("Model: src/models/AlcoholConversion.ts. Unique index on { userId, item, unit }."));
C(h2("6.7 ingredient_master"));
C(p("A dedicated collection storing the two-level ingredient taxonomy for both food and drinks. One document per level2 value (73 documents as of v3.2). It is the single source of truth for the level2 vocabulary used by parseFoodIngredients() validation (for foods and drinks) and by the historical-fill scripts."));
C(table(["Field","Type","Notes"],[
  ["userId","String","Owner"],
  ["level1","String","Top-level group (e.g. 곡류, 채소, 육류, 해산물, 양념, 유제품, 육수, 국물)"],
  ["level2","String","Specific ingredient class (e.g. 쌀, 잎 채소, 돼지고기, 생선, 고기 국물). Unique within userId."],
],[2200,1600,5560]));
C(spacer());
C(p("Model: src/models/IngredientMaster.ts (collection ingredient_master). Unique index on { userId, level2 }."));
C(p("Seeded from the Ingredient sheet by npm run migrate-ingredient until v4.19; since 24 Oct 2026 edited on /admin/ingredient (§15.5). The loader was removed in v4.19."));
C(bold("Taxonomy structure (73 level2 values across 16 level1 groups; v3.2 adds 음료 and 당류)"));
C(table(["level1","level2 values"],[
  ["곡류","기타 곡류, 메밀, 밀, 보리쌀, 쌀, 옥수수, 전분, 찹쌀, 콩류, 청국장 (콩류 and 청국장 moved here in v3.1)"],
  ["과일","기타 과일, 단 과일, 베리류"],
  ["국물","고기 국물, 생선 국물"],
  ["기타","곤충, 기타"],
  ["내장류","내장류"],
  ["양념","간장, 겨자, 고추, 고추장, 과일 소스, 기름, 기타 소스, 된장, 마늘, 소금, 식초, 카레 (설탕 and 꿀 moved to 당류 in v3.2)"],
  ["당류","설탕, 꿀, 초콜릿, 쨈 (NEW level1 in v3.2; 설탕/꿀 moved from 양념, 쨈 moved here, 초콜릿 added)"],
  ["유제품","기타 유제품, 버터, 요거트, 우유, 치즈"],
  ["육류","가공육, 기타 육류, 닭고기, 돼지고기, 소고기, 양고기, 오리고기"],
  ["육수","고기 육수, 해물 육수 (was 생선 육수), 채소 육수 (was 야채 육수)"],
  ["채소","기타 채소, 버섯, 뿌리 채소, 열매 채소, 잎 채소, 줄기 채소"],
  ["해산물","갑각류, 기타 해산물 (was 기타해산물), 생선, 연체류, 조개류, 해조류"],
  ["음료","커피, 디카페인 커피, 보이차, 홍차, 녹차, 허브차, 탄산, 카페인, 기타 음료 (NEW level1 in v3.2 — drink-specific values)"],
  ["견과류","견과류"],
  ["계란","계란"],
],[1800,7560]));
C(spacer());
C(note("Note (v3.2): 음료 holds beverage-specific values. Many drink sub-ingredients reuse existing food values (우유, 콩류, 단 과일, 요거트, 기타 곡류, 설탕). 커피 implies caffeine; 카페인 is for added-caffeine drinks not in coffee/tea form (레드불, 박카스). 탄산 means pure carbonated water only — 콜라 maps to 탄산|설탕, zero-sugar sodas to 탄산|기타 소스. Sports/vitamin drinks (게토레이, 비타500) map to 기타 음료|설탕. 보이차 is kept as its own value (it is the most-consumed tea)."));
C(note("Note: 국물 (고기 국물 / 생선 국물) and 육수 (고기 육수 / 해물 육수 / 채소 육수) are intentionally kept as separate level1 groups. 생선 국물 and 해물 육수 coexist as distinct values. 춘장 is also accepted as a sauce value used in some mappings (e.g. 짜장).")); 
C(bold("Design philosophy"));
C(
  bullet("Practical, not strictly MECE — split where meaningful to Hyoje (e.g. 소고기/돼지고기/닭고기 kept separate), merge where not (오징어/낙지/문어 → 연체류)"),
  bullet("Multi-value foods use the pipe (|) separator inside parentheses, e.g. 케익(밀|설탕|기름)"),
  bullet("Items with no clean home map to 기타; 얼음 → 기타; 팥 → 콩류; 묵 types → 기타 곡류; 한천 → 해조류"),
  bullet("\"국만\"/\"국물\"/\"국물만\" in a dish name means broth only (strip rice/noodle); explicit 밥 in a name must include 쌀; 라면 implies 밀; 당면 is 전분 (not 밀)"),
);

C(h2("6.8 bowel_score (added v4.9)"));
C(p("The allowed bowel values and their scores, in one collection. It does two jobs: the migration validates every bowel value against it, and the Bowel widget reads the scores from it at query time. Changing a score therefore needs no code change and no log re-migration — only npm run migrate-bowel (§12.5)."));
C(table(["Field","Type","Notes"],[
  ["userId","String","Required"],
  ["field","String","amount | quality | characteristics (enum)"],
  ["value","String","The Korean value exactly as written in the source sheets"],
  ["score","Number","Hyoje’s own rough weighting; expected to be refined against real data"],
],[2000,1400,5960]));
C(p("Unique index { userId, field, value }. Collection name bowel_score. Model src/models/BowelScore.ts. Seeded from the Bowel sheet (range Bowel!A2:F) by scripts/migrate-bowel-score.ts until v4.19; since 24 Oct 2026 edited on /admin/bowel (§15.5)."));
C(bold("Scores as of v4.9"));
C(table(["Field","Value → score"],[
  ["amount","보통 0 · 많음 0 · 적음 −1 · 아주 적음 −2"],
  ["quality","좋음 +5 · 보통 +2 · 가늠 −1 · 딱딱함 −1 · 무름 −2 · 푸석함 −2 · 토끼똥 −2 · 묽음 −3 · 설사 −5"],
  ["characteristics","편하게 +5 · 힘들게 −1 · 복통 수반 −2 · 냄새 심함 −2 · 가스 많음 −2 · 급하게 −3 · 잔변감 −3 · 뜨거움 −4 · 복통 심함 −5 · 길에서 −7 · 바지에 −10"],
],[2000,7360]));
C(note("편하게 was raised from +3 to +5 during the v4.9 assessment so that a perfect movement (보통 / 좋음 / 편하게) scores 10. That change also made quality and characteristics count roughly equally in the day-to-day variation of the score; at +3 quality counted about twice as much, because 78% of movements are 편하게 and the characteristics part barely varied. 바지에 and 길에서 were deliberately kept at −10 and −7 although they are situational rather than digestive."));
C(h2("6.9 calendar_settings (added v4.11)"));
C(p("One document per user holding the Calendar’s filter panel, saved on every change so the phone and the desktop always agree. Read and written only through /api/calendar/settings; the page saves nothing until the stored settings have loaded, so an early click cannot overwrite them with defaults."));
C(table(["Field","Type","Notes"],[
  ["userId","String","Required; unique index { userId }"],
  ["hiddenCategories","[String]","Categories whose tick is off. Stored as the HIDDEN list so a new category shows by default"],
  ["hiddenCrossActivities","[String]","Cross-activity values switched off. Records without a cross-activity always show"],
  ["hiddenNames","[String]","Activity names never shown (exact match). No schema default on purpose: while the field is absent the API supplies the starting list 정식 운동, 약식 운동"],
  ["colors","Mixed","category → palette KEY (not a hex), so colours can be retuned without touching saved data; a category not listed uses its default family colour"],
  ["showReading","Boolean","The Reading & study row; default true"],
],[2200,1300,5860]));
C(p("Collection calendar_settings, model src/models/CalendarSettings.ts (minimize: false). The display time zone and the view are deliberately NOT stored: the zone follows the device (§14.2) and the page always opens on Month. The filter column’s open/closed state is per device, in localStorage key fargaze.calendar.sidebarOpen."));



C(h2("6.10 favorite_place (added v4.12) — the Place labels page"));
C(p("(v4.47) Shown as “Place labels” on /admin (was “Favourite places”; Hyoje, 5 Dec): a label such as 이준관 집 or Morrisons is not a favourite, just one name for a place that changes. The collection and /admin/favorite-place keep their names."));
C(p("Generic labels in the transport fields mean different real places at different times: 집 was four homes, 사이트 two client sites, 내차 three cars. The log keeps the labels — they carry meaning a real name loses (“time at home” across every house) and the sheet import would undo any rename. favorite_place records which real place each label meant during each period."));
C(table(["Field","Type","Notes"],[
  ["userId","String","Required"],
  ["label","String","집, 회사, 사이트, 내차 …"],
  ["name","String","The real place for that period, e.g. 라클라스 집, SDS 잠실 본사, Lexus UX250h"],
  ["from / to","{ timezone, local, at } | null","Each boundary keeps the sheet’s time-zone code and local ‘YYYY-MM-DD HH:mm’, plus at = the true UTC instant computed with timezone_master offsets. null = open (since the beginning / still current). Both ends inclusive"],
],[2000,2400,4960]));
C(p("Records are matched on the TRUE instant, because periods cross zones (KST → GMT). Gaps between periods are allowed (travel days, weeks without a car): a record in a gap resolves to no name and keeps its label. Periods of the same label must not overlap. Source: Active file > FavoritePlace sheet (§12.6). Model src/models/FavoritePlace.ts; parsing and resolveFavoritePlace in src/lib/migration/favoritePlace.ts."));
C(spacer());

C(h2("6.11 place_coord (added v4.13)"));
C(p("One point per place name used in the transport From / To fields, so the Journeys widget can compute straight-line distances and draw its map. Names are stored AFTER favorite_place resolution: a home appears under its real name (라클라스 집, Weybridge 집), never as 집; 내차 has no point."));
C(table(["Field","Type","Notes"],[
  ["userId","String","Required"],
  ["name","String","Exactly as logged (after resolution). Unique per user"],
  ["lat / lng","Number","WGS84 degrees"],
  ["source","String","manual (blank in the sheet) or osm. (v4.20) No longer shown or edited on /admin; old values are kept"],
  ["note","String","Free text — the matched OpenStreetMap address for osm rows"],
],[2000,2400,4960]));
C(p("Source: Active file > PlaceCoord sheet (§12.7). A sheet row with a blank Coords cell is a name that has been looked at and has no point yet: it is not loaded, and the geocoding script never searches it again. Model src/models/PlaceCoord.ts (unique index { userId, name }); parsing in src/lib/migration/placeCoord.ts. Why a sheet and OpenStreetMap: Kakao’s Local API and Google’s Places / Geocoding terms do not allow results to be kept in your own database; OpenStreetMap data may be kept with attribution, and the sheet keeps hand corrections permanent."));
C(spacer());

C(h2("6.12 master_change (added v4.17)"));
C(p("One document per change made on the admin pages (§15.5). Before cutover the sheet holds the truth for records, so every change must be repeated in the sheet by hand; sheetDone is that tick."));
C(table(["Field","Type","Notes"],[
  ["userId","String","Owner"],
  ["list","String","Admin list slug (src/lib/admin/lists.ts), e.g. activity, ref-people-category"],
  ["kind","String","add | edit | delete | rename | merge"],
  ["rowId","String","The row changed (null if unknown)"],
  ["before / after","Mixed","The row’s values in column form before and after (null for add / delete)"],
  ["recordsChanged","Number","Records changed by a rename or merge"],
  ["recordIds","ObjectId[]","The records a rename or merge changed, matched by ID for Undo"],
  ["sheetSteps","String[]","What to repeat in the sheet, in plain words (tab, column, old and new values)"],
  ["sheetDone / sheetDoneAt","Boolean / Date","Ticked with Mark repeated on the list page; undo clears it"],
  ["undoneAt / undoOf","Date / ObjectId","undoneAt marks a change that was undone; the undo is its own entry, pointing back with undoOf"],
  ["extra","Mixed","(v4.18) Rename / merge only: { title, plan, counts } — the preview’s title, what changed (row or category, from, to, the deleted row’s ID on a merge) and the record counts; what Undo and the reverse sheet steps need. (v4.30) Reference lists: plan { listName, action, rowId, order, targetId, from, to, combos }, counts with per-column counts for the sheet steps, and hits [{ id, year, paths, idx }] — the fields each record had changed"],
  ["createdAt / updatedAt","Date","timestamps"],
],[2400,2000,4960]));
C(note("Note: Indexes { userId, list, createdAt: -1 } and { userId, sheetDone }. A change with sheetDone false is a change to repeat; since v4.18 the daily migration stops, deleting nothing, while any exists."));
C(spacer());

C(h2("6.13 admin_settings (added v4.20)"));
C(p("One document per user for the admin pages, so the phone and the desktop agree."));
C(table(["Field","Type","Notes"],[
  ["userId","String","Owner; unique index { userId }"],
  ["pins","String[]","Slugs of the lists shown as shortcuts in the gear menu, kept in /admin order. Absent until the first pin or unpin: the API then supplies the starter list (activity, cost, place-coord, ingredient)"],
  ["archiveUntil","Number","(v4.23) N: the last year in the Archive file’s archive tab ~N; later years have a tab each (§11.8). Absent = 2025. Set only by npm run migrate -- --full --rollover; read by both migrations and by the /admin rename steps (src/lib/archiveYear.ts)"],
  ["pointExcluded","{ name, at }[]","(v4.28) Names left out of Place points > Missing points (§15.5.10), with when; Put back removes the entry. Absent until the first Exclude"],
  ["createdAt / updatedAt","Date","timestamps"],
],[2400,2000,4960]));
C(p("Model src/models/AdminSettings.ts; logic src/lib/admin/pins.ts; GET / PUT /api/admin/pins. GET /api/admin/lists also returns pinned per list."));
C(spacer());

C(h2("6.14 log_trash (added v4.24)"));
C(p("Records deleted in the app (§15.6). The log collection holds only live records, so nothing that reads it has to skip deleted ones."));
C(table(["Field","Type","Notes"],[
  ["userId","String","Owner"],
  ["record","Mixed","The whole log document as it was, _id included, so Undo puts it back unchanged"],
  ["deletedAt","Date","When it was deleted; index { userId, deletedAt }"],
  ["changeId","ObjectId","The change-list entry (master_change) of the delete"],
],[2400,2000,4960]));
C(p("Model src/models/LogTrash.ts. Index { userId, record._id } for Undo."));
C(spacer());

C(h2("6.15 insight_settings (added v4.41)"));
C(p("One document per user for Insights widgets that keep a list, so the phone and the desktop agree."));
C(table(["Field","Type","Notes"],[
  ["userId","String","Owner; unique index { userId }"],
  ["howOften","{ kind, category, name, title, keyword }[]","How Often’s cards in the order added (§15.13). kind = activity (category + name) | title (title, with category + name; one saved before 28 Nov evening may hold the title alone and then matches it under any activity) | keyword (keyword + category + name)"],
  ["sinceThen","{ kind, category, name, title, keyword, from }[]","Since Then’s cards (§15.14): the same, plus from = first | last"],
  ["howLong","{ kind, category, name, title, keyword }[]","(v4.58) How Long’s cards (§15.19): How Often’s item shape. All three lists follow activity renames, moves and merges (§15.18.3)"],
  ["createdAt / updatedAt","Date","timestamps"],
],[2400,2600,4360]));
C(p("Model src/models/InsightSettings.ts (minimize: false). Every field an item can have must be listed in the model, or Mongoose drops it on save — on 28 Nov keyword was missing and the first Contains card came back broken, which hid the whole list. Since then a saved card that does not parse is left out and the rest are kept (readItems / readSinceItems)."));
C(spacer());

C(h2("6.16 name_settings (added v4.43)"));
C(p("One document per user: the names the code looks for (§15.16). Only the settings changed from the defaults are stored; everything else comes from DEFAULT_NAMES in src/lib/names/names.ts, which hold Hyoje’s names, so his site behaves exactly as before with an empty document."));
C(table(["Field","Type","Notes"],[
  ["userId","String","Owner; unique index { userId }"],
  ["values","Mixed","Setting key → value (a string, a list, or a small object such as relationship { alone, together, others }). mergeNames lays it over DEFAULT_NAMES key by key; a missing or broken value falls back to the default"],
  ["createdAt / updatedAt","Date","timestamps"],
],[2400,2600,4360]));
C(p("Model src/models/NameSettings.ts. Read through loadNames (cached for 60 s per user; forgetNames clears it after a save or a rename)."));
C(spacer());

C(h1("7. Search — Index, API & UI"));
C(h2("7.1 Overview"));
C(p("MongoDB Atlas Search (Lucene-based) is used for full-text keyword search across all relevant log fields. A single search index named log_search is defined on the log collection."));
C(p("Search behaviour:"));
C(
  bullet("Atlas Search runs first — fast, relevance-ranked results"),
  bullet("If Atlas Search returns zero results, a MongoDB regex fallback runs automatically across the same fields"),
  bullet("The API response includes a searchMode field: \"atlas\" or \"regex\""),
  bullet("The UI shows a \"포함 검색\" label when the regex fallback is active"),
);
C(h2("7.2 Korean Tokenisation — Known Limitation"));
C(p("Atlas Search uses edge n-gram tokenisation for autocomplete fields, which indexes from the start of each token. \"삼성\" matches \"삼성모바일스토어\" (prefix match) but \"모바일\" does NOT match \"삼성모바일스토어\" (mid-word). The regex fallback handles mid-word cases. Full n-gram tokenisation was deferred due to M0 free tier index size limits."));
C(h2("7.3 Index Definition"));
C(p("Index name: log_search. Field mappings:"));
C(table(["Field","Type(s)","Notes"],[
  ["userId","token","Exact match for user isolation filter"],
  ["start.datetime","date","Used for date range filter in $search compound"],
  ["activity.category","string + autocomplete",""],
  ["activity.name","string + autocomplete",""],
  ["activity.title","string + autocomplete","Primary keyword target"],
  ["activity.additionalInfo","string + autocomplete",""],
  ["location.activity","string + autocomplete","Physical place name"],
  ["location.online","string + autocomplete",""],
  ["location.other","string + autocomplete",""],
  ["cost.category","string + autocomplete",""],
  ["cost.categoryDetail","string + autocomplete",""],
  ["purchase[].item","string + autocomplete","Purchase item name — key for product search"],
  ["purchase[].unit","string + autocomplete",""],
  ["food.drinks[].item","string + autocomplete",""],
  ["food.foods[].item","string + autocomplete",""],
  ["food.alcohols[].item","string + autocomplete",""],
  ["people[].target","string + autocomplete","Person names"],
  ["transport.from","string + autocomplete",""],
  ["transport.to","string + autocomplete",""],
  ["travel.city","string + autocomplete",""],
  ["travel.theme","string + autocomplete",""],
  ["exercise[].item","string + autocomplete",""],
  ["reading.title","string + autocomplete",""],
  ["movie.title","string + autocomplete",""],
  ["notes","string + autocomplete","Catch-all free text"],
],[2800,2800,3760]));
C(spacer());
C(note("Note: food.foods[].ingredients (v3.1) is not currently part of the search index. It is used for analytics (future eating-behaviour widget), not keyword search. A phrase/mixed-query search enhancement (quoted phrases combined with free tokens via compound.must) was also added to GET /api/search in this period."));
C(h2("7.4 Numeric Fields for Aggregation"));
C(table(["Field","Type","Use Case"],[
  ["cost.amountKRW","Number","Total or average spending in KRW"],
  ["cost.amountForeign","Number","Foreign currency spending"],
  ["duration.totalSeconds","Number","Time spent — displayed in duration label format (e.g. 2h 30m)"],
  ["income.gross","Number","Gross income"],
  ["income.net","Number","Net income"],
  ["body.weight","Number","Weight at time of entry"],
  ["golf.score","Number","Golf score"],
  ["golf.approach","Number","Golf approach shots"],
  ["golf.putts","Number","Golf putts"],
  ["exercise[].amount","Number","Exercise amount or intensity"],
  ["exercise[].loadKg","Number","(v4.3) Weight lifted in kg — supports load filtering and progressive-overload analysis per item"],
],[2800,1600,4960]));
C(spacer());
C(h2("7.5 Search API — GET /api/search"));
C(p("Route: GET /api/search. Requires authentication. Returns up to 100 results."));
C(table(["Parameter","Type","Required","Description"],[
  ["q","string","No*","Broad keyword — searched across all text fields with fuzzy matching. Supports quoted phrases (exact) mixed with free tokens (fuzzy), combined via compound.must (v3.1)."],
  ["dateFrom","string","No","Start date filter in YYYY-MM-DD format (inclusive)"],
  ["dateTo","string","No","End date filter in YYYY-MM-DD format (inclusive)"],
  ["conditions","string","No","Pipe-separated AND field conditions: field1:value1|field2:value2. Each value is parsed with the same parseQuery as q (v3.6): a quoted segment becomes a phrase scoped to that single field; any unquoted remainder stays fuzzy — see the field-scoped phrase note below"],
],[1700,1200,1300,5160]));
C(spacer());
C(note("Note: At least one of q, dateFrom, dateTo, or conditions must be provided."));
C(p("Available field keys for conditions parameter:"));
C(table(["Key","Field"],[
  ["activity.name","활동명"],
  ["activity.title","제목"],
  ["activity.additionalInfo","추가정보"],
  ["activity.category","카테고리"],
  ["location.activity","장소"],
  ["purchase.item","구매항목"],
  ["people.target","사람"],
  ["cost.category","비용카테고리"],
  ["transport.from","출발지"],
  ["transport.to","도착지"],
  ["travel.city","여행도시"],
  ["notes","메모"],
],[4680,4680]));
C(spacer());
C(bold("Field-scoped phrase matching (NEW v3.6)"));
C(p("Each field condition value is parsed with the same parseQuery the main q box uses, but scoped to that single field. A quoted segment becomes an exact-phrase clause on that field's Atlas path (and, in the regex fallback, a contiguous escaped-regex on that field); any unquoted remainder keeps the prior fuzzy autocomplete (Atlas) or loose regex (fallback). The logic is mirrored in both the Atlas compound condition loop and the regex-fallback condition loop — so activity.title:\"team lunch\" matches that exact phrase within activity.title, while activity.title:team lunch stays loose."));
C(note("Known limitation (out of scope): the main-query regex fallback still regexes the raw q including any quote characters. Because Atlas Search is primary and the fallback runs only when Atlas returns zero results, this path is rarely hit."));
C(p("Response shape:"));
C(table(["Field","Type","Description"],[
  ["query","string","The q parameter echoed back"],
  ["total","number","Number of results returned (max 100)"],
  ["searchMode","string","\"atlas\" = Atlas Search used; \"regex\" = fallback regex used"],
  ["results","array","Array of log documents with an additional score field (null for regex results)"],
  ["aggregations","object","Numeric aggregations (sum/avg/min/max/count) for fields that appear in results"],
],[2200,1600,5560]));
C(spacer());
C(h2("7.6 Search UI — Result Table Sorting"));
C(p("The search results table (src/app/search/page.tsx) supports client-side column sorting layered on top of the API result order. Sorting is purely presentational — it reorders the already-returned results and never re-queries the server."));
C(
  bullet("Tri-state per column header: first click sorts, second click reverses, third click returns to the original API/relevance order"),
  bullet("Only one column is active at a time; the active header shows a ▲ / ▼ indicator"),
  bullet("Text columns ascend first; date and numeric columns descend first"),
  bullet("Missing or empty values always sink to the bottom regardless of direction; ties keep their original relative order (stable sort)"),
  bullet("The 활동/내용 column sorts by activity.title || activity.name — the visible bold label"),
  bullet("Running a new search resets the sort back to API/relevance order"),
);
C(spacer());


// ===== 8.7 SEARCH UI — RESULT DETAIL PANEL =====
C(h2("7.7 Search UI — Result Detail Panel"));
C(p("Selecting a result opens a detail panel (DetailPanel — since v4.11 in src/app/_components/LogDetailPanel.tsx with the LogEntry type and the formatters, shared with the Calendar and drawn through a portal one layer above ModalShell) listing the entry's fields. Food and drink items render their ingredients inline, in parentheses, between the item name and its amount — e.g. 밀크커피 (커피, 우유) 1잔 and 샌드위치 (밀, 가공육, 버터, 치즈, 잎채소) 1 인분. The ingredients come straight from food.foods[].ingredients / food.drinks[].ingredients (the level2 values); the parenthetical is omitted when the array is empty or absent, so alcohols and ingredient-less items are unaffected. The Atlas projection and the regex .select() are both exclusion-only, so these arrays reach the client without an API change."));
C(h2("7.8 Relationship to the Calendar Search (v4.11)"));
C(p("The Calendar has its own search (§14.8). It reuses this page’s 상세 검색 fields and labels but not its engine: Atlas Search ranks fuzzy matches and stops at 100, which cannot answer “the latest matches in date order”, so the Calendar uses plain CONTAINS matching on the same field list. This page is unchanged apart from the shared detail pane and one fix: the hint shown when a query is combined with conditions printed a garbled string of broken quotation-mark entities; it now reads “query” + 아래 조건 적용 중."));


C(new Paragraph({ children: [new TextRun({ text: "Part III · Features", bold: true, size: 28 })], spacing: { before: 280, after: 140 } }));


C(h1("8. Cost Analysis Dashboard"));
C(h2("8.1 Overview"));
C(p("The cost analysis dashboard provides a pivot-table view of spending by category and categoryDetail across a selected time period. It supports drill-down to raw transactions and layout customisation."));
C(h2("8.2 Cost Category Structure"));
C(p("After data cleansing (May 2026), the following 22 cost categories are in use:"));
C(table(["Category","Notes"],[
  ["경조사/기부/선물","Gifts, donations, congratulatory expenses"],
  ["골프/운동","Golf and sports"],
  ["교통","Transport"],
  ["기타","Miscellaneous"],
  ["문화/취미","Culture and hobbies (incl. streaming subscriptions)"],
  ["민아","Spending on wife 민아 — intentional person-based category"],
  ["보험","Insurance"],
  ["부모님/가족","Parents and family"],
  ["사업","Business expenses"],
  ["생활","Daily living expenses"],
  ["세금","Tax"],
  ["숙박","Accommodation"],
  ["스키","Skiing"],
  ["식음","Food and drink"],
  ["윤지/윤희","Spending on children — intentional person-based category"],
  ["의료비/건강","Medical and health"],
  ["이사","Moving expenses"],
  ["자동차","Car expenses"],
  ["재테크","Investment and financial management"],
  ["종교 활동","Religious activities"],
  ["통신","Communication / mobile / internet"],
  ["패션","Fashion and clothing"],
],[3000,6360]));
C(spacer());
C(h2("8.3 Filters"));
C(
  bullet("Date range — from/to date pickers; default is last 12 months"),
  bullet("Category — multi-select to show/hide specific categories"),
  bullet("Category detail — multi-select filtered by selected categories"),
  bullet("Purchase item — free text search against purchase[].item field"),
);
C(h2("8.4 Pivot Table Structure"));
C(bold("Rows"));
C(
  bullet("Two-level hierarchy: category (parent) → categoryDetail (child, indented)"),
  bullet("Categories are draggable; dragging a category moves all its detail rows with it"),
  bullet("Details are draggable within their parent category only"),
  bullet("Categories are collapsible/expandable"),
  bullet("Row order and collapsed state are persisted in localStorage under key \"fargaze-cost-layout\""),
  bullet("Rows sorted by total spending descending by default"),
);
C(bold("Columns"));
C(
  bullet("One column per month in the selected date range"),
  bullet("Most recent month on the left, oldest on the right"),
  bullet("Year prefix ('YY) shown only on the first month of each calendar year in the range"),
  bullet("Bottom row shows column totals (sum per month across all visible categories)"),
);
C(bold("Cells"));
C(
  bullet("Each cell shows the sum of cost.amountKRW for that category+detail+month"),
  bullet("Empty cells show — (dash)"),
  bullet("Clicking a cell opens the drill-down sidebar"),
);
C(h2("8.5 Drill-Down Sidebar"));
C(p("Clicking any cell opens a slide-in sidebar showing the raw transactions for that category + categoryDetail + month combination. Each transaction row shows: start date, activity name, title, purchase items, cost KRW. Clicking a transaction row opens a full record modal showing all non-null fields grouped by section."));
C(h2("8.6 API Design"));
C(bold("GET /api/cost-summary"));
C(p("Returns aggregated spending data for the pivot table."));
C(table(["Parameter","Type","Required","Description"],[
  ["dateFrom","string","No","Start date in YYYY-MM-DD format; default 12 months ago"],
  ["dateTo","string","No","End date in YYYY-MM-DD format; default today"],
  ["categories","string","No","Comma-separated list of categories to include"],
  ["categoryDetails","string","No","Comma-separated list of categoryDetails to include"],
  ["purchaseItem","string","No","Text filter on purchase[].item"],
],[1900,1200,1200,5060]));
C(spacer());
C(bold("GET /api/cost-transactions"));
C(p("Returns raw log entries for a specific category + categoryDetail + month combination (drill-down)."));
C(table(["Parameter","Type","Required","Description"],[
  ["category","string","Yes","Cost category to filter by"],
  ["categoryDetail","string","No","Cost categoryDetail to filter by"],
  ["dateFrom","string","Yes","Start of month in YYYY-MM-DD format"],
  ["dateTo","string","Yes","End of month in YYYY-MM-DD format"],
],[1900,1200,1200,5060]));
C(spacer());
C(p("Response: array of log documents, sorted by start.datetime ascending."));
C(h2("8.7 Currency Handling"));
C(p("All amounts in the pivot table use cost.amountKRW exclusively. For descriptive analysis of foreign currency spending (especially GBP after January 2026), cost.amountForeign and cost.currency are available in the drill-down transaction detail view."));
C(h2("8.8 Layout Persistence"));
C(p("The following layout preferences are saved to localStorage under the key \"fargaze-cost-layout\": category row order, detail row order per category, collapsed/expanded state per category."));
C(note("Note: localStorage is used for simplicity in Phase 4. In a future phase this may be migrated to a user preferences collection in MongoDB for cross-device persistence."));




C(h1("9. Insights Dashboard"));
C(h2("9.1 Overview"));
C(p("The Insights dashboard provides widget-based analytics across multiple subject domains. Each widget is self-contained and uses a shared global filter bar for time range and cross-activity filtering."));

C(h2("9.2 Platform"));
C(p("Shared, widget-agnostic machinery — written once and reused by every widget. This tier grows rarely; new widgets live in Section 9.3."));

C(h3("9.2.1 Widget Framework"));
C(
  bullet("Two-dimensional framework: horizontal axis = subject domain; vertical axis = analytical floor (0→4, increasing depth)"),
  bullet("All widgets share: WidgetCard shell, global filter, Summary/Trend mode toggle"),
  bullet("Page layout: CSS columns (columns-1 md:columns-2 lg:columns-3) — masonry-style packing, no empty gaps under shorter widgets"),
  bullet("(v4.12) Global filter default: the page opens on Period mode covering the month ending YESTERDAY — on 6 Oct, 6 Sep to 5 Oct; the start is today’s day number in the previous month, clamped to that month’s last day (31 Mar → 28 Feb). defaultPeriodFrom / defaultPeriodTo in date-helpers.ts. todayStr now returns the LOCAL date (it used toISOString, which gave yesterday between midnight and 1 am in BST); this also fixes the Day-mode default"),
  bullet("(v4.13) Widget groups: the page shows foldable groups instead of one grid — Health (sub-groups Inputs: Diet, Drinking, Exercise; Outcomes: Sleep, Weight, Bowel Movement), Work & Social (Interactions), Places & Travel (Journeys). Each sub-group is its own columns grid. A group header shows ▸ / ▾, the title and, when folded, the widget names in grey; Fold all · Unfold all sit by the page title. Fold state is saved per device (localStorage fargaze.insights.foldedGroups, an array of group ids); first visit = all open. A folded group does NOT mount its widgets, so they never fetch — the cost is that unfolding reloads them on their default tabs (Hyoje’s choice, may revisit). Planned groups are added when their first widget exists: Hobbies & Interests, Finances, Everyday Life, Time Use. Registry: GROUPS in page.tsx; component WidgetGroup.tsx"),
);

C(h3("9.2.2 Colour System"));
C(
  bullet("Chart colour system: useIsDark() hook + chartColors(isDark); light: blue-700/stone; dark: teal-400/zinc"),
  bullet("Categorical palette (v3.3): CATEGORY_COLORS_LIGHT/DARK + categoryColors(isDark) — indexed, taxonomy-agnostic colours for grouped charts (treemaps, relationship bars); light = darker fills with white text, dark = lighter fills with near-black text; assigned by index over the groups present in the data, never keyed on domain values"),
  bullet("Summary-bar palette (v3.6): BAR_COLORS_LIGHT/DARK + barColors(isDark) + autoColorMap(keys, isDark) in chart-colors.ts — a dedicated palette for the shared summary bars (bars.tsx), kept deliberately separate from categoryColors and rankFlowColors; omitting a colorMap auto-assigns colours by first-seen key order"),
  bullet("Spline tension for trend charts: 0.2 (confirmed optimal)"),
  bullet("(v4.61, 9 Dec) Each control point's pull is limited to half of its own section's width (same direction): beside a long gap a short section used to overshoot and loop (Hyoje's 팔굽혀펴기 / 달리기 trends). Evenly spaced points are drawn exactly as before (their pull is 0.4 of the width). smoothPath in css-chart-components.tsx; tests/spline.test.ts"),
);

C(h3("9.2.3 Shared Chart Components"));
C(table(["Component","File","Description"],[
  ["bars.tsx (Title / BarRow / BarSection)","src/app/insights/_components/charts/bars.tsx","(v3.6) Shared summary-bar primitives. BarSection { title, data: Record<string,number>, colorMap?, isDark } sorts desc and draws max-normalised bars (longest = full) with a {pct}% ({count}) value column; omit colorMap → auto-assign via autoColorMap. Geometry h-1.5 rounded-full; typography text-[11px], label stone-600/zinc-300, value stone-500/zinc-400. Shared by the Diet, Drinking and Interactions summaries (Interactions' PeopleBars is composed from these primitives)"],
  ["BoxPlot","src/app/insights/_components/charts/BoxPlot.tsx","CSS horizontal box plot; pr-5 right padding; label width w-10"],
  ["Histogram","src/app/insights/_components/charts/Histogram.tsx","CSS bar chart histogram; fixed font sizes. (v4.9) Optional per-bucket hover card — bucket.hover = { title, rows, note } opens the shared ChartHoverCard, with the other bars dimmed — plus hoverPlacement and a height prop (default 64px). Both default off, so Drinking renders unchanged; the Bowel widget uses height 48"],
  ["CssTrendChart","src/app/insights/_components/charts/css-chart-components.tsx","CSS+SVG line chart with Catmull-Rom spline; multi-series; week label compression. Extended v4.5, every addition off by default so older call sites render unchanged: rightSeries + formatYRight draw ONE extra series dashed with hollow dots against its own right-hand axis in the series colour (the Exercise load line); xBand centres points over n equal cells instead of spanning edge-to-edge, so the chart can align with a cell grid below it; maxXLabels thins x labels on a fixed stride walked back from the newest bucket; showValues=false hides the printed point values on dense windows; compressXLabels=false prints every label whole, because year-compression breaks once labels are thinned \u2014 the label carrying the year can be a thinned one. The hovered point shows a two-line tooltip (value over bucket name) on a translucent backdrop, always above the dot, with the whole hovered column lifted over its neighbours; hover zones are one bucket wide so they tile instead of overlapping; columns are keyed by index because labels can transiently duplicate for one frame when a parent switches grain before its refetch lands. v4.6 replaces the two-line tooltip with the shared HOVER CARD used across the chart suite \u2014 a vertical line down the hovered column and a bordered box holding the bucket label then one row per series (colour dot, series label, value), the right-axis series included with its hollow dot, flipping to the left of the column past 60% across; a series with no value in that bucket shows a dash so rows keep their order. Series gained an optional label, which also drives the legend. Printed point values are unchanged and no longer reappear on hover, because the card carries them. Per-bucket dot diameter now comes from the shared dotSize(n) ladder. v4.10: x labels are thinned FIRST and only the kept labels are shortened (the CssStackedAreaChart rule), so the year appears on the first drawn label of each year instead of vanishing with a thinned label; without maxXLabels every label is kept and the axis is unchanged. The hover card now shows the FULL bucket label, year included. New optional props, all default-off: zones (background bands in left-axis units — the Bowel bad-day zone); notes (one dim line per bucket at the foot of the hover card — the Bowel worst day); rightSeries.dim (a thin, low-opacity right-hand line with faint dots and no printed values, so it stays context behind the main line). v4.14, default-off: breakOnNull stops every line at an empty bucket instead of joining across it (Journeys, where months with no commutes are real gaps); listOrder gives the order of the series in the hover card and legend, as indices into series — the three-line charts draw the average first so it sits on top but list Max · Avg · Min (Latest · Average · Earliest) so the card reads top to bottom like the lines; Diet, Drinking and Journeys pass [1, 0, 2]"],
  ["CssVerticalBoxPlotChart","src/app/insights/_components/charts/css-chart-components.tsx","Vertical box plots per bucket; hover tooltip (max/P75/avg/P25/min, v4.1); props: formatY, height, and compact (v3.4). Default keeps the y-axis and, since v4.1, prints max/avg/min VALUES centred on the last bucket — the Max/P75/Avg/P25/Min name legend was removed. compact hides the y-axis and prints the same three values, so several boxes fit one row. P75/P25 live in the tooltip in both modes, because printed on the chart they would fall inside the IQR box. emphasizeLast (v4.4) defaults true and bolds the final bucket label \u2014 correct when buckets are periods and the last one is the newest, meaningless when they are categories, so the Exercise widget passes false"],
  ["CssDualLineChart","src/app/insights/_components/charts/css-chart-components.tsx","Dual line chart (From/To); shared HH:MM Y-axis; filled area; +HH:MM for post-midnight. REWRITTEN v4.6 for the 120-bucket window: the per-bucket dashed arrows and the per-bucket duration captions are gone \u2014 legible at a dozen buckets, solid ink at a hundred \u2014 replaced by an average DURATION line on its own right-hand axis, dashed, with hollow dots and h/m axis labels. The From/To band fill is kept. All three lines break on a bucket with no session instead of joining across it. New optional props maxXLabels (fixed-stride thinning walked back from the newest bucket) and showValues (default true; the clock times beside the dots hide on dense windows and live in the hover card instead). Hover zones are one bucket wide, and the hover card carries From / To / Duration. v4.14, default-off: names renames the three lines in the card and legend (Journeys Commute: Leave / Arrive / Takes); notes adds one dim line per bucket at the foot of the card (the number of commutes)"],
  ["inPlot(t) guard","src/app/insights/_components/charts/css-chart-components.tsx","(v4.2) Shared predicate, t >= 0 && t <= 100, applied at every gridline call site. buildYTicks pins the data max and can therefore return a tick above yMax; the y-axis labels always guarded against this but the gridlines did not, and because the plot containers are not clipped a negative top painted the line upward out of the chart and into the widget header. Applied to CssTrendChart, CssVerticalBoxPlotChart, CssStackedAreaChart and CssDailyChart"],
  ["CssRestChart","src/app/insights/_components/charts/css-chart-components.tsx","Stacked histogram bars + avg spline overlay; unified SVG coordinate space; PLOT_T/PLOT_B bounds. avgRestDays became number | null at v4.6 and the average spline is drawn as segments so a bucket with no value breaks the line rather than dropping to zero. NOW UNUSED \u2014 the Drinking Rest tab moved to CssStackedAreaChart with a right-axis line at v4.6; the component and its exported REST_BUCKET_ORDER / REST_BUCKET_COLORS_LIGHT / REST_BUCKET_COLORS_DARK remain, the colour exports deliberately, so the bands have ONE source of truth"],
  ["CssDailyChart","src/app/insights/_components/charts/css-chart-components.tsx","(v3.3) Single daily-series line; optional dashed average line + zone bands; tooltip floats above the marker showing value + date; baselineZero option. (v4.9) Optional hoverFor(i) returning { title, rows, note } | null: when given, the shared ChartHoverCard replaces the value + date bubble and hangs BELOW the plot, so a long multi-row card never covers the line. It is also shown for days whose value is null. Default off; Diet and Exercise unchanged. (v4.10) Optional markerFor(i) returning 'dot' | 'cross': a cross draws a bold × in place of the dot (Bowel: a day with no movement). Default every point is a dot"],
  ["MetricPieBlock / HintLabel","src/app/insights/_widgets/SleepWidget.tsx","(v4.8, exported v4.9) Pie + legend sharing one hover state, and a label whose explanation opens as the shared hover card. Exported for the Bowel widget rather than extracted, with two default-preserving props on MetricPieBlock: unit (hover text counts \"3 days\" by default, \"3 movements\" for Bowel) and legendCols (2 = legend in two columns once the nearest @container reaches @lg, one column below that so a label never wraps). If a third widget needs them, extract both to _components per A.3"],
  ["MetricPieBlock legendDetail","src/app/insights/_widgets/SleepWidget.tsx","(v4.12) Optional legendDetail(seg) → text printed after the % in each legend row (Journeys shows the count or the time, following its Count / Time switch). Absent by default, so Sleep and Bowel are unchanged"],
  ["CssStackedAreaChart","src/app/insights/_components/charts/css-chart-components.tsx","(v4.2) Stacked area with a continuous total line. A point is {label, total, segments?, meta?} and may carry a total with NO segments, in which case the line runs across it and the coloured fill starts later; nulls break the line rather than interpolating across a gap. Props: segmentDefs (bottom to top), mode 'absolute' | 'percent', baselineZero, formatY, height, maxXLabels. Percent mode normalises each stack to 100 and hides the total line. Bands are clipped to the plot box; a lone point renders as a narrow column so a single-bucket run does not vanish. Nothing in it is weight-specific. v4.5 added highlightable (default false) \u2014 one activeKey state driven from the plot, the legend and the tooltip, with the band under the cursor derived from the cursor height because the hover columns sit above the SVG. v4.6 adds rightLine + formatYRight (default absent, so every existing caller keeps its exact width): ONE extra line on its own right-hand axis, drawn SOLID from values and DASHED across the gaps that bridge fills, the dashed run extended one point each side so it meets the solid line; the right label column, the x-label row padding and the legend entry all appear only when it is passed. v4.10 adds zeroIsValue (default false, absolute mode only): a point whose segments are all zero draws flat on the floor instead of as a gap, for measures where zero is a fact — Bowel Other signs. Everywhere else the settled rule stands: a zero-total bucket is a gap"],
  ["Segmented","src/app/insights/_components/Segmented.tsx","(v4.2) Shared multi-state toggle, generic over string | number so numeric option sets (bucket counts) work alongside string ones. Extracted from DietWidget when WeightTrendView needed the same control. ViewToggle in WidgetCard remains the dedicated Summary/Trend switch"],
  ["ModalShell","src/app/insights/_components/ModalShell.tsx","(v4.11) Optional actions — controls placed before the × (the Calendar day pop-up’s Open day and ‹ › arrows); absent by default, so every Insights modal is unchanged. (v4.4) Shared centred modal rendered through a React portal on document.body, so it escapes widget-card overflow:hidden. Backdrop click and \u00d7 both close; clicks inside the panel do not bubble. Extracted from DietWidget when ExerciseWidget needed the same shell \u2014 the same trigger that lifted Segmented out at v4.2"],
  ["WidgetGroup / WidgetSubgroupLabel","src/app/insights/_components/WidgetGroup.tsx","(v4.13) Foldable group section for the Insights page: header button (arrow, title, widget names when folded, count when open); children rendered only when unfolded. WidgetSubgroupLabel is the small uppercase sub-group caption"],
  ["Treemap","src/app/insights/_components/charts/Treemap.tsx","(v3.3) Squarified treemap; CSS-positioned cells measured via ResizeObserver; top-N cap with a neutral 기타 (+N) rollup; per-mode cell text"],
  ["CalendarHeatmap / HeatStrip","src/app/insights/_components/charts/CalendarHeatmap.tsx","(v3.3) Mon–Sun calendar grid (modal) + single-row day strip (inline); range expanded to whole weeks; out-of-range days dimmed; colour via fillFor(date)"],
  ["StackedBars","src/app/insights/_components/charts/StackedBars.tsx","(v3.5) Reusable stacked bars; percent or absolute mode; legend hover-highlight dims the other series; shared by the Diet Composition / Spicy / Relation tabs. The Drinking Type / Occasion / Relation tabs used it until v4.6, when they moved to stacked areas; Diet Composition keeps it deliberately and stays on the short count list instead"],
  ["CssRankFlowChart","src/app/insights/_components/charts/CssRankFlowChart.tsx","(v3.5) CSS-only ranked-flow ('top-N over time'): colour-tiles ranked top→bottom per bucket, a dashed reference line, and a grey block listing people who dropped out of the previous bucket's top-N. Per-person colour (rankFlowColors, first-seen order); hover-to-trace highlights one person across all buckets and shows per-bucket counts; blur-names privacy toggle; luminance-adaptive tile text; optional controls slot for a filter. No SVG. Used by Diet, Drinking, and Interactions"],
  ["dotSize(n)","src/app/insights/_components/charts/css-chart-components.tsx","(v4.6) Shared per-bucket dot diameter ladder \u2014 7px to 16 buckets, then 6, 5, 4, and 3px above 100, with a +2px bump on the hovered dot at every size. At 120 buckets a 7px dot is wider than its slot and the line reads as a string of beads. Drives every dot in CssTrendChart and CssDualLineChart, right-axis dots included; nothing changes below 16 buckets"],
  ["MultiSelectDropdown","src/app/insights/_components/MultiSelectDropdown.tsx","Generic multi-select with Select-all / Deselect-all; onChange(draft) / onClose(commit). Rebuilt v3.5 to render its panel through a React portal on document.body with fixed positioning, so it escapes widget-card overflow:hidden; edge-aware (flips up, clamps horizontally, caps height with scroll) and re-measures on selection change, scroll, and resize"],
],[2200,3400,3760]));
C(spacer());
C(note("Note: BoxPlot and Histogram use CSS/HTML exclusively (no SVG). CSS chart components use CSS for layout/dots/labels and thin SVG overlay only for curved line paths."));

C(h3("9.2.4 CSS Chart Architecture"));
C(
  bullet("Bars, dots, labels, axes: CSS/HTML divs with pixel or percentage positioning"),
  bullet("Curved lines: SVG with fixed pixel viewBox (e.g. \"0 0 500 160\") to avoid coordinate mismatch with CSS"),
  bullet("Week label compression: compressWeekLabels() — first bucket shows YYWww, subsequent show Www; year change resets to YYWww"),
  bullet("Y-axis overflow prevention: labels clamped (skip if outside plot bounds); Y-axis containers are overflow-hidden"),
  bullet("CssRestChart: both axes use shared PLOT_T=12px / PLOT_B=REST_H-4px bounds; bars pre-calculated via for-loop"),
  bullet("ISO week: stepBack() and currentPeriod() both use Jan-4-based ISO week calculation"),
);

C(h2("9.3 Widgets"));
C(p("One sub-section per widget, each on the same template: Purpose · API / data shape · Summary · Trend · Filters · Notes. Slots that don't apply are omitted. Adding a widget means filling the same slots — the platform tier above does not change."));

// ── 9.3.1 Sleep ──────────────────────────────────────────────────────────────
C(h3("9.3.1 Sleep (WBS #53)"));
C(bold("Purpose"));
C(p("How long, when and how well he sleeps \u2014 and whether the whole night is drifting later, stretching, or both. Rebuilt in v4.8 on an explicit night-assignment model; the v1.8 version averaged raw records and is gone."));

C(bold("Night assignment \u2014 the seven rules (settled v4.8, do not relitigate)"));
C(p("A sleep record is not the same thing as a night. Records are ~one per day but can be split, napped around, mistyped, or flown through. buildSleepDays in src/lib/insights/sleep.ts is the ONE place these rules live; the Summary and every Trend bucket are folded from its output, so the two screens cannot drift apart. Same principle as the Diet accumulator and the Drinking rest scoring."));
C(table(["#","Rule","Why"],[
  ["1","Bedtime before 08:00 \u2192 the sleep belongs to the PREVIOUS day. Otherwise the day it started.","A 01:00 bedtime is last night, not this morning. 08:00 is the empty gap in the bedtime histogram \u2014 no sleep in seven years starts between 06:00 and 09:00."],
  ["2","A sleep that began before 08:00 is ALWAYS a night sleep, whenever he woke. For one that began at or after 08:00: nap if it woke the SAME CALENDAR DAY before 20:00, night otherwise.","The same-calendar-day wording carries the rule. Read loosely, a 23:00\u219205:00 night \u201cwoke before 8pm\u201d and would be misread as a nap."],
  ["3","Timezone crossing (start.timezone \u2260 end.timezone): classify by TRUE DURATION instead \u2014 night if \u2265 5 hours.","Rule 2 misfires when the local clock moves underneath the sleeper. The 2024-08-14 Seoul\u2192LA flight woke on the calendar date it began, so the nap test called a six-hour sleep a nap."],
  ["4","Over 15 hours: still counts toward the day\u2019s DURATION total, contributes NO bedtime and NO wake time.","A safeguard against am/pm typos that no rule can distinguish from real data. It also protects the one genuine 20-hour sleep (2019-11-16) from dragging a month\u2019s average bedtime three hours earlier."],
  ["5","A nap-only day gets a duration and no band.","2024-04-25 was a short sleep on a plane and nothing else. The duration line has a point; the Session band has a gap."],
  ["6","Several sleeps in one day: bedtime from the EARLIEST, wake time from the LATEST, duration = SUM of all.","13 of 2,637 days. This is why the band width and the duration line are different numbers \u2014 see Trend below."],
  ["7","Records excluded from the band still count toward Quality.","A bad nap is still a bad sleep. Only the clock position is unusable, not the rating."],
],[600,4560,4200]));

C(bold("Worked examples \u2014 the canonical test fixture"));
C(p("Hyoje\u2019s own six cases. Any change to the rules must still reproduce this table exactly; it is implemented as a test fixture alongside sleep.ts."));
C(table(["Input records","Resolves to"],[
  ["Bed 12 Jun 22:00 \u2192 Wake 13 Jun 06:00","12 Jun: bed 22:00, wake 06:00 (+1), duration 8h"],
  ["Bed 13 Jun 19:00 \u2192 Wake 13 Jun 23:00, AND Bed 14 Jun 05:00 \u2192 Wake 14 Jun 10:00","13 Jun: bed 19:00, wake 10:00 (+1), duration 9h \u2014 a split night. The second record rolls back under rule 1; bed from the earlier, wake from the later."],
  ["Bed 14 Jun 21:00 \u2192 Wake 15 Jun 08:00","14 Jun: bed 21:00, wake 08:00 (+1), duration 11h"],
  ["Bed 15 Jun 14:00 \u2192 Wake 15 Jun 17:00, AND Bed 15 Jun 23:00 \u2192 Wake 16 Jun 05:00","15 Jun: bed 23:00, wake 05:00 (+1), duration 9h \u2014 the nap is excluded from the band and included in the duration."],
  ["Bed 28 Mar 22:00 GMT \u2192 Wake 29 Mar 08:00 BST","bedtime 22:00, wake time 08:00, duration 9h. Local clock is the truth at each end; duration comes from the stored value."],
],[4680,4680]));
C(note("Hyoje\u2019s framing for the timezone case: \u201cIt\u2019s like 80\uc77c\uac04\uc758 \uc138\uacc4 \uc77c\uc8fc. Sometimes time is gained, sometimes lost. Whatever the local time is, the event time belongs to the local timezone.\u201d"));

C(bold("Minutes-from-sleep-day, not clock minutes"));
C(p("buildSleepDays returns bedMin and wakeMin as minutes from midnight of the SLEEP DAY, not as clock values. A 01:00 bedtime is 1500; a 06:00 wake the next morning is 1800. This keeps min/max chronological across midnight \u2014 raw clock minutes would rank 03:00 (next day) below 21:15 (same evening), which is exactly the bug that first showed on 2025-01-09 \u2014 and lets the Session band plot on a continuous clock axis without re-deriving which side of midnight each end falls on. A timezone crossing can still push the wake end backwards, so it is wrapped forward until the band is positive."));

C(bold("API / data shape"));
C(p("computeSleepSummary, computeSleepTrend and the shared buildSleepDays in src/lib/insights/sleep.ts. Both entry points run their own query because rule 1 needs the fetch padded a day past the window end \u2014 a 01:00 sleep on the day after the window rolls back INTO it. Two metrics on the stats route:"));
C(
  bullet("metric=sleep.summary \u2014 the selected filter period. Returns count, rangeStart/rangeEnd, four metric blocks (average + three-way band counts), and days[]: one entry per sleep day carrying durationSec, bedMin, wakeMin, qualityScore and the four band codes."),
  bullet("metric=sleep.trend \u2014 Weight-style grain \u00d7 bucket count. ONE bounded query for the whole window, night-assigned once, bucketed in memory. grain echoed at the TOP level. Leading empty buckets are trimmed (see below)."),
  bullet("metric=sleep.all \u2014 LEGACY, the pre-rules path, served by computeSleepSummaryLegacy. No UI calls it. Retires with the other legacy trend paths."),
);
C(note("Everything is DAY-based, not record-based: the card answers \u201cwhat does a typical day look like\u201d. 2,625 of 2,637 days hold exactly one sleep, so the distinction is a rounding difference everywhere except the 13 multi-sleep days."));

C(bold("Band thresholds"));
C(p("An exact boundary value falls in the MIDDLE band. These live as constants in sleep.ts and are repeated in the widget\u2019s tooltips \u2014 change one and the other must follow."));
C(table(["Metric","Good / early","OK / mid","Bad / late"],[
  ["Duration","longer than 7h","5h to 7h","shorter than 5h"],
  ["Bedtime","before 22:30","22:30 to 23:30","after 23:30"],
  ["Wake","before 05:00 (\u201c<5\u201d)","05:00 to 07:00 (\u201c5~7\u201d)","after 07:00 (\u201c>7\u201d)"],
  ["Quality","\uc88b\uc74c (+1)","\ubcf4\ud1b5 (0)","\ub098\uc068 (\u22121)"],
],[1800,2520,2520,2520]));
C(note("Wake is deliberately NOT a judgement \u2014 waking early is neither good nor bad. It is the only metric of the four that is pure information, and it carries its own violet colour ramp for that reason; reusing the blue/light-blue/red judgement scale would make early waking read as \u201cgood\u201d however the labels are worded."));

C(bold("Summary"));
C(p("Two parts. The upper part is four columns \u2014 Duration, Bedtime, Wake, Quality \u2014 each with four rows: heading, headline figure, pie, legend. Tooltips on the heading, each legend row and each strip label carry the thresholds above. The lower part is four HeatStrips, one per metric, day-aligned vertically so a bad stretch is visible across all four at once."));
C(
  bullet("Quality is shown as a PERCENTAGE, not a score: (mean + 1) / 2, so all-poor is 0% and all-good 100%. A raw \u22120.08 next to three clock times was unreadable."),
  bullet("A day with no fill in a strip is a day with no band \u2014 the nap-only day and the 15-hour-ceiling day \u2014 drawn the same as a day with no record at all."),
  bullet("Band colours: Good #3b82f6, OK #93c5fd, Bad #f87171. Wake: early #c4b5fd, mid #8b5cf6, late #5b21b6. The same colours are used in the Trend Quality area so a colour means one thing in both views."),
);

C(bold("Trend"));
C(p("Two tabs, not four. Duration, Bedtime and Wake used to be three separate charts that between them answered one question \u2014 did the whole night move, or stretch? Session puts all three in one picture on CssDualLineChart (the component built for Drinking, reused unchanged): the shaded band runs from average bedtime up to average wake time on a continuous clock axis, and the dashed line on the right-hand axis is average duration. Quality cannot join a clock axis \u2014 it is ordinal \u2014 so it keeps its own tab."));
C(
  bullet("The band\u2019s width and the duration line are NOT the same number, which is why both are drawn. The band spans first-bed to last-wake; the duration is the SUM of every sleep in the day. 2025-01-09 spans 17:50\u219203:00, over nine hours, and totals 6.9. A day with a nap can span six hours and total nine."),
  bullet("Quality is a percent stacked area, highlightable, bands in the SCALE\u2019s own order \u2014 Poor at the bottom, Good on top \u2014 never sorted by size, because the rating is ordinal. Same rule as the Diet spiciness chart. An average would hide whether a 50% month was all \u201c\ubcf4\ud1b5\u201d or half good and half bad."),
  bullet("Every tab is a single band or a single area, so none has the density problem that pinned Diet\u2019s Composition and People to the short count. All tabs use the LONG counts: 14/30/60/90 \u00b7 12/26/52/104 \u00b7 12/24/60/120, defaults 30/26/24."),
  bullet("LEADING empty buckets are trimmed server-side. At Month \u00d7 120 the window reaches back to 2016 and the log begins 2019-06; three years of blank columns carry nothing. Interior gaps STAY \u2014 a month with nothing recorded is a fact about that month \u2014 and so do trailing gaps, which is the whole point of anchoring to today rather than to the last record. The requested count is therefore a ceiling, not a promise."),
  bullet("Clock captions beside every dot are printed only at 16 buckets or fewer; above that the hover card carries the figures. Axis labels show a wake time the morning after as \u201c+06:00\u201d."),
);
C(note("No reference lines. The old chart drew baselines at 23:00 and 06:00; those numbers predate the band thresholds above and now mark nothing \u2014 bedtime turns OK at 22:30 and bad at 23:30. Drawing all four band edges would mean four lines on a chart that already carries three. Revisit only if the band alone proves hard to read."));

// ── 9.3.2 Interactions ───────────────────────────────────────────────────────
C(h3("9.3.2 Interactions (WBS #56)"));
C(bold("Purpose")); C(p("Who you spend time with, by relation type and contact method, and how that changes over time."));
C(bold("API / data shape")); C(p("computeInteractionsSummary and computeInteractionsTrendBucket in src/lib/insights/interactions.ts. Each people group carries one method + one category (relation type) and a target list; trend buckets expose totalCount, uniquePeopleCount, byRelationType, byMethod and top7."));
C(bold("Summary"));
C(
  bullet("Summary view (restructured v3.6 — no tabs): Row 1 is an always-on two-column stats grid — left column interactions (Relation Type + Method bars), right column unique people (Relation Type + Method bars). Row 2 is a full-width PeopleBars block showing the top 10 individuals split ranks 1–5 (left) / 6–10 (right), jointly normalised against one shared max across all 10, each bar coloured by that person's dominant relation type. The old Stats/Top 10 tabs, TopPeopleTable, the summaryTab state and the SummaryTab type were removed; PeopleBars is composed locally from the shared bars.tsx primitives (Title / BarRow / BarSection)"),
);
C(bold("Trend"));
C(
  bullet("Trend view: 5 metric tabs — Interactions, Unique, Relation, Method (stacked bar), People (CssRankFlowChart, v3.5)"),
  bullet("(v4.6) Converted to the Weight-style grain \u00d7 count window, the first widget to use the shared trend-window.ts. New metric=interactions.trend fetches ONCE for the whole window with a one-day pad each side against timezone edge shift and buckets in memory, delegating each bucket to the existing computeInteractionsTrendBucket so the old and new paths cannot disagree while both exist."),
  bullet("Relation and Method moved from stacked bars to stacked areas; the People tab keeps its own 3/6/12 count. Same controls, same server-echoed grain rule and same Period-mode behaviour as Drinking below.", 1),
);
C(bold("Filters"));
C(
  bullet("Widget-local filters: Relation + Method multi-select with AND logic; commit-on-close pattern with a server-side re-fetch (the People rank-flow is filtered on the server, unlike Diet/Drinking which filter client-side)"),
);
C(p("The Interactions widget carries a Method filter that is recomputed server-side (a missing param means \"all methods\", so the default view is unchanged). The Summary and the Trend tabs each own an independent selection — switching tabs preserves each separately."));
C(bold("Method filter — in Summary"));
C(p("One Method control sits between the header line and the contents. Selecting a subset re-scopes the headline interactions count (events containing a selected-method group), the Relation Type bars, unique people, and the People bars. The left Method bars stay full as the filter's stable reference list."));
C(bold("Method filter — in Trend"));
C(
  bullet("Interactions / Unique / Relation tabs: each shows its own Method dropdown (above the chart) and filters that tab's metric only — interactionsMethod, uniqueMethod and relationMethod are passed to computeInteractionsTrendBucket as separate per-metric filters."),
  bullet("Method tab: unfiltered — it is the full reference breakdown."),
  bullet("People tab: unchanged — keeps its own Relation + Method controls inside the rank-flow chart."),
);
C(note("Counts that depend on uniqueness (unique people) are recomputed on the server, never derived by subtracting method marginals."));

// ── 9.3.3 Drinking ───────────────────────────────────────────────────────────
C(h3("9.3.3 Drinking (WBS #57)"));
C(bold("Purpose")); C(p("Alcohol consumption: how much, how often, with whom and on what occasions, plus rest-day and session patterns."));
C(bold("API / data shape"));
C(bold("6am Date Assignment Rule"));
C(p("Alcohol records with start.datetime between 00:00–05:59 are attributed to the previous calendar day. Implemented via assignDrinkingDate() in the API route. The fetch window is expanded by 6 hours at the start of the period to capture midnight records."));
C(bold("Drinks Quantity Calculation"));
C(table(["Field","Description"],[
  ["total","Sum of all drinks across the period"],
  ["min","Minimum per-day drinks total (drinking days only)"],
  ["max","Maximum per-day drinks total (drinking days only)"],
  ["avg","Average per-day drinks (drinking days only)"],
  ["p25","25th percentile of per-day drinks distribution"],
  ["p75","75th percentile of per-day drinks distribution"],
  ["n","Number of drinking days used in per-day stats"],
],[2400,6960]));
C(spacer());
C(bold("Drink Type Calculation"));
C(p("Each record contributes exactly 1.0 to the total across all types. If a record contains multiple alcohol items, the 1.0 is split proportionally by drinks value. E.g. a record with 와인 (2.43 drinks) and 사케 (0.94 drinks) gives: 와인 += 0.72, 사케 += 0.28. Results are rounded to integers for display."));
C(bold("Rest Day Score & Histogram Buckets (REDESIGNED v4.6)"));
C(p("A rest score belongs to a DRINKING DAY only, and equals the number of dry days directly before it. Non-drinking days carry no score at all. Drinking on a Sunday, staying dry all week and drinking the next Sunday scores 6 \u2014 one case, not seven."));
C(
  bullet("A drinking day whose previous drinking day falls before the window is scored from that earlier day. Finding it needs the single most recent drinking day before the window start \u2014 one bounded indexed lookup, which is also what replaces the all-time scan (see the Trend API below)."),
  bullet("The very first drinking day in the whole log carries NO score and is excluded from both the histogram and the average: the length of the dry run before logging began is unknown, so any number there would be invented."),
  bullet("A bucket with no drinking day has an UNDEFINED average, not a zero. avgRestDays is null and the chart breaks the line there."),
  bullet("Such a bucket instead reports dryDaysAtEnd \u2014 how far the dry run had reached at the earlier of the bucket's last day and yesterday \u2014 so a fully dry stretch is not silent. It is only produced for buckets with no drinking day: inside a bucket that does contain one it would measure where the calendar boundary fell rather than anything about the drinking. Drinking on 1 and 28 June would report 2, which is true and useless."),
  bullet("Rest scoring ignores the cross-activity filter \u2014 a dry day means a day with no drinking at all, whatever the record was tagged with. This is why a filtered request issues one extra query."),
  bullet("The SUMMARY view uses the same scoring, so the two screens cannot disagree. Its avgRestDays is likewise nullable and it carries dryDaysAtEnd for a fully dry period."),
);
C(note("Why this replaced the old model: the previous score(D) = diffDays(D, lastDrinkBeforeD) - 1 + (D is rest ? 1 : 0) scored EVERY calendar day, which spread one dry run across many histogram cases and diluted the average \u2014 a Sunday-only week averaged 3.86 instead of 6. It also needed the full drinking history to score any day. The old function survives as computeDailyScoresLegacy, called ONLY by the old mode=trend path; delete both together."));
C(note("Dilution is deliberate, not a defect. Dry through June and July, then drinking every day in August, puts the whole 61-day run on 1 August: August averages 61/31 \u2248 2. The long run earns credit and the 31 drinking days earn a penalty, and the net is the honest figure. A second longest-gap line was considered and rejected for this reason."));
C(table(["Bucket","Range","Meaning"],[
  ["0d","0 rest days","Drank on consecutive days"],
  ["1d","Exactly 1 rest day",""],
  ["2–3d","2–3 consecutive rest days",""],
  ["4–6d","4–6 consecutive rest days",""],
  ["1–2w","7–13 consecutive rest days",""],
  ["2–4w","14–29 consecutive rest days",""],
  ["1m+","30+ consecutive rest days",""],
],[2000,3400,3960]));
C(spacer());
C(bold("Trend API — metric=drinking.trend (v4.6)"));
C(p("Weight-style window: grain (day/week/month) \u00d7 bucket count, anchored at min(end of the selected filter period, today) with the start snapped to a bucket boundary, resolved in the route via trend-window.ts and passed down. computeDrinkingTrend runs its OWN queries rather than taking documents, because it needs the conversion table and the prior-drink lookup anyway."));
C(
  bullet("THREE bounded queries per request \u2014 the conversion table, the one drinking day before the window, and every record in the window \u2014 plus a fourth only when a cross-activity filter is set, since rest scoring must see unfiltered drinking days. None grows with the log."),
  bullet("This replaces three queries PER BUCKET, one of them an unbounded scan of every drinking record ever logged: 360 queries and 120 full scans at 120 buckets. Everything older than the window's prior drinking day cannot affect any score inside it."),
  bullet("Per-bucket fields: label, start, daysInBucket, drinkingDays, totalDrinks, avgDrinksPerDay, drinksBox {min/max/avg}, avgRestDays (nullable), dryDaysAtEnd (nullable), histogram, drinkType, occasions, companions, people, avgStartMins, avgEndMins, avgDurationSeconds."),
  bullet("QUARTILES DROPPED from drinksBox \u2014 the Amt(day) tab draws average, max and min as three lines, and a box per bucket is unreadable at 120 buckets."),
  bullet("The window stops at YESTERDAY: today is partial and would drag every per-day figure down. The fetch is padded by the 6-hour boundary on BOTH sides, the late side fixing an older gap where a post-midnight session on the last day was dropped."),
  bullet("The old mode=trend path and computeDrinkingTrendBucket are untouched and still work; retire them with computeDailyScoresLegacy once the UI no longer calls them."),
);
C(spacer());
C(bold("Legacy Trend Mode API — drinking.summary&mode=trend"));
C(p("mode=trend returns per-bucket data: drinkingDays, daysInPeriod, totalDrinks, avgDrinksPerDay, drinksBox {min/max/avg/p25/p75}, avgRestDays (computed via dailyScores), histogram (Record<string,number> with all 7 buckets), drinkType, occasions, companions, people, avgStartMins, avgEndMins, avgDurationSeconds. companions is the relation-type stack (Record<string,number>) behind the Relation tab; people (added v3.5) is the per-person, per-relation-type breakdown Record<string, Record<string,number>> that drives the People rank-flow tab and its client-side Relation filter — built from the same per-event dedupe and category rules as the summary's topPeople."));
C(bold("Summary"));
C(
  bullet("Summary view (restructured v3.6 — no tabs; every block always-on). The Drinking Days + Total Drinks counters, Drinks-Per-Day box plot, Consecutive Rest Days histogram and Session Time rows are unchanged; only the proportional-bar block and the old Top 10 tab were reworked:"),
  bullet("Row 1 (35%:65%): [Drinking Days + Total Drinks stacked] | [Drinks Per Day box plot]. (v4.21) Under it, full width: Daily drinking — a HeatStrip of the period, each drinking day coloured by its drinks (below 4 blue, 4–10 amber, over 10 red, from the same per-day totals as the box plot), caption ‘(n red, n amber out of n drinking days)’. Tooltip: the day’s total and band, then one line per record in time order (a pre-6 am record after the evening): time, items with amount and unit as logged, and that record’s drinks, e.g. ‘19:30 소주 1병 · 맥주 500ml (17 drinks)’. Tap → the CalendarHeatmap pop-up with a legend and the same tooltip. drinking.summary returns days: { date: { total, entries[] } } and the whole period as rangeStart / rangeEnd", 1),
  bullet("Row 2 — bar block reorganised into two columns: left [Drink Type / Occasion], right [Relation / People]. \"With Whom\" was renamed Relation; the old Top 10 tab is folded in here as People bars, each person coloured by their dominant relation type", 1),
  bullet("Row 3 (65%:35%): [Consecutive Rest Days histogram] | [Session Time — From / To / For]", 1),
  bullet("All four bar charts use the shared bars.tsx primitives + barColors palette (v3.6); the Stats/Top 10 tab toggle was removed", 1),
);
C(bold("Trend"));
C(
  bullet("Trend view — 9 metric tabs: Freq, Amt(all), Amt(day), Type, Occasion, Relation, People, Rest, Session — where Relation is the relation-type stack (formerly labelled People) and People (v3.5) is a CssRankFlowChart of the top-7 companions with a client-side Relation filter"),
  bullet("(v4.6) Controls are grain \u00d7 count Segmented pairs, with the option lists and defaults IMPORTED from WeightTrendView rather than copied: 14/30/60/90 \u00b7 12/26/52/104 \u00b7 12/24/60/120, defaults 30/26/24, the count resetting to the grain's default on a grain switch. Month \u00d7 24 is the default view."),
  bullet("The PEOPLE tab keeps its own short 3/6/12 count and its rank-flow chart \u2014 rank flow cannot render at 120 buckets \u2014 and remembers it, so switching to People and back does not destroy a longer window. One shared grain control; only the count list differs.", 1),
  bullet("The Trend toggle is NO LONGER disabled in Period mode, matching Weight and Exercise: the period only anchors the window now.", 1),
  bullet("The resolved-range line formats from the grain the SERVER echoed, never from the control \u2014 the clean fix for the one-frame label-grain mismatch deferred in Exercise.", 1),
  bullet("(v4.6) Chart conversions: Amt(day) box plot \u2192 three CssTrendChart lines (Avg / Max / Min, average in the strong colour, max and min lighter; quartiles dropped by choice). Type / Occasion / Relation stacked bars \u2192 stacked areas, band order fixed across the whole window by total size, largest at the bottom, a zero-total bucket rendering as a gap. Rest \u2192 stacked area of the seven fixed bands as COUNTS, with the rest line on its own right-hand axis in days, solid where a dry run ended and dashed through the dryDaysAtEnd markers across a dry stretch. Session \u2192 the From/To lines and their band fill kept, the arrows and captions dropped, an average Duration line added on its own right-hand axis."),
  bullet("Dash means \"no dry run ended here\", NOT \"different scale\". The two axes are told apart by their labels and the line colour. An earlier plan had the rest line itself dashed to mark the second axis; it was superseded when the dry-stretch bridge needed the dash more.", 1),
);
C(bold("Filters"));
C(p("The Trend People rank-flow carries a client-side Relation multi-select that re-ranks the top-7 from the per-bucket people map (commit on close)."));

// ── 9.3.4 Diet ───────────────────────────────────────────────────────────────
C(h3("9.3.4 Diet (WBS #61)"));
C(bold("Purpose")); C(p("Eating and drinking patterns: timing (eating / caffeine cutoff), quantity (인분, carbs), spiciness, ingredient/item composition, and companions."));
C(bold("API / data shape"));
C(bold("API — diet.summary"));
C(p("computeDietSummary(userId, periodStart, periodEnd, crossActivities) returns one summary object for the whole period. It reuses assignDrinkingDate() as the shared 6am day-boundary helper (00:00–05:59 → previous day) across every per-day metric, fetches food/drink-bearing records (food.foods[] or food.drinks[] non-empty) with a 6-hour early lookback, and joins level2 → level1 from ingredient_master in JS (same pattern as the alcohol convMap). Per-day arrays are capped at yesterday; rangeStart/rangeEnd carry the full (uncapped) filter range for the calendar grid."));
C(table(["Field","Description"],[
  ["finishEating","[{date, endMins}] — latest end time among food-bearing records per day; endMins +1440 for post-midnight"],
  ["finishCaffeine","[{date, endMins}] — latest end time among records with a caffeinated drink (ingredient 커피/카페인) per day; computed in the drinks pass, so coffee taken without food still counts (v3.4)"],
  ["servings","[{date, total}] — Σ food.foods[].amount (인분); parseFloat so it works on String or Number"],
  ["carbsIndex","[{date, value}] — Σ (carbs H=2/M=1/L=0 × that meal's 인분); drinks excluded"],
  ["spiciness","[{date, level}] — per eating day, max of the levels EXPLICITLY recorded on that day's records. CORRECTED v4.7: an absent food.spiciness value used to be read as L, so every day with a meal appeared in the array and the whole stretch of the dataset predating the field read as ate-but-not-spicy. A record with no value now contributes nothing, and a day where nothing was recorded is absent from the array — the same meaning a day with no meal already carried"],
  ["ateIngredients / drankIngredients","[{level2, level1, count}] — frequency; level1 joined from ingredient_master"],
  ["ateItems / drankItems","[{item, count}] — frequency by item name"],
  ["companions","{alone, total, byRelationType, topPeople[]} — scoped to food- OR drink-bearing records; drink-only meetups (e.g. coffee) count (v3.5). CORRECTED v4.7: the counting block appeared TWICE in the record loop, once under the food-or-drink rule and again after the food-only cut, so every meal added 2 to the relation counts and to each companion's total while a drink-only event added 1. Meals therefore outweighed drink-only events two to one, distorting the relation split and the people ranking rather than merely scaling them. Counted once now, on the food-or-drink rule"],
  ["averages","{finishEatingMins, finishCaffeineMins, servings, carbsIndex} — mean over days present (drives the average line/marker)"],
  ["rangeStart / rangeEnd","full filter range (uncapped) — for the spiciness calendar grid"],
],[2700,6660]));
C(spacer());
C(bold("Scope rules"));
C(
  bullet("\"Eating\" = a record with at least one non-null food.foods[].item. A drink-only record (e.g. a midnight juice) is excluded from the eating metrics but still counts in the drink treemaps."),
  bullet("Alcohol (food.alcohols[]) is excluded entirely — it has no ingredients and is covered by the Drinking widget. Drink treemaps read food.drinks[] only."),
  bullet("Counting is frequency-based (each occurrence = 1)."),
  bullet("The 6am day-boundary rule from the Drinking widget applies uniformly to every per-day Diet metric — with one exception (v3.5): records tagged food.type === '아침' (breakfast) are exempted from the previous-day rollback and the +1440 late-night shift, so an early-morning breakfast stays on its own calendar day."),
);
C(bold("Summary view = distribution, not trend"));
C(p("The summary deliberately shows the distribution of daily values (box plots, with the full daily line one tap away in a modal) rather than a period trend — the average is the headline statistic. The Trend view rolls these same metrics into buckets over a grain × count window; its eight tabs appear under this widget's Trend view below."));
C(bold("Shared per-record accumulation (v4.7)"));
C(p("The summary and every trend bucket fold each record through ONE shared function. An accumulator holds the per-day maps (finish, caffeine, servings, carbs, spiciness) together with the composition and companion counters; the caller supplies the already-assigned diet day. The summary shapes its arrays from one accumulator over the whole period, the trend from one accumulator per bucket. Neither screen carries its own copy of the rules, so the 6am boundary, the \uc544\uce68 exception, the food-or-drink companion scope and the spiciness rule cannot drift apart between them \u2014 the same principle the Drinking rest scoring follows."));
C(bold("Day assignment and the fetch window"));
C(p("A record's diet day is its own calendar day when food.type is \uc544\uce68, and otherwise assignDrinkingDate's 6am rollback. The fetch is therefore padded on BOTH sides by the 6am threshold. The late side is the one that is easy to miss: a 1am record rolls back to the previous day, so the final day of a range can only be complete if the fetch reaches into the morning after it. Interior days are safe either way, because the next day's records are already inside the range. CORRECTED v4.7 \u2014 the range previously ended at the last day 23:59 and silently dropped every post-midnight record on that one day, in the summary as well as the trend. This is the same bug the drinking path carried before its late-side padding was added at v4.6."));
C(bold("Legacy trend path \u2014 diet.summary&mode=trend"));
C(p("The original trend stepped the period one bucket at a time and called the whole summary collector for each, so an N-bucket window meant N record queries AND N ingredient_master queries. computeDietTrendBucket survives to serve that branch while the old path exists, and retires with it."));
C(bold("Trend API \u2014 metric=diet.trend (v4.7)"));
C(p("computeDietTrend(userId, grain, windowStart, windowEnd, crossActivities) resolves nothing itself: the route resolves the window through trend-window.ts and passes it down, exactly as drinking.trend does. The module runs ONE bounded query for the whole window, assigns every record its diet day once, drops anything the padding pulled in from outside, and buckets in memory. The window still stops at yesterday, because today is a partial day and would drag every per-day figure down. It needs no ingredient_master lookup \u2014 the trend reports composition by level2 count and leaves the level1 grouping to the summary \u2014 so the whole request is a single query whatever the bucket count."));
C(table(["Field","Description"],[
  ["grain","echoed at the TOP level, not per bucket. The view formats labels and the resolved-range line from this, never from the control, so a grain switch cannot render one frame of new labels against old data"],
  ["label / start","bucket label in the shared raw forms (yy.mm \u00b7 yyWww \u00b7 mm-dd) and the bucket's first day"],
  ["daysInBucket","real days of the bucket falling inside the window, so an edge bucket is not read as a short month"],
  ["eatingCutoff / caffeineCutoff","{min, max, avg} in minutes past midnight, or null when the bucket has no such day. A value above 1440 is after midnight and renders as +HH:MM"],
  ["servings / carbs","{min, max, avg} over the bucket's days, or null"],
  ["ateIng / ateItems / drankIng / drankItems","{name: count} \u2014 raw composition maps, unchanged from the legacy shape"],
  ["spicy","{H, M, L} day counts over EXPLICITLY recorded days only; all three zero across the stretch where the field was never used"],
  ["relation","{category | \ud63c\uc790: count} of eating-or-drinking events"],
  ["people","{name: {category: count}} \u2014 the per-person, per-relation-type breakdown the People tab filters and re-ranks client-side"],
],[2700,6660]));
C(spacer());
C(note("The four daily metrics arrive as average/max/min per bucket rather than as raw daily arrays. The charts are three lines now, so the client no longer computes box statistics, and a 120-bucket day window would otherwise ship several thousand numbers the client discards. Composition and People keep their raw count maps: they are drawn from the members themselves and stay on the short bucket counts."));
C(bold("Summary"));
C(
  bullet("Summary view is distribution-oriented (not a trend): four compact vertical box plots in one row — EATING CUTOFF, CAFFEINE CUTOFF, SERVINGS (인분), CARBS — each tappable to open a modal with the full daily line (CssDailyChart); the 인분 line carries green/light-blue/red zone bands (<3 소식 / 3–6 적당 / >6 과식)"),
  bullet("CAFFEINE CUTOFF = the latest time each day a caffeinated drink (ingredient 커피 or 카페인) was finished — computed in the same pass as the drink treemaps, so it counts coffee taken without any food", 1),
  bullet("Compact box plots drop the y-axis and the Max/P75/Avg/P25/Min name legend, printing value labels at max / avg / min instead, so four boxes fit a single row", 1),
  bullet("(v4.21) Daily diet · carbs (replaced Spicy days): an inline HeatStrip, each day coloured by its carbs index — the same daily figure as the Carbs box, Σ carbs score (H 2, M 1, L 0) × servings — below 4 blue, 4–8 amber, over 8 red; a day without food stays empty. Caption ‘(n red, n amber out of n days)’. Tooltip (opens upwards, since a busy day is long): the index and band, then one line per food- or drink-bearing record of the diet day in time order — time and meal type, foods and non-alcoholic drinks joined by ·, 🌶 on a meal rated H, and the record’s servings ‘(2.3 인분)’; a drink-only line is dim and shows its amount when its drinks share a unit ‘(1 잔)’. Tap → the CalendarHeatmap pop-up with a legend and the same tooltip. diet.summary returns days: { date: entries[] } (built only for the summary, not the trend). Spiciness stays in the Trend view’s Spicy tab", 1),
  bullet("Treemaps shown one at a time via two toggles — Food/Drink × Ingredients/Items; ingredient cells coloured by level1 group (categoryColors), item cells by a single accent; top-N cap with a 기타 rollup; cell-label font capped at 11px", 1),
  bullet("With whom I eat: toggle between relationship bars (혼자 + categories) and a top-companions list", 1),
  bullet("Uppercase, centred section titles; compact layout (four-box row, single-treemap toggles) tuned to keep the widget near a single widget's height"),
);
C(bold("Trend (converted v4.7)"));
C(
  bullet("Window: grain \u00d7 bucket count, counted back from min(end of the selected filter period, today), the start snapped to a bucket boundary. The period ANCHORS the window rather than setting its span, so the Summary/Trend toggle is no longer disabled in Period mode."),
  bullet("Counts and defaults are Weight's exactly, the option lists IMPORTED from WeightTrendView rather than copied: 14/30/60/90 \u00b7 12/26/52/104 \u00b7 12/24/60/120, defaults 30/26/24, the count resetting to the grain's default on a grain switch. Month \u00d7 24 is the default view."),
  bullet("Eating \u00b7 Caffeine \u00b7 Servings \u00b7 Carbs \u2014 four tabs, each three CssTrendChart lines (Average / Max / Min, the average in the strong colour, max and min lighter). The per-bucket box plot is gone: quartiles were dropped by choice and a box per bucket is unreadable at 120 buckets. A bucket with no qualifying day breaks the line rather than dropping to zero, so a stretch without coffee reads as absent rather than as caffeine at midnight."),
  bullet("Spicy \u2014 a stacked area of absolute day counts, zero-based, band order following the SCALE's own order (not spicy at the bottom, spicy on top) rather than total size, because the level is ordinal and reordering it by frequency would misread. With only explicitly recorded days counted, the years before the field existed total zero and render as a gap."),
  bullet("Relation \u2014 a stacked area of the same 100% mix the bars showed, band order fixed across the window by total size, \ud63c\uc790 neutral. Only the chart type changed."),
  bullet("Composition \u2014 unchanged: StackedBars with the Food/Drink \u00d7 Ingredients/Items toggles and the dynamic 30%-threshold 'others' rollup. Fixing band membership across a long window would change what the tab means, so it stays on the short 3/6/12 count instead."),
  bullet("People \u2014 unchanged: a CssRankFlowChart of the top-7 companions with a client-side Relation multi-select, also on the short count. A rank flow cannot render at 120 buckets."),
  bullet("The short-count tabs share the one grain control and differ only in their count list; each remembers its own count, so moving to Composition and back does not destroy a longer window. The tab state lives in DietWidget rather than in the trend view, because the widget is what fetches and has to know which count list the active tab wants."),
);
C(note("Naming convention (unified v3.5) across the Diet, Drinking, and Interactions trend views: the relation-type 100% stacked tab is Relation; the top-7 individual rank-flow tab is People; the relation multi-select is the Relation filter. Diet and Drinking filter the rank-flow client-side from the per-bucket people map; Interactions filters server-side (committed on close, then re-fetch)."));
C(bold("Filters"));
C(p("The Trend People rank-flow carries a client-side Relation multi-select (re-ranks from the per-bucket people map)."));
C(bold("Notes"));
C(bold("Calendar pop-up — one rule for all filter modes"));
C(p("Expand [rangeStart, rangeEnd] to whole Mon–Sun weeks and dim any day outside the range. Month → 1st to month-end with adjacent-month days dimmed; week → one row; day → that day's full week with only the one day solid; period → a continuous grid. Cell colours: red (any H), amber (M, no H), blue (ate, not spicy), empty (no meal logged). The inline HeatStrip uses the same fillFor() colouring in a single dateless/headerless row."));
C(bold("Colour assignment"));
C(p("Ingredient-group and relationship colours are assigned at runtime by indexing categoryColors(isDark) over the groups present in the data (locale-sorted for stability) — no domain values are hard-coded in the widget, so taxonomy changes flow through automatically. A future option is to return the canonical level1 order from ingredient_master for permanently pinned colours."));
C(bold("Components introduced"));
C(
  bullet("Treemap.tsx — squarified layout, CSS-positioned cells measured by ResizeObserver, top-N cap + neutral 기타 (+N) rollup"),
  bullet("CalendarHeatmap.tsx — CalendarHeatmap (full Mon–Sun grid; the Calendar’s Year view follows its layout but does not import it, since day colouring is deferred) and HeatStrip (compact inline row)"),
  bullet("CssDailyChart (in css-chart-components.tsx) — daily line with average line, zone bands, above-marker value+date tooltip"),
  bullet("CssVerticalBoxPlotChart gained formatY (e.g. HH:MM axis), height, and compact (v3.4 — drops the y-axis and the name legend, labelling max/avg/min directly) so four boxes fit one row"),
);
C(bold("Caffeine cutoff — placement (v3.4)"));
C(p("finishCaffeine is built in the same loop pass that counts drink ingredients (before the food-only cut), not inside the finish-eating block. The finish-eating block runs only for food-bearing records, so computing caffeine there would silently drop coffees taken without food. The check is: any food.drinks[] entry whose ingredients include 커피 or 카페인 → take that record's end time as a candidate for the day's caffeine cutoff."));

// ── 9.3.5 Weight ──────────────────────────────────────────
C(h3("9.3.5 Weight (WBS #54)"));

C(bold("Purpose"));
C(p("Body weight and composition: the distribution of daily weight across the filter period, the average make-up of that weight, and the most recent measurement — so that a stable weight number can be read against the composition changing underneath it."));

C(bold("API / data shape"));
C(p("computeWeightSummary(userId, periodStart, periodEnd, crossActivities) in src/lib/insights/weight.ts, dispatched as metric=weight.summary. Documents carrying body.weight are fetched with the standard $expr + $dateFromParts local-date filter, then collapsed to one record per calendar day by collapseToDays() — repeat readings on the same day are averaged, so a double weigh-in day does not count twice."));
C(p("computeWeightTrend(userId, granularity, buckets, end, crossActivities) is dispatched as metric=weight.trend and responds under the key trend, not summary. Its parameters are granularity (day | week | month), buckets (a count, clamped server-side at 400) and an optional end anchor \u2014 deliberately NOT the shared timeMode / timePeriod pair the other trend metrics use. Both functions share collapseToDays() and buildComposition(), so the two views can never disagree about what a day is worth."));
C(table(["Response field","Meaning"],[
  ["granularity","Echo of the requested bucket size"],
  ["rangeStart / rangeEnd","The resolved span actually returned, after leading-empty trimming. rangeEnd is the END of the last bucket and may legitimately fall in the future \u2014 the widget clamps the displayed value to today rather than making the API lie"],
  ["buckets[]","Oldest to newest. Each is {label, start, end, weight, n, composition}"],
  ["buckets[].weight","Average weight over EVERY day in the bucket; null when the bucket is empty"],
  ["buckets[].n","Days carrying a weight reading"],
  ["buckets[].composition","Composition & {n} averaged over full-triple days ONLY, so the segments always sum exactly to composition.weight; null when the bucket has no InBody day at all"],
],[2600, 6760]));
C(table(["Field","Description"],[
  ["weightBox","{min, max, avg, p25, p75, n} over per-day weight values — period scoped"],
  ["avgComposition","Composition + n — period scoped. When any day in the period carries a full triple the average is taken over those days ONLY, so the three segments always sum exactly to the bar total"],
  ["latest","Composition + date — the most recent measurement overall, NOT period scoped (see Notes)"],
  ["deltaFromAvg","{weight, muscleMass, bodyFat, bodyFatPercent} — latest minus average; the segment deltas are null unless both bars are segmented"],
  ["compositionMax","max(latest.weight, avgComposition.weight) — the shared scale that makes the two bar lengths comparable"],
],[2400,6960]));
C(spacer());
C(p("Composition is {weight, muscleMass, bodyFat, other, bodyFatPercent, musclePct, fatPct, otherPct, hasComposition}. When muscleMass or bodyFat is absent the object is still returned with hasComposition false and weight populated, so the widget always has a bar to draw rather than a hole."));

C(bold("Segment semantics (InBody Dial)"));
C(table(["Source field","Meaning"],[
  ["체중 — weight","Total body weight"],
  ["골격근량 — muscleMass","SKELETAL muscle only. Bone is NOT included — it falls into other. Labelling this segment plain \"Muscle\" would overstate it, since total muscle mass (근육량, which the Dial does not report) is higher"],
  ["체지방량 — bodyFat","Derived in the source sheet as weight × 체지방률, so it is never an independent measurement"],
  ["기타 — other","weight − muscleMass − bodyFat: organs, body water outside skeletal muscle, smooth and cardiac muscle, and bone mineral. Around 34% of body weight — a legitimate, large, fairly stable component, NOT a residual error bucket"],
],[2400,6960]));
C(spacer());

C(bold("Day boundary"));
C(p("Unlike the Drinking and Diet widgets, Weight does NOT apply the 6am assignDrinkingDate rule. Weigh-ins happen in the morning, so a 06:30 reading belongs to its own calendar day; rolling it back would attribute it to the day before."));

C(bold("Summary"));
C(
  bullet("Two columns. Left (25–35% width): WEIGHT (KG) — a single-bucket non-compact CssVerticalBoxPlotChart showing min / p25 / avg / p75 / max for the filter period, with the values printed on the last-bucket labels (v4.1) and P75/P25 available on hover"),
  bullet("Right: BODY COMPOSITION — one titled block holding two horizontal stacked bars, AVERAGE and LATEST (with its date and year), each bar length scaled against compositionMax and each segment carrying its kg and (%) inside"),
  bullet("Between the two bars sits a delta strip — weight and body-fat movement from the period average to the latest reading; a zero delta renders as an em dash rather than disappearing, so the row does not jump as the filter changes"),
  bullet("A single shared legend (Skeletal Muscle / Fat / Other) sits under both bars — the two rows were merged into one block specifically to avoid printing the same legend twice"),
  bullet("Pre-InBody ranges: both bars render as a single un-segmented weight bar labelled \"weight only\", and the legend is suppressed entirely"),
);

C(bold("Trend"));
C(p("One chart, not a set of tabs. The top of a stacked area IS total weight, so weight and composition are the same picture by construction and separating them would have drawn the same data twice. A three-state unit control switches what that one chart is answering:"));
C(table(["Mode","What it draws","Y-axis"],[
  ["Weight","Total line only, no fill \u2014 the default","Zoomed to the data (roughly 63\u201371)"],
  ["kg","Stacked area, muscle / fat / other, with the total line over it","Pinned to zero"],
  ["%","Stacked area normalised to 100, total line hidden","0\u2013100"],
],[1400, 5560, 2400]));
C(p("The kg mode must sit on a zero baseline. The internal stack boundaries fall at roughly 31 (muscle), 46 (+fat) and 70 (+other); a cropped 63\u201371 window pushes every one of them below the floor, leaving a single band covering the whole plot. Zero baseline fixes that but flattens seven years of movement into a near-straight line \u2014 which is exactly what the Weight mode exists to restore. Each mode is honest about a different question, and none of them is a compromise between the two."));
C(
  bullet("Controls are granularity \u00d7 bucket count, not a time span. The span is the product of the two, so an unrenderable combination (Day granularity across seven years) cannot be expressed rather than having to be guarded against"),
  bullet("Bucket counts offered per granularity: Day 14/30/60/90, Week 12/26/52/104, Month 12/24/60/120. Switching granularity resets the count to that granularity's default, since a valid month count is not necessarily a valid day count"),
  bullet("The resolved range is printed above the chart: the control states a count, the header states the span it produced"),
  bullet("Labels are shortened by formatBucketLabels, which expects yyWww / yy.mm / mm-dd, so WeightTrendView converts the API's ISO labels before passing them"),
  bullet("The caption below the chart changes with the mode, so the total-versus-fill distinction is explained only where it applies"),
);

C(bold("Filters"));
C(p("Global filter bar only — no widget-local filter. crossActivities applies to BOTH the period query and the latest-ever lookup, so the two bars never differ in scope along that axis."));
C(p("The Trend view takes crossActivities from the same global filter, but ignores the selected period as a range: granularity \u00d7 buckets IS its span. The period still sets where the window ENDS \u2014 see the anchor rule below \u2014 so selecting a past month moves the whole window back rather than filtering inside it. The Summary/Trend toggle is therefore never disabled on this widget — and since v4.7, not on Diet either, which now anchors its window the same way."));

C(bold("Notes"));
C(bold("Latest is deliberately outside the global filter"));
C(p("weightBox and avgComposition are period scoped; latest is the most recent measurement in the whole dataset. Comparing a past month's average against that same month's final reading answers nothing useful — the comparison people actually want is \"where am I now against how I was then\". findLatestDay() therefore runs its own unbounded query, sorted on start.year/month/day descending, then re-fetches that whole day so repeat readings collapse the same way. When the selected period is the current one, latest falls inside it anyway and nothing changes."));
C(note("Consequence: filtering to a pre-InBody range pairs a weight-only AVERAGE bar with a fully segmented LATEST bar. The segment deltas null out, so nothing breaks, but the two bars look structurally different. Accepted deliberately."));

C(bold("One fat percentage, not two"));
C(p("bodyFatPercent (measured) and fatPct (derived as bodyFat / weight) are identical on any single day, because the sheet derives 체지방량 from 체지방률. They diverge only in the average, where one is a mean of daily ratios and the other a ratio of means — a gap of roughly 0.03 percentage points. avgComposition therefore passes null for bodyFatPercent so that buildComposition derives it, guaranteeing the widget shows ONE fat percentage that agrees with the three segment shares."));

C(bold("The trend anchor is min(end of selected period, today)"));
C(p("Buckets are counted back from an anchor, and the anchor is NOT the last measurement. Anchoring on the newest weigh-in would slide a stale reading to the right-hand edge and hide the fact that nothing has been recorded for a fortnight; anchoring on today makes that gap visible as empty recent buckets, which is the honest picture. But that rule must not override a deliberate period selection: choosing January 2026 should run the chart to 31 January even though the last reading that month was the 20th, and must not run it to today. Taking the earlier of the period end and today satisfies both \u2014 a past period ends where it ends, and the current period still stops at today rather than rendering a fortnight of empty future buckets."));
C(note("buildDateRange returns a UTC instant, so the anchor date is read from its UTC fields. Reading it locally would turn 2026-07-31T23:59:59.999Z into 1 August under BST and shift every bucket boundary by one \u2014 precisely the failure the local-date-field convention exists to prevent."));

C(bold("Empty buckets: trim the leading ones, keep the interior ones"));
C(p("A request for 90 monthly buckets reaches back further than the data goes, and rendering twenty blank buckets before the first weigh-in wastes the width that the real data needs. Leading empties are therefore trimmed server-side. Interior empties are kept and rendered as a break in the line, because a gap inside the data is information \u2014 February and March 2026 carry no readings at all, and interpolating across them would invent weigh-ins that never happened."));

C(bold("Where the total line and the fill separate, that IS the pre-InBody boundary"));
C(p("A bucket's weight averages every day in it; its composition averages only the days carrying a full muscle/fat triple. In a bucket that mixes pre-InBody and post-InBody days the two differ slightly \u2014 April 2020 reports weight 66.0 over 30 days against composition.weight 66.1 over 22 \u2014 so the total line and the top of the fill part company. This is deliberate and must not be reconciled: forcing them to agree would require either dropping weight-only days from the total (throwing away real measurements) or attributing a composition to days that never had one. Buckets with no InBody day at all carry composition null, and the chart simply draws the line across them with no fill beneath."));

C(bold("Pinned segment colours"));
C(p("Muscle / Fat / Other are three fixed semantic segments, so their colours are hard-coded in the widget rather than assigned through barColors / autoColorMap, which exist for dynamic key sets whose membership varies. Orange always means fat. Same rationale as QualityPie in SleepWidget. The values are drawn from the existing palette: primary blue/teal for muscle, the box plot's own average orange for fat, stone/zinc neutral for other."));
C(p("From v4.2 the palette lives in src/app/insights/_widgets/weight-colors.ts rather than inside WeightWidget, because WeightTrendView needs the same three colours and importing them from its own parent would be a circular import. SEG_ORDER is muscle, fat, other \u2014 read left to right in the Summary bars and bottom to top in the Trend stack. Keeping the two identical is deliberate: muscle sits at the bottom of the stack, so it is the only band that loses its base if the axis is ever cropped, and fat and other stay whole."));

C(bold("Measured label fitting"));
C(p("A segment's share is a percentage, but whether its figures fit is a question of pixels. CompositionRow measures its track with a ResizeObserver (the same approach as Treemap.tsx) and shows the kg line only above MIN_KG_PX, adding the (%) line only above MIN_PCT_PX. On a narrow card the Fat segment may therefore show kg alone; the full figures stay available in the segment's title tooltip."));

C(h3("9.3.6 Exercise (WBS #58)"));

C(bold("Purpose"));
C(p("Exercise volume and consistency. The Summary shows the filter period, one block per item, with all-time personal bests printed beside the period figures so a good month can be read against the ceiling rather than in isolation. The Trend (v4.5) shows the routine over a longer window: how often per bucket, which items in which stretches, and how the per-day amounts moved."));

C(bold("API / data shape"));
C(p("computeExerciseSummary(userId, periodStart, periodEnd, crossActivities) in src/lib/insights/exercise.ts, dispatched as metric=exercise.summary. duration.totalSeconds is not read at all. Scope is activity.category === 운동, which excludes the six 걷기 rows filed under 문화/취미 and 육아. The Trend metrics below share the same scope and the same fetch approach from src/lib/insights/exercise-trend.ts."));
C(p("The query is deliberately UNBOUNDED. The personal bests are all-time while everything else is period-scoped, so one fetch of every 운동 record is taken and the period is cut in memory rather than issuing a second query. At roughly 1,210 records that is far cheaper than the round trip it replaces; the approach should be revisited above about 20,000."));
C(note("Consequence: the date filter never reaches MongoDB. Dates are compared as YYYY-MM-DD strings built from start.year/month/day, so this widget needs no $expr + $dateFromParts filter and no UTC boundary can shift a day. It satisfies the Appendix A local-date convention by construction rather than by guard."));
C(table(["Response field","Meaning"],[
  ["dates[]","Every day in the period, ascending. The end is capped at today, so the current month is not scored against days that have not happened yet — the same rule as the Weight widget"],
  ["exerciseDays","Days in the period carrying at least one 운동 record"],
  ["periodDays","Length of dates[]"],
  ["daysPerWeek","exerciseDays ÷ periodDays × 7"],
  ["dayCounts","date → record count. Drives the HeatStrip and the calendar modal"],
  ["items[]","One entry per item present in the period, sorted by days desc, then total desc, then name"],
],[2400,6960]));
C(table(["items[] field","Meaning"],[
  ["item / unit","Item name and its unit. One unit per item is verified in the data; the first non-empty wins if that ever breaks"],
  ["days / daysPerWeek / total","Period-scoped. total sums day totals; loadKg is never added in"],
  ["restPauseCount","Period count of 총 records. The identifier is a misnomer — see Notes"],
  ["boxes","One or two ExerciseBoxStats, or null when the item has fewer than 3 days in the period. Shaped exactly like BoxPlotBucket, so the widget passes it straight to CssVerticalBoxPlotChart"],
  ["daily","Day totals aligned index-for-index to dates[]; null on a day with no record"],
  ["dailySetMax","Biggest straight set per day, aligned the same way. null for the whole item when it would merely repeat daily"],
  ["bestSet / bestDay","All-time {value, date}. bestSet excludes 총 records; bestDay includes them"],
  ["bestSetRestPause","All-time best 총 record. Computed and returned but NOT rendered — see Notes"],
  ["bestLoadKg","All-time heaviest load, or null for the ten items that never carry one"],
],[2400,6960]));
C(spacer());
C(p("A dense daily array aligned to one shared dates[] is used rather than per-item {date, value} pairs, which would repeat the same 31 dates once per item. Ties on any best go to the EARLIEST date — the first time the figure was reached, not the most recent time it was matched."));

C(bold("Summary"));
C(
  bullet("Row 1 — whole period: an exercise-days counter (23/30, with days-per-week beneath) beside a full-width HeatStrip. The whole row is a button opening a CalendarHeatmap modal"),
  bullet("Row 2 onward — a two-column grid of item blocks, most-frequent item first. Each block carries the item name, its days and days-per-week, a one-line list of all-time bests with the month and year each was set, the box plot(s), and the period total"),
  bullet("Each box is drawn as its OWN chart with its own scale, side by side. On a shared scale the day box always sits roughly three times higher than the set box, because a day holds roughly three sets — true, but it squashes both shapes flat. The figures printed on each box are what guard against reading the two as comparable"),
  bullet("Tapping an item block opens a modal holding its daily-total chart and, where it differs, its biggest-set chart. The charts live in a modal because five items in a month is normal, and five inline charts made the card roughly four times taller than every other widget on the page"),
  bullet("Under three days in the period the box plot is suppressed and the raw values are listed as plain text instead — there is no distribution worth drawing"),
);

C(bold("API — exercise.trend and exercise.itemTrend (v4.5)"));
C(p("computeExerciseTrend(userId, start, end, grain, crossActivities) and computeExerciseItemTrend(userId, item, start, end, grain, crossActivities) in src/lib/insights/exercise-trend.ts, dispatched as metric=exercise.trend and metric=exercise.itemTrend. The window is Weight-style: grain (day | week | month) \u00d7 buckets (a count), resolved in the route by counting back from min(end of the selected filter period, today) — the same anchor rule as weight.trend, for the same reasons — landing on a bucket boundary (Monday or the 1st) so the first bucket is whole. The end cap at today means the current partial bucket reports only its elapsed days and is scored fairly. Both metrics reuse the unbounded-fetch, cut-in-memory approach; everything here is period-scoped, but at ~1.2k records one plain fetch stays cheaper than a date-filtered one and keeps the YYYY-MM-DD string discipline."));
C(table(["exercise.trend field","Meaning"],[
  ["grain / buckets[] / bucketDays[]","Echoed grain; bucket start dates ascending; PERIOD days inside each bucket — a bucket straddling the window edge counts only its real days, so activity ratios stay honest"],
  ["frequency[]","Days exercised per bucket, any item"],
  ["groups[]","Items grouped under their activity.name (근육 운동 / 유산소 운동 / 계단 오르기) — the grouping is read from the data, never a hardcoded list. Groups sort by their items' combined days desc; items by totalDays desc. Items with zero days in the window never appear"],
  ["groups[].items[]","{item, unit, totalDays, activeDays[]} — activeDays is days exercised per bucket, aligned to buckets[]"],
],[2800,6560]));
C(table(["exercise.itemTrend field","Meaning"],[
  ["collapsed","True when, within the window, every active day holds exactly one record and none are 총 — the Summary collapse test, period-scoped. The biggest-set series is then null because it would repeat the day total"],
  ["buckets[]","Same bucketing as the main call, but leading emptiness is trimmed by THIS item's data — the modal owes the timeline no alignment, and opening on months of nothing helps nobody"],
  ["dayTotal {value[], load[]}","value = average day total per active day in the bucket, 총 included; null = no active day. load = the day's set loads averaged with nulls as zero (3\u00d750 reps at 10 kg is 150 reps at 10 kg, not 30 kg), then averaged across active days; the whole array is null when the item carries no load at all"],
  ["biggestSet {value[], load[]}","value = average of each day's biggest straight set — max reps, a tie going to the heavier load; 총-only days contribute nothing. load = that chosen set's own load, nulls as zero, averaged the same way"],
],[2800,6560]));
C(spacer());
C(note("Leading empty buckets are trimmed (by any-item activity for the main call); interior empties are kept — a gap inside the window is information, per the standing convention."));

C(bold("Trend"));
C(
  bullet("Controls are grain \u00d7 bucket count, Weight-style, with the SAME options and defaults as the Weight widget — Day 14/30/60/90 (default 30), Week 12/26/52/104 (26), Month 12/24/60/120 (24). Switching grain resets the count to that grain's default, and a resolved-range line above the charts states the span the window produced, clamped to today"),
  bullet("Frequency — days exercised per bucket as a CssTrendChart, y-axis pinned to zero, drawn in band mode and left-padded so each point sits exactly over its timeline column below. Hidden entirely at day grain, where a 0/1 square wave would merely repeat the timeline"),
  bullet("Item timeline — a Gantt-style grid. One row per item under small group headers taken from activity.name; whole row tappable. Each cell is coloured by activeDays \u00f7 bucketDays on a single accent (the Summary's pinned blue/teal) through five opacity zones: \u22645% barely-there, \u226435% seldom, \u226465% so-so, \u226495% routine, >95% treated as 100%. A zone legend sits below; at day grain every filled cell is 100%, so the legend hides too. Hovering a cell shows a two-line tooltip — n/bucketDays days over the bucket name"),
  bullet("Dense windows stay readable: above 16 buckets the charts hide their printed point values (hover shows a value with its bucket name); above 60 buckets the timeline tightens its cell gap from 2px to 1px. Timeline x labels thin on the fixed newest-anchored stride, and every printed label carries its year (26.03 style) — the charts pass compressXLabels false for the same reason"),
  bullet("Tapping a row opens a ModalShell holding the item's bucket-average charts: one chart when collapsed, otherwise Day total and Biggest set stacked, each on its own scale. Where load exists it is drawn by CssTrendChart's right-axis extension — dashed, hollow dots, amber (the palette's existing average colour), its own right-hand axis — resolving the load line deferred at v4.4. A caption states the averaging rule and, for set-based items, the 총 handling in the Summary's public wording (combined-total records)"),
);

C(bold("Filters"));
C(p("Global filter bar plus the ViewToggle in the card header (added v4.5 — the toggle was absent at v4.4 because no Trend view existed). The Summary behaves as before. The Trend takes crossActivities from the global filter but, like Weight, treats the period only as the window's ANCHOR: grain \u00d7 count is its span, and selecting a past period slides the whole window back rather than filtering inside it. The card's loading and error states stay scoped to the Summary because the Trend view owns its own fetches — the main call on every filter, grain or count change, and the per-item call on tap."));

C(bold("Notes"));
C(bold("총 marks a day total with an unknown set split, NOT a rest-pause set"));
C(p("Corrected at v4.4; the code identifiers still carry the old reading. 총 was back-filled onto older records where the day's total survives but the per-set breakdown does not — for example 42 pull-ups logged across more than thirty minutes, certainly several sets, with no record of how many. A 총 record is therefore a day total under another name."));
C(p("The consequences all point the same way and are implemented: 총 records are excluded from the Set box, from dailySetMax and from bestSet, because none of those is a set; they are included in the Day box, in total and in bestDay, because all of those are day figures. bestSetRestPause is computed and returned but deliberately not rendered — a best 총 is a best day under another name, and printing both would report one fact twice."));
C(note("Naming debt: REST_PAUSE, restPauseCount and bestSetRestPause in exercise.ts, and restPauseCount in ExerciseWidget.tsx, are misnomers introduced before the meaning was established. Rename to something like combinedCount / bestCombined when those files are next touched."));

C(bold("Two boxes, collapsing to one"));
C(p("The Set box and the Day box carry different numbers only when a day can hold more than one straight set. When an item has exactly one record per day and no 총 records the two are the same numbers drawn twice, so the server emits a single unlabelled box instead. 턱걸이 and 딥스 normally show two; 걷기, 달리기, 스텝퍼, 요가 and Leg extension show one. 스쿼트 has one record per day but carries 총 records, so its two boxes genuinely differ and it correctly keeps both — the rule handles it without a special case."));
C(p("The same test drives dailySetMax and the bests line: wherever the two figures would coincide, one is printed rather than two identical ones."));

C(bold("Average, not median"));
C(p("CssVerticalBoxPlotChart marks avg, and its tooltip is labelled Avg. Carrying a median in that field would have printed a label contradicting the value, and adding a median marker would have meant patching a component two shipped widgets depend on, for a second centre line that mostly repeats what the IQR box already shows. Reps per set are skewed, so median is the better statistic in theory; the box carries the skew either way."));

C(bold("Presence, not intensity, on the heat strip"));
C(p("dayCounts returns a record count, but the strip and the calendar use a single accent colour for any non-zero day. Shading by count would imply that four 턱걸이 sets is a bigger day than one 걷기 — a ranking across incomparable units that the data cannot support. The count is returned anyway, so graded shading stays available later without an API change."));

C(bold("Units: 층 converted to 분, and the travel-time caveat"));
C(p("계단 오르기 was logged in 층 (floors) on some records and 분 on others. The 층 records were converted to 분 at roughly four floors per minute before the widget was built, leaving exactly one unit per item across the whole dataset. The per-item counts still quoted in older WBS revisions (걷기 74, 스텝퍼 15) predate that pass and are stale."));
C(note("Amount in 분 is actual activity time, which is NOT the same idea as duration — end minus start, including travel. Older 분 records were back-filled from (end − start), so their amounts carry travel time and run slightly high. 분 totals are therefore not strictly comparable across the whole history."));

C(bold("The load line — deferred at v4.4, built at v4.5"));
C(p("The Summary deferred the load line because no component carried two y-axes (CssDualLineChart is hard-wired to session times, CssRestChart to the rest histogram) and load was too sparse for a daily chart to be worth blocking on. The Trend resolved it differently on both counts: the second axis went into CssTrendChart as an optional right-axis series — off by default, so the two shipped widgets using that chart render unchanged — and the Trend's bucket averaging turns sparse daily loads into a line worth drawing. The Summary's daily modal still has no load line; if one is ever wanted there, the natural home remains an optional second series on CssDailyChart."));
C(bold("Trend rendering decisions (v4.5)"));
C(p("The timeline shows one cell per bucket rather than merged bars, because merged bars hide the per-bucket intensity that the zones exist to show. Presence and intensity share one hue — the zone ramp is opacity on the Summary's pinned accent — so the timeline and the heat strip read as the same language. The frequency chart's y-axis is raw days, not percent: raw days are concrete, and the percent framing lives in the zone colours instead. The modal averages per ACTIVE day (11 km per run, not 110 km per month) because intensity, not volume, is the question a trend answers; days off are absent, not zeros."));


// ── 9.3.7 Bowel Movement ─────────────────────────────────────────────────────
C(h3("9.3.7 Bowel Movement (WBS #62)"));
C(bold("Purpose"));
C(p("How often, how regularly and how well the bowel works — frequency, gaps, duration, quality, urgency and pain — condensed into one daily index that can later be set against the causes logged elsewhere (diet timing and servings, caffeine cut-off, spiciness, ingredients, alcohol, exercise). Sleep, Bowel and Weight are the results side of that future analysis."));

C(bold("Data facts (verified v4.9)"));
C(table(["Fact","Value"],[
  ["Scope","activity.category = 생리, activity.name = 대변 — 3,484 records, 2019-06-05 to 2026-09-25, one record per movement"],
  ["amount, quality","Filled on every record from the first day, except two fully empty records (2021-10-25, 2026-03-09)"],
  ["characteristics","Complete from 2019-09-19. Before that only the unusual was noted (복통 수반 from the first week), so 149 empty values in 2019 mean UNKNOWN. One further gap in 2023"],
  ["duration.totalSeconds","Present on every record in every year. Four records are 0 minutes and three exceed 60 minutes (2020-01-20, 2023-03-06, 2023-09-17) — flagged for a sheet check, not corrected"],
  ["Frequency","About 1.3 movements per calendar day; roughly a quarter of days have none. The data cannot tell a real day without from a day not logged"],
  ["Time of day","Two peaks — around 08:00 and 13:00 — with a natural valley at 11:30 and a thin tail after 16:00. The share before 11:30 rose from about half to about three-quarters in 2025–26"],
],[2400,6960]));
C(spacer());

C(bold("The day-score index (settled v4.9, do not relitigate)"));
C(table(["Element","Rule"],[
  ["Movement score","amount score + the sum of its quality scores + the sum of its characteristics scores, from bowel_score. A perfect movement (보통 / 좋음 / 편하게) scores 10"],
  ["Day with movements","The MEAN of the day’s movement scores, plus a frequency penalty: 0 for one or two movements, −2 for the third, −3 for each one after (3 → −2, 4 → −5, 5 → −8). A movement with nothing recorded is left out of the mean"],
  ["Day without","The Nth consecutive empty day scores −1, −3, −5, −7, then −10 for the fifth and every later one. The run is counted across the period start"],
  ["Bad day","Day score below −3 — about 12% of days over all years, mostly real bad movements plus gaps of three days or more"],
  ["Day","The calendar day of start.year / month / day. No early-morning shift"],
  ["Start","Days before 2019-09-19 carry no score, because characteristics were not recorded before then; frequency, gap, duration, amount and quality still count for them"],
],[2200,7160]));
C(spacer());
C(p("Why the mean and not the sum. Hyoje’s first draft summed one or two movements and switched to ‘negatives only, minus 2 per movement’ at three or more. Tested on 2026 it produced a cliff: two perfect movements scored +16 and three perfect movements −6. The mean plus a separate frequency penalty removes the cliff (one, two and three perfect movements now score 10, 10 and 8) and bounds the range: the worst single day moves a month’s average by 0.35 in a typical month and 1.3 at most, against 1.7 under the sum."));
C(p("Why −2 then −3. Plain −2 per extra movement let one loose movement score almost the same as four; plain −3 pushed situational single disasters (바지에, 길에서) out of the worst-day list. Hyoje’s intention is that frequency-driven bad days lead and situational ones do not dominate, so the third movement costs −2 and each later one −3. Verified values: 2021-07-02 (13 movements) −39.5; 2020-07-06 (10) −28.8; 2026-01-14 (8) −20.4; 2023-08-31 (one, 길에서) −13."));
C(p("Averages over 2019-09-19 to 2026-09-25: day score 2.2, 301 bad days of 2,564. By year: 2020 1.6, 2023 2.1, 2024 1.5, 2025 2.0, 2026 3.9 — 2026 is the best year in the log."));

C(bold("API / data shape"));
C(p("metric=bowel.summary → { summary }. src/lib/insights/bowel.ts: computeBowelSummary fetches bowel_score and every 대변 record (unbounded, cut in memory — the exercise.ts trade) and hands them to buildBowelSummary, a pure function holding every rule so it can be run against an export without a database. The period runs to min(period end, YESTERDAY): an unfinished today would read as a gap day. crossActivities is deliberately IGNORED — filtering movements by travel or work context would turn the removed days into gap days and corrupt the score."));
C(p("The payload: dates, periodDays, movementDays, movements, daysPerWeek, lastMovement { date, daysAgo } (all-time, as of today); days[] aligned to dates, each { date, score, movements[] { hour, amount, quality[], characteristics[], minutes, score }, penalty, emptyDay }; dayScore { average, scoredDays, badDays }; perDay, gap and duration, each { average, histogram }, gap also currentGap; quality[], howItWent[] and otherSigns { rows[], movements }; timeOfDay { groups[], peak }."));

C(bold("Summary view"));
C(table(["Block","Content"],[
  ["Header","movement days / period days, per week, movements, and ‘Last: yesterday’ when the period reaches yesterday. No day strip — it would repeat the Day Score line"],
  ["Day score","CssDailyChart, dashed average, a faint red zone below −3; (v4.10) a day with no movement is drawn as a bold × instead of a dot, so empty days read at a glance, and the heading hint says so. The heading carries Avg and the bad-day count, which turns red when above zero. The hover card lists every movement of the day — time, quality, characteristics, amount, minutes, score — plus the frequency penalty, or ‘No movement — 2nd day in a row’"],
  ["Per day · Gap · Duration","Three histograms side by side once the WIDGET is at least @lg (32rem) wide, stacked below that; heading and figure on one line; bars 48px. Per day 0×…6×+ with the average per calendar day. Gap 0d…5d+ on the Drinking rest model — each movement day carries the empty days directly before it, the first movement in the log carries none, the first in a period looks back past the period start. Duration 0–1, 2–3, 4–5, 6–10, 11–20, 21+ minutes, average per movement"],
  ["Quality · How it went · Other signs","Always one row of three. Quality pie: each movement counts ONCE, split ½ or ⅓ across two or three values; counts shown rounded, percentages exact. Colour families give direction — blue normal (좋음, 보통), red loose (무름, 묽음, 설사), amber hard (가늠, 푸석함, 딱딱함, 토끼똥) — and the pie follows that order. How it went pie: 편하게 / 급하게 / 힘들게 / Not recorded, from 2019-09-19 only. Other signs: not mutually exclusive, so a ranked list with count and percentage of movements, never a pie. Legends in two columns when wide"],
  ["Time of day","Seven FIXED groups: Early morning 05:00–06:59, Morning 07:00–08:59, Late morning 09:00–11:29, Lunchtime 11:30–13:29, Afternoon 13:30–16:59, Evening 17:00–21:59, Night 22:00–04:59. The figure is the busiest group. (v4.10) Bar labels are the start time followed by ~ (7:00~), matching the Trend legend"],
],[2400,6960]));
C(spacer());
C(p("Time-of-day groups are fixed, not re-clustered per period. The boundaries were read once from seven years of data (the 11:30 valley is the one natural break) and then refined by Hyoje. Re-clustering per filter would move the boundaries whenever the period changed, so ‘Morning’ would mean different hours in different periods, and a short period has too little data to cluster; fixed groups are also what made the 2025–26 shift visible at all."));

C(bold("Trend view (v4.10)"));
C(p("The Summary’s Day score becomes an unreadable band over long periods (2,500+ daily points); the Trend view is where long periods belong. It uses the shared grain × count window with Weight’s counts and defaults (Month × 24), anchored at min(period end, YESTERDAY) — not today, for the same reason as the Summary: an unfinished day would read as a gap day. Leading buckets before the first movement are dropped, as in Sleep; interior and trailing empty buckets stay."));
C(p("Every bucket IS a Summary. buildBowelTrend calls buildBowelSummary once per bucket over the bucket’s own dates (clamped to the window), so no rule is restated: gaps and the first movement day look back past the bucket start exactly as they look back past a period start, and a Month bucket always equals the Summary for that month. Verified on real data: July 2021 — average −0.4, 7 bad days of 31, worst 2021-07-02 −39.5; January 2026 — average 1.3, 5 bad days, worst 2026-01-14 −20.4; Month × 120 gives 88 buckets from 2019-06. One further run over the whole window picks the Other signs bands, so they are the same in every bucket. About 3.5k records × a few hundred buckets is cheap."));
C(table(["Tab","Content"],[
  ["Score","CssTrendChart: average day score per bucket, dashed zero baseline and the faint red zone below −3 (it only comes into view at Day grain — Week and Month averages rarely go that low). The share of bad days sits on the right axis as a DIM dashed line, with its values in the hover card only. The hover card also notes ‘7 of 31 days bad · worst 07-02 −39.5’ (the worst day is left out at Day grain, where it is the day itself). No score before 2019-09-19, so those buckets are gaps"],
  ["Per day","Percent stacked area 0×…6×+, share of days; 0× is grey, 1× to 6×+ a blue ramp. Average movements per day on the right axis"],
  ["Gap","Percent stacked area 0d…5d+, share of movement days, on the Drinking rest model; amber ramp. Average gap on the right axis"],
  ["Duration","Percent stacked area over the six minute bands, share of timed movements; teal ramp. Average minutes on the right axis"],
  ["Quality","Percent stacked area of all NINE values, each movement counted once and split ½ / ⅓ as in the pie. An ordinal scale from hard to loose, bottom to top: 토끼똥, 딱딱함, 푸석함, 가늠, 좋음, 보통, 무름, 묽음, 설사 — in the Summary pie’s colours. A value not in that list is appended after 설사"],
  ["How it went","Percent stacked area 편하게 / 급하게 / 힘들게 from 2019-09-19, in the pie’s colours. Not recorded is left out of the shares; the hover card counts it"],
  ["Other signs","The one tab that is NOT normalised. Signs are not mutually exclusive, so each band is the % of movements carrying that sign and the stack’s top is signs per 100 movements. The six most common signs over the window plus Other, largest at the bottom. A bucket with movements but no signs is a real zero, drawn on the floor (zeroIsValue), not a gap. Mostly 복통 수반; peaks around a quarter of movements"],
  ["Time of day","Percent stacked area of the seven fixed groups in clock order, early morning at the bottom; a dawn-to-night ramp. Legend entries are start times only (5:00~), matching the Summary histogram"],
],[1800,7560]));
C(spacer());
C(p("Stacked tabs are percent, not counts, so buckets of different lengths compare. Scales keep their own order bottom to top; only Other signs, which has no order, runs by size. Average lines over the bands take the value ink (stone-800 / zinc-100) rather than a band colour."));
C(p("API: metric=bowel.trend&grain=&buckets= → { grain, windowStart, windowEnd, perDayLabels, gapLabels, durationLabels, qualityOrder, signKeys, timeGroups, buckets[] }. Each bucket: label, start, end (last day counted), daysInBucket, movementDays, movements; score { average, scoredDays, badDays, badShare, worst { date, score } }; perDay { average, counts }; gap { average, counts }; duration { average, counts, counted }; quality (value → share %); qualityCount; howItWent (value → movements, incl. Not recorded); otherSigns { movements, pct }; timeOfDay (group key → movements). Per bucket, perDay.counts sum to daysInBucket and gap.counts to movementDays (except the very first movement in the log)."));

// ── 9.3.8 Journeys ──────────────────────────────────────────────────────────
C(h3("9.3.8 Journeys — 이동 (WBS #63)"));
C(bold("Purpose"));
C(p("Whether the effort of logging every trip pays off: how much of life goes on travel, what for, by what, with whom, when he gets home, and what the commute looks like. Named Journeys rather than Transport: the widget counts trips and their purpose, not vehicles, and Travel is kept for the future trips widget."));

C(bold("Scope and journeys"));
C(p("Only activity.category = 이동. Rows elsewhere that borrow the transport fields (이사, 등산 / 하산, 가족 기록 …) are notes, not travel. Consecutive legs are joined into one journey by src/lib/insights/transport-journeys.ts when ALL hold:"));
C(
  bullet("the gap between them is 0–30 minutes, measured on true instants so time zones are safe (Hyoje’s threshold; 15 was too tight for real transfers)"),
  bullet("the first leg’s To equals the next leg’s From"),
  bullet("both legs have the same purpose"),
  bullet("the first leg does not end at 집 — arriving home always ends a journey"),
);
C(p("ReturnType is logged only on the leg that arrives at 집, which is always a journey’s last leg; the journey takes it from there. Checked on all history: 8,297 legs → 6,993 journeys, every 귀가 journey ending at 집 has its ReturnType. Flights (method 비행기) are removed BEFORE joining and reported as their own line, so one long-haul flight cannot swamp the averages. A journey belongs to its local start date, except that a start before 06:00 belongs to the previous day (the Sleep rule); weekday / weekend is decided on that day. The period runs to min(period end, yesterday)."));

C(bold("Rules"));
C(table(["Item","Rule"],[
  ["Workplace","Any final destination of 3+ 출근 journeys, all-time, never 집. Includes places he commutes to that are not offices (정문 주차타워, 미래기술캠퍼스)"],
  ["출근 (commute out)","The FIRST 출근 journey of each day, unless it starts at a workplace or ends at 집. Later 출근 journeys that day are moves between workplaces (회사 → 2단지) — even when they pass through 집 to drop the car — and are left out. Verified on 2025-03-21 and 2024-10-02"],
  ["퇴근 (commute back)","근무 후 귀가: the journey itself, first start → last end, transfer waits included. 퇴근길 식사 / 볼일 후 귀가: leaving work → reaching 집, travel time = the SUM OF THE LEGS, so time at the stop never counts. Both legs are logged with purpose 귀가 (식음 is for 회식 and 친목), so a stop under 30 min joins them into one journey — summing legs covers that case too. When the stop leg is a separate journey, the journey before it must start at a workplace, end where this one starts, and lie within 6 hours. A 퇴근길 journey that itself starts at a workplace (a minor stop not split out) is an ordinary 퇴근. A 근무 후 귀가 journey that starts elsewhere (e.g. a restaurant after a late meeting) is counted as it is — Hyoje’s decision: fix the logging, not the logic"],
  ["Getting home (귀가 시간)","Arrival at 집 of 귀가 journeys. From work = 근무 후 / 퇴근길 식사 / 퇴근길 볼일; After work dinner = 업무회식 후 귀가; After dinner with friends = 친목모임 후 귀가. Journeys whose cross-activity is 골프 are excluded from the two dinner groups (tee times make those arrivals early). All = the three groups together"],
  ["Clock averages","Evening times (퇴근, getting home) use the 6 am rule: 01:10 counts as 25:10. 출근 times do not"],
  ["With whom","people[].target per journey (all legs, distinct by name, 등 ignored). A journey’s relationship is its dominant people category; Alone = no people"],
  ["Distance","(v4.13) Straight line between From and To. Each end is resolved to its real name (favorite_place), then looked up in place_coord; a leg has a distance only when both ends have a point, a journey only when every leg does. kmCoverage = share of journeys with a distance, shown as ‘N% known’. When any distance exists the Overview Share by switch gains Distance"],
  ["Speed check","(v4.13) A leg whose straight line means travelling faster than its method allows — 도보 15 km/h, 기차 350, 비행기 1,100, every other method 150 — almost always has a wrong point at one end, so it is treated as having NO distance. Legs under 2 km are never flagged (a point a few hundred metres off makes a two-minute walk look fast); durations count as at least one minute. checks.tooFastLegs counts them and checks.tooFast lists the place pairs, all history, most frequent first — the to-do list for correcting the sheet"],
],[2200,7160]));
C(spacer());

C(bold("API / data shape"));
C(p("metric=transport.summary → { summary }. src/lib/insights/transport.ts: computeTransportSummary fetches every 이동 row and favorite_place (unbounded, cut in memory — workplaces and the 퇴근 stop rule need history) and hands them to the pure buildTransportSummary. crossActivities filters journeys by the last leg’s cross-activity. The payload holds period { from, to }, blocks { all, weekday, weekend } — all three sent at once so the day switch never refetches — and checks { workplaces, betweenWorkplaces, stopTripsMatched, stopTripsUnmatched, favoritePlaces, places (rows in place_coord), placesWithoutPoint (top 100 in the period), tooFastLegs, tooFast (top 30 pairs, all time) } for verification and for the correction routine (§12.7). place_coord is fetched alongside (v4.13) and passed to buildTransportSummary as an optional last argument. Each block: days; overview (journeys, legs, minutes, km, kmCoverage, perDay, perWeek); byPurpose (per journey) and byMethod (per LEG) as { key, count, minutes, km }; withWhom { alone, byCategory, people top 15 }; commute { out, back } each with count, avgDepart, avgArrive, avgDurationMin, avgKm, places, combos (top 5 method sequences); comingHome [All + three groups] with count, avgArrive and box { min, p25, avg, p75, max }; map (v4.13) { places top 100 by arrivals as { name, arrivals, lat, lng, home }, routes top 150 by journeys as { from, to, count, a, b } with a / b = [lat, lng] or null, arrivals, arrivalsWithPoint, missing = every arrival place without a point }; flights { count, minutes, km }. Display names resolve 집 / 회사 / 사이트 through favorite_place."));
C(p("(v4.14) transport.ts is split in two. prepareTransport does everything that needs all of history ONCE — legs, journeys, display names, distances and the speed check, workplaces, 퇴근 trips and each day’s first commute — and a period is then only a cut (cutPeriod → blocksFor, one block per day kind). buildTransportSummary is prepare + one cut, so its output is unchanged. Additions: commute sides carry kmCoverage (share of trips with a distance); withWhom.people entries carry categories (journeys per relation) and category is now the MOST FREQUENT relation rather than the first logged — a colleague can be 업무 one day and 친목 another."));
C(p("metric=transport.trend&grain=&buckets= → { grain, windowStart, windowEnd, kmMinCoverage (0.5), gettingHomeGroups, buckets[] }, default Month × 24, window anchored at min(period end, YESTERDAY) as for Bowel. src/lib/insights/transport-trend.ts: computeTransportTrend fetches as the Summary does; the pure buildTransportTrend prepares once and cuts once per bucket, without the map (costly and unused). Each bucket { label, start, end, blocks { all, weekday, weekend } } — all three sent so the day switch never refetches — and each block holds days, journeys, minutes, km, kmCoverage, perDay, purpose and method (per key: count, minutes, km), commute { out, back } (count, depart, arrive, durationMin, km, kmCoverage), gettingHome per group (count, earliest, average, latest — the box’s min / avg / max), alone, and people = EVERYONE in the bucket with { name, count, categories }, busiest first, so the Relation filter re-ranks honestly. Real data, Month × 120: about 450 KB; logging starts in 19.06; distance known for 59–77% of journeys each year, only 19.07 and 24.08 under half."));

C(bold("Summary view"));
C(table(["Area","Content"],[
  ["Header","Summary / Trend toggle in the card header (live from v4.14). Tab pills on the left in the Trend-view style (Overview · Commute · Getting home · Places); All · Wkday · Wkend switch on the right, applying to every tab and shared with the Trend view; then ‘N days · N journeys’"],
  ["Overview","Wide card (container ≥ 36rem): Journeys / Time / Distance per day stacked on the left with ‘/ week’ beneath, and the Count / Time switch at the bottom of that column; on the right a 2 × 2 (from 24rem) of By purpose, By method and With whom pies plus Most often with. Pies show EVERY category, no Other; legends in two columns with the % and the selected measure. Most often with: bars in the person’s relationship colour from the With whom pie (the person’s most frequent relation, v4.14), ranked and sized by the selected measure; rows packed tight (2 px apart, tight line height, v4.14) as a list rather than separate blocks. Flights line at the bottom"],
  ["Commute","출근 / 퇴근 switch; headline row Leave · Arrive · Takes · Distance with the trip count. Then 2 : 1 — a time strip (All, then the top 5 method combinations as ‘운전 (11)’: a bar from average leave to average arrive on a shared clock axis with light full-height hour lines, travel time on the right) beside Commuted to / Left from (top 5 bars)"],
  ["Getting home","Diet Summary style: four columns — All, From work, After work dinner, After dinner with friends — each titled with its count, a compact box plot whose whiskers are the TRUE earliest and latest arrival (extremes stay visible; height fixed). ‘+00:40’ marks past midnight"],
  ["Places","(v4.13) The map (below), a grey line ‘Showing N of M arrivals — K at places without a point’ whose count opens a pop-up listing those places with their arrivals and a Copy names button (one name per line, for the PlaceCoord Name column), then the top 10 places and top 10 routes side by side at 4 : 6 (routes are longer): name takes the row, a short fixed bar, the number. Stacked on a narrow card"],
],[1800,7560]));
C(spacer());
C(p("Chart rule settled here and applying to new work: a PIE for a fixed, mutually exclusive set of categories; BARS for open lists (top N of many) and for comparing similar sizes."));

C(bold("Places map (v4.13)"));
C(table(["Item","Rule"],[
  ["Base map","Google Maps JavaScript API (Hyoje chose it over a free OpenStreetMap base). Points of interest and transit icons hidden; a night style in dark mode. 20rem tall, full card width"],
  ["Places","Dots whose AREA grows with arrivals (6–28 px), so twice the visits looks twice as big; homes (favorite_place names of 집) dark, the rest in the accent colour; smaller dots on top. The 5 busiest places carry a permanent label; every dot shows ‘name · N arrivals’ on hover"],
  ["Routes","Straight lines, A→B and B→A drawn as one line with the counts added; width 1–8 px by journeys, semi-transparent so overlaps build up. Self-routes and routes with an end lacking a point are not drawn. Flights are not drawn"],
  ["Interaction","Click a dot: its routes stay strong, the rest fade, and a line under the map reads ‘name · N arrivals · N routes’. Click empty map to reset. gestureHandling ‘cooperative’: the wheel scrolls the page, Ctrl + wheel zooms, two fingers on a phone"],
  ["Start view","The busiest place and every place within 50 km of it — the daily area. Replaced the first rule (smallest set holding 90% of arrivals), which zoomed out to all of Britain on a short period because a few far trips fell inside the 90%. Far places stay drawn; zoom out to see them"],
  ["Implementation","JourneyMap.tsx loads the API once per page with a script tag (no package). Lines are Polylines; dots and labels are ONE custom OverlayView of plain DOM elements, so no Map ID and no deprecated Marker class. React renders nothing inside the map div — Google replaces its children, and a React child there threw ‘removeChild … not a child’; the loading note is a sibling laid over it. Without the key the tab shows a one-line note and the lists still work"],
],[2000,7360]));
C(spacer());

C(bold("Trend view (v4.14)"));
C(p("Every bucket is a Journeys Summary over its own dates, so every rule above carries over unchanged. JourneysTrendView.tsx only draws. Buckets before the first one with any journey are dropped, so Month × 120 starts where logging does (19.06). There is NO minimum count: one commute is a real band and one arrival a real point (earliest = average = latest); an empty bucket is a gap, and every line stops at it (breakOnNull). Every hover card says how many journeys, commutes or arrivals stand behind the point."));
C(table(["Area","Content"],[
  ["Layout","Row 1: tab pills (Per day · Mix · Commute · Getting home · People) on the left, All · Wkday · Wkend on the right. Row 2: the tab’s own switches on the left, Day / Week / Month × count on the right. Row 3: the resolved date range. Purpose and Method share one Mix pill to keep the pill count down (Hyoje). The tab, its switches and the day kind are kept by the widget, so they survive Summary ⇄ Trend"],
  ["Per day","Count / Time / Distance switch (Distance only when any distance exists). One line: journeys, travel time or km per day. In Distance mode a faint dashed ‘% known’ line on the right axis; a bucket under 50% known shows no km point (Hyoje agreed the 50% cut-off). Flights are left out, as in the Summary"],
  ["Mix","Purpose / Method × Count / Time / Distance. A percent stacked area showing EVERY category; the largest over the whole range at the bottom, coloured in rank order as the Summary pies are. Method is per leg. With 11 purposes and a 10-colour palette, the 11th repeats the first colour — the same limit as the pies"],
  ["Commute","출근 / 퇴근 switch (퇴근 by default). The Sleep Session chart (CssDualLineChart): a band from average leaving time to average arrival, with the average travel time dashed on the right axis, named Leave / Arrive / Takes. For 퇴근길 식사 / 볼일 the time is the sum of the legs, so it can be shorter than the band — the Sleep split-night point, said in the note. Below it, Distance: average km per commute whose distance is known, with the faint ‘% known’ line and the 50% rule"],
  ["Getting home","All / From work / Work dinner / Friends (short labels so the switch fits; the full name is in the note). Diet-Servings style: three CssTrendChart lines — Latest, Average (the strong colour) and Earliest — with quartiles dropped. The hover card and legend list Latest · Average · Earliest, top to bottom like the lines (Hyoje). 6 am rule: 01:10 reads +01:10. Golf left out of the dinner groups"],
  ["People","Diet’s People chart: a CssRankFlowChart of the top 7 companions per bucket by journeys, on the short count (3 / 6 / 12) because a rank flow cannot render at 120 buckets. Relation filter (MultiSelectDropdown + useLiveFilter, as in Diet): a person counts only their journeys in the chosen relations, then everyone is re-ranked; the relation list covers all three day kinds, so switching Wkday / Wkend keeps the selection. Journeys alone are left out"],
],[1800,7560]));
C(spacer());
C(p("Considered and not built: Places has no Trend (a map over time does not read as a chart). Markers for the 2020 role change and the move to the UK across Month charts are on hold (Hyoje)."));

C(bold("Notes"));
C(
  bullet("(v4.13) Geocoding results: 1,801 distinct names after favorite_place resolution; names used 3+ times are 449 and cover ~76% of legs (2+ = 1,291 names, 94%). The OpenStreetMap trial on those found or nearly found ~45% of Korean names and most UK ones; small Korean restaurants and clinics are the gap. Hyoje then corrected 252 points by hand. First result: Distance known for 80% of journeys in the month to 13 Oct, 18.4 km / day straight-line; only 4 place pairs failed the speed check over all history. Correction is an ongoing job (§12.7)"),
  bullet("Six legs on 2026-01-23 and 2026-03-07 resolve 집 to no home: the move from Korea to the UK, when there was no 집 — intended, and those legs simply have no distance"),
  bullet("Method comes from the Method field (10 clean values), not Place (306 values: bus numbers, other people’s cars). Place is extra detail; rows naming several modes are < 1%. 자전거 is logged as 도보 and the dominant mode of a combined leg is used on purpose"),
  bullet("Usage per car (내차 via favorite_place) — wanted, not a priority"),
  bullet("(v4.14) The speed check described above was written for v4.13 but lost before the push, so v4.13 ran without it and checks.tooFast did not exist in the deployed code. Found while building the Trend view, because the pushed transport.ts had none of it; restored in v4.14 to the same rule. First result: 3 legs flagged over all history, all at 라비에벨 (its point is the likely fault). tooFast entries are { from, to, legs, maxKmh }"),
);
C(spacer());

C(new Paragraph({ children: [new TextRun({ text: "Part IV · Operations", bold: true, size: 28 })], spacing: { before: 280, after: 140 } }));


// ===== 10. MIGRATION (merged from old §6 Transformation + §11 Migration) =====
C(h3("9.3.9 Daily Strips and the Calendar Pop-up (v4.21)"));
C(p("HeatStrip (one row, one cell per day) and CalendarHeatmap (Mon–Sun grid in a pop-up) in src/app/insights/_components/charts/CalendarHeatmap.tsx are shared by Sleep (strips only), Exercise, Diet and Drinking. Each widget supplies the colour per day (fillFor) and the tooltip (tooltipFor)."));
C(
  bullet("Whole period, future days marked: the four widgets’ strips and calendars cover the whole filter period. Days from today on (futureFrom = localToday(), the viewer’s own date) are drawn much fainter with no border and say ‘not yet’; today counts as future because its data arrives with the next day’s migration. Before v4.21 Diet and Sleep drew future days as ordinary empty days, Exercise stopped at today and Drinking at yesterday. Counters beside the strips (e.g. 8 / 31d) are unchanged"),
  bullet("Months in the calendar: the 1st of each month and the first day shown read e.g. ‘Oct 1’ in bold; a grey line runs along each month boundary — above the new month’s cells whose cell above is the old month, and on the left of a 1st that falls mid-week — so it steps where a month starts mid-week. The line is drawn in the 4 px gap and joins between cells"),
  bullet("Three-band colours (src/app/insights/_lib/day-bands.ts): bandFill (blue / amber / red, light and dark — the old Spicy colours) and bandOf(value, lowBelow, midUpTo); Diet uses 4 / 8 on the carbs index, Drinking 4 / 10 on drinks"),
);
C(spacer());

C(h1("10. Migration"));
C(p("Everything that lifts the Google Sheets data into MongoDB. This whole section is transitional: once the Phase 5 data-entry feature lands, entries are created natively and the field-mapping and migration machinery here retire together. Durable derivations (e.g. duration.totalSeconds) live with the schema in Section 5, not here."));
C(h2("10.1 Field Mapping"));
C(p("How each source cell becomes a document field. These rules run inside the migration tool only."));
C(h3("10.1.1 Multi-value Field Parsing"));
C(p("Comma-separated values across corresponding columns are zipped into arrays. Applies to: purchase, drinks, foods, alcohols, exercise."));
C(p("Example — purchase columns:"));
C(
  bullet("구매항목: \"서랍장,현관 의자,욕실 선반,휴지통\""),
  bullet("량: \"2,1,1,1\""),
  bullet("단위: \"개,개,개,개\""),
);
C(h3("10.1.2 Plus-sign Concatenation Rule"));
C(p("Items containing a plus sign (e.g. \"와인+사케\") are split into separate array entries at migration time via zipMultiValueWithPlusSplit(). The amount is divided evenly across all split items. purchase[].item is explicitly excluded from this treatment. MongoDB never contains + in any item fields."));
C(h3("10.1.3 People Field Parsing"));
C(p("The people fields use pipe (|) as a group separator and comma (,) as a value separator within each group. Each group is one method/category/target combination. \"등\" is filtered out from target lists."));
C(p("Example:"));
C(
  bullet("수단 (method): \"대면|영상\""),
  bullet("성격 (category): \"가족|생활\""),
  bullet("대상 (targets): \"민아,윤지|Mariana,아버지\""),
  bullet("Result: two people documents — (대면, 가족, 민아), (대면, 가족, 윤지) and (영상, 생활, Mariana), (영상, 생활, 아버지)"),
);
C(h3("10.1.4 Other Parsing Rules"));
C(
  bullet("Numeric fields: remove thousand-separator commas before parsing (e.g. \"1,500,000\" → 1500000)"),
  bullet("bodyFatPercent: stored as a PERCENT (21.265 = 21.3%). Corrected in v4.1 — earlier versions documented a decimal (0.207); live data shows the percent form. Consumers should treat a value under 1 as a decimal and multiply by 100, otherwise use it as-is."),
  bullet("allDay flag: true when both start and end hour fields are empty"),
  bullet("H/M/L values (carbs, fat, spiciness): stored as-is as strings"),
  bullet("Null/empty strings: parseString() returns null for empty, #N/A, or #-prefixed values"),
  bullet("timezoneOffset: parseNumber, NEVER parseInteger \u2014 half-hour and quarter-hour zones are real (IST 5.5, Nepal 5.75). Corrected v4.8."),
  bullet("datetime: built with Date.UTC so the value is the naive local wall clock, independent of where the migration runs. new Date(y,m,d,...) reads the machine\u2019s zone and was the v4.8 bug \u2014 see \u00a75.3."),
  bullet("(v4.9) bowel: amount via parseBowelValue, quality and characteristics via parseBowelList — parsePlusList splits on ‘+’, trims and drops empties, returning undefined for an empty cell so nothing is stored. Every value must exist in bowel_score for its field; loadBowelVocabulary(userId) is awaited once at migration start next to loadValidLevel2, and an unknown value throws BowelValidationError (field, value, raw cell). As with ingredients, the row is refused, and (v4.19) one refused row stops the whole migration before anything is deleted (§11.2)."),
);
C(h3("10.1.5 Google Sheets Column Layout"));
C(p("Two insertions shape the current layout. In v3.0 a new column AO (spiciness) was inserted between AN (fat) and the previous AO (drink item), shifting every column after it by one. In v4.3 two new columns BU (부하) and BV (방식) were inserted after BT (운동단위), shifting every column after them by two. The total is now 86 columns. The migration script fetch range is A:CI — A:CH would be exact, and A:CI keeps one spare column."));
C(table(["Column","0-based Index","Field"],[
  ["A–AL","0–37","activity category through food.type (unchanged)"],
  ["AM","38","food.carbs"],
  ["AN","39","food.fat"],
  ["AO (NEW v3.0)","40","food.spiciness"],
  ["AP","41","food.drinks[].item (was col 40)"],
  ["AQ","42","food.drinks[].amount (was col 41)"],
  ["AR","43","food.drinks[].unit (was col 42)"],
  ["AS","44","food.drinks[].note (was col 43)"],
  ["AT","45","food.foods[].item (was col 44)"],
  ["AU","46","food.foods[].amount (was col 45)"],
  ["AV","47","food.foods[].unit (was col 46)"],
  ["AW","48","food.foods[].note (was col 47)"],
  ["AX","49","food.alcohols[].item (was col 48)"],
  ["AY","50","food.alcohols[].amount (was col 49)"],
  ["AZ","51","food.alcohols[].unit (was col 50)"],
  ["BA","52","food.alcohols[].note (was col 51)"],
  ["BB","53","people[].method (was col 52)"],
  ["BC","54","people[].category (was col 53)"],
  ["BD","55","people[].target (was col 54)"],
  ["BE","56","transport.from (was col 55)"],
  ["BF","57","transport.to (was col 56)"],
  ["BG","58","transport.purpose (was col 57)"],
  ["BH","59","transport.method (was col 58)"],
  ["BI","60","transport.returnType (was col 59)"],
  ["BJ","61","bowel.amount (was col 60)"],
  ["BK","62","bowel.quality (was col 61)"],
  ["BL","63","bowel.characteristics (was col 62)"],
  ["BM","64","body.weight (was col 63)"],
  ["BN","65","body.muscleMass (was col 64)"],
  ["BO","66","body.bodyFat (was col 65)"],
  ["BP","67","body.bodyFatPercent (was col 66)"],
  ["BQ","68","sleep.quality (was col 67)"],
  ["BR","69","exercise[].item (was col 68)"],
  ["BS","70","exercise[].amount (was col 69)"],
  ["BT","71","exercise[].unit (was col 70)"],
  ["BU (NEW v4.3)","72","exercise[].loadKg"],
  ["BV (NEW v4.3)","73","exercise[].setStyle"],
  ["BW","74","reading.title (was col 72)"],
  ["BX","75","movie.title (was col 73)"],
  ["BY","76","golf.score (was col 74)"],
  ["BZ","77","golf.approach (was col 75)"],
  ["CA","78","golf.putts (was col 76)"],
  ["CB","79","income.gross (was col 77)"],
  ["CC","80","income.net (was col 78)"],
  ["CD","81","travel.city (was col 79)"],
  ["CE","82","travel.theme (was col 80)"],
  ["CF","83","notes (was col 81)"],
  ["CG","84","sync.status (was col 82)"],
  ["CH","85","sync.eventId (was col 83)"],
],[2200,2200,4960]));
C(note("Two numbering systems are in use and they differ by one. The index column above is 0-based, as used by rowToDocument.ts. Google Apps Script getRange() is 1-based, so CG is column number 85 and CH is column number 86. See Section 13 for the sync script that writes to those two columns."));
C(bold("Source of each column (survey, v4.16)"));
C(p("Read from the Active sheet’s current records and presets with scripts/survey-sheets.ts. The year tabs hold the same columns as plain values. The database stores every column below as a value except V–Z, so the nightly export (Phase 5) writes stored values and computes only the duration."));
C(table(["Columns","In the Active sheet","Reads","Database"],[
  ["A","Formula: category of the activity in B","Activity A:B","activity.category"],
  ["B","Typed, no dropdown (an unknown activity shows #N/A in A)","—","activity.name"],
  ["F","Typed, dropdown","Activity C (8 values)","activity.crossActivity (default 평시)"],
  ["G","Formula: 타인 / 함께 / 혼자 from people method in BB","—","activity.relationship"],
  ["H","Typed, no dropdown","—","start.timezone"],
  ["L, S","Formula: weekday from the date","—","(v4.24) Not read: start / end.weekday are calculated from the date"],
  ["M, T","Typed, or a formula copying the start time or the previous end time","—","start / end.hour"],
  ["N, U","Formula: offset of the zone in H / O","TimeDiff A:B","start / end.timezoneOffset (fractions kept: IST 5.5)"],
  ["O–R","Formula copying the start zone and date; typed over when the end differs","—","end.timezone / year / month / day"],
  ["V–Z","Formula: duration as d, h, m, s and a ‘1h 30m’ text","—","Not read; duration.totalSeconds is computed by the migration"],
  ["AD, AE","Either one typed, the other a formula through the exchange rate","TimeDiff A:B (currencies)","cost.amountKRW, cost.amountForeign — both stored, so the server never needs the rates"],
  ["AG","Typed, no dropdown","—","cost.categoryDetail"],
  ["AH","Formula (sometimes typed): category of the detail in AG","Cost A:B","cost.category"],
  ["AL","Typed, dropdown","Activity G","food.type"],
  ["AM, AN, AO","Typed, dropdown (H / M / L)","Activity E — spiciness uses the nutrient-level list too","food.carbs / fat / spiciness"],
  ["BB, BC","Typed, dropdown","Activity M, Activity N","people[].method / category"],
  ["BG, BH, BI","Typed, dropdown","Activity I, J, K","transport.purpose / method / returnType"],
  ["BO","Formula: weight × body-fat %","—","body.bodyFat"],
  ["D","Typed; one fuel-economy formula (km/l) in a preset","—","activity.additionalInfo"],
  ["All others","Typed","—","As in the table above"],
],[1500,3300,2200,2360]));
C(note("(v4.16) Each dropdown reads a FIXED range with one spare row (C2:C10 holds 8 values, for example), so adding a second new value needs the range widened. Columns with no dropdown — activity, time zones, cost detail, bowel values, alcohol items — are checked only by the migration (bowel, ingredients) or by the #N/A formula (activity). Future uses the same formulas as Active; some History rows keep older, wider dropdown ranges."));
C(spacer());
C(h3("10.1.6 Food Ingredient Parsing"));
C(p("Food items in column AT may carry an inline ingredient list in parentheses, using the pipe (|) separator inside the parentheses. This is parsed at migration time by parseFoodIngredients() in transform.ts, which runs AFTER the comma-split and plus-split steps, on each individual food token."));
C(bold("Parsing rules"));
C(table(["Source token","Parsed item","Parsed ingredients"],[
  ["바나나(단 과일)","바나나","[\"단 과일\"]"],
  ["샌드위치(가공육|치즈|잎 채소)","샌드위치","[\"가공육\",\"치즈\",\"잎 채소\"]"],
  ["밥 (no parentheses)","밥","[\"Not Defined\"]"],
  ["밥() (empty parentheses)","밥","[\"Not Defined\"]"],
],[3200,2000,4160]));
C(spacer());
C(p("A composite cell such as \"밥(쌀)+계란(계란)+스팸(가공육)+꼬리곰탕(고기 국물)+양상추(잎 채소)\" is first split on + into five tokens (amount divided evenly), then each token is parsed for its own parenthesis ingredients."));
C(bold("Validation and row-skip rule"));
C(p("Each ingredient inside the parentheses is validated against the level2 vocabulary loaded from ingredient_master (see Section 6.7). If any value is not a valid level2 term, parseFoodIngredients() throws IngredientValidationError. The per-row try/catch in migrate.ts catches it, skips the entire row, and logs the offending value and row number. The user then corrects the source row (or adds the missing taxonomy term) and re-migrates."));
C(bold("Vocabulary loading — single source of truth"));
C(p("VALID_LEVEL2 is NOT hard-coded. loadValidLevel2(userId) is awaited once at migration start (after Mongo connection and index sync, before any sheet is migrated). It reads all level2 values from ingredient_master and caches them, plus the \"Not Defined\" sentinel. parseFoodIngredients() is synchronous and reads this cache; it throws if called before the vocabulary is loaded (fail-fast). Because the vocabulary comes from ingredient_master, adding a level2 value requires only: add it on /admin/ingredient (and the Ingredient tab) → re-run the migration. No code change. (v4.19) A refused row now stops the whole run (§11.2)."));
C(bold("Scope"));
C(p("As of v3.1 this parsing applied only to food.foods[]. As of v3.2 the same parser is also applied to food.drinks[] (see Section 6.7). food.alcohols[] is the only food sub-array that is NOT parsed for ingredients."));

// ===== 6.7 DRINK INGREDIENT PARSING =====
C(h3("10.1.7 Drink Ingredient Parsing"));
C(p("Drink items in column AP may carry the same inline parenthesis ingredient notation as food items, e.g. 라떼(커피|우유). The generic parseFoodIngredients() function (Section 6.6) is reused unchanged — in rowToDocument.ts the food.drinks array is post-processed with the same .map() that food.foods uses, stripping the parentheses from the item name and populating food.drinks[].ingredients with the validated level2 values."));
C(p("Key points specific to drinks:"));
C(
  bullet("The existing drink note tag (커피 / 차 / blank in column AS) is preserved — ingredients are added alongside it, not in place of it."),
  bullet("Validation uses the same VALID_LEVEL2 vocabulary loaded from ingredient_master, which in v3.2 includes the new 음료 and 당류 level2 values (see Section 6.7)."),
  bullet("A drink item with no parentheses becomes [\"Not Defined\"] and is repaired by scripts/fill-historical-drinks.ts (278 reviewed drink entries, with 아이스/핫 normalisation and a substring fallback)."),
  bullet("food.alcohols[] is still NOT parsed — alcohols keep the plain schema with no ingredients field."),
);
C(bold("Example drink mappings"));
C(table(["Drink item","ingredients"],[
  ["아메리카노","[\"커피\"]"],
  ["라떼","[\"커피\",\"우유\"]"],
  ["디카페인 아이스라떼","[\"디카페인 커피\",\"우유\"]"],
  ["콜라","[\"탄산\",\"설탕\"]"],
  ["제로콜라","[\"탄산\",\"기타 소스\"]"],
  ["식혜","[\"쌀\",\"설탕\"]"],
  ["두유","[\"콩류\"]"],
  ["보이차","[\"보이차\"]"],
],[3000,6360]));
C(spacer());
C(h2("10.2 Strategy"));
C(p("How a migration run is executed and re-run safely."));
C(h3("10.2.1 Overview"));
C(p("Migration covers the two archive sheets only: ~2025 and 2026. Active, History, and Future sheets are out of scope until Phase 5. Re-migration uses delete-all + re-insert — Log.deleteMany({ userId }) then bulk insert. No deduplication check required."));
C(p("This strategy was chosen because:"));
C(
  bullet("The same activity can legitimately occur multiple times within the same minute"),
  bullet("Row numbers in Google Sheets are not stable (rows are inserted, deleted, and moved regularly)"),
  bullet("Active/History/Future sheets are managed separately in Google Sheets until Phase 5"),
);
C(h3("10.2.2 Supporting Collections"));
C(p("(v4.17) Since 24 Oct 2026 the DATABASE is the truth for every supporting collection: they are edited on the admin pages (§15.5) and must NOT be reloaded from the sheet, which would undo those changes. migrateReferenceLists was removed from migrate.ts in v4.17 and (v4.19, #67 step 4) every other loader too; git keeps them. History:"));
C(p("Supporting collections (cost_master, activity_master, reference_lists, timezone_master, exchange_rate) use a delete-all + re-insert strategy per collection. activity_master uses a unique index on userId + name + category. alcohol_conversion is seeded via npm run migrate-alcohol from the AlcoholConv sheet. ingredient_master (added v3.1) is seeded via npm run migrate-ingredient from the Ingredient sheet. See Sections 15 and 16 for the daily routine and master-table update procedures."));
C(h3("10.2.3 Incremental Sync — Deferred to Post-MVP"));
C(p("The DB_Status/DB_ID column approach designed in v1.1 has been deferred to post-MVP. It will be implemented after the Phase 5 data entry feature is complete."));
C(h3("10.2.4 Source Sheets to Migrate"));
C(table(["Sheet","File","Priority"],[
  ["~2025","Full Archive_2026Mar06","1 — largest historical dataset"],
  ["2026","Full Archive_2026Mar06","2 — current year archive"],
],[2400,3400,3560]));
C(note("Note: Active, History, and Future sheets are NOT migrated. They are managed in Google Sheets until Phase 5."));
C(h3("10.2.5 Supporting Collections to Migrate (until v4.19)"));
C(p("Historical: where each list was first loaded from. None is loaded from the sheet any more (§15.5)."));
C(
  bullet("cost_master — from Cost sheet in Active_2026Mar05"),
  bullet("activity_master — from Activity sheet in Active_2026Mar05"),
  bullet("reference_lists — from Activity sheet columns 3–14 in Active_2026Mar05"),
  bullet("timezone_master — from TimeDiff sheet in Active_2026Mar05"),
  bullet("exchange_rate — from TimeDiff sheet in Active_2026Mar05 (current rates only)"),
  bullet("alcohol_conversion — from AlcoholConv sheet in Active_2026Mar05 (npm run migrate-alcohol)"),
  bullet("ingredient_master — from Ingredient sheet in Active_2026Mar05 (npm run migrate-ingredient) — NEW v3.1"),
);
C(h3("10.2.6 Migration Tool Requirements"));
C(
  bullet("Connect to Google Sheets via Google Sheets API / service account"),
  bullet("Read all rows from each sheet (skip first header rows)"),
  bullet("Apply row filtering rules per Section 4.8"),
  bullet("Apply all transformation rules per Section 10.1 (Field Mapping)"),
  bullet("Compute duration.totalSeconds from UTC-normalised start and end timestamps"),
  bullet("Clear all existing log documents for the user before inserting (delete-all + re-insert)"),
  bullet("Write transformed documents to MongoDB using bulk insert"),
  bullet("Report migration statistics: total rows, skipped rows, inserted rows, error rows"),
  bullet("Log any rows that fail validation with row number and reason (includes ingredient validation errors, v3.1)"),
);
C(h3("10.2.7 Performance Target"));
C(
  bullet("Migrate ~43,000 rows in under 5 minutes"),
  bullet("Use MongoDB bulk insert operations (not one-by-one)"),
);
C(h2("10.3 History & Results"));
C(p("Dated, one-time events, recorded for traceability."));
C(h3("10.3.1 v3.0 Re-migration"));
C(p("After adding column AO (spiciness) to Google Sheets, a full re-migration of both 2026 and ~2025 archive sheets is required. Steps:"));
C(
  num("Add column AO (spiciness, values H/M/L) to both Active and Archive spreadsheets"),
  num("Deploy updated rowToDocument.ts and Log.ts"),
  num("In migrate.ts: uncomment the ~2025 block and run Log.deleteMany({ userId }) for both years"),
  num("Run migration for both ~2025 and 2026"),
  num("Verify document count and spot-check food.spiciness on sample records"),
);
C(h3("10.3.2 Codebase Cleanup (30 April 2026)"));
C(p("The following dead files were removed during Phase 4 implementation:"));
C(
  bullet("src/lib/migration/migrate.ts — old unused migration wrapper, superseded by scripts/migrate.ts"),
  bullet("src/app/api/migrate/route.ts — old API route"),
  bullet("src/app/api/migrate-full/route.ts — old API route"),
  bullet("src/app/api/test-transform/route.ts — old test route"),
  bullet(".next/ cache — cleared to resolve stale TypeScript declaration errors"),
);
C(h3("10.3.3 v3.1 Ingredient Migration"));
C(p("After establishing the ingredient taxonomy and adopting parenthesis notation, the following one-time setup was performed. These steps are also the reference procedure for any future taxonomy change:"));
C(
  num("Populate the Ingredient sheet (level1 / level2, header row 1) — 73 level2 values across 16 level1 groups as of v3.2"),
  num("Run npm run migrate-ingredient to seed ingredient_master"),
  num("Deploy updated Log.ts (foodsItemSchema with ingredients), transform.ts (parseFoodIngredients + loadValidLevel2), rowToDocument.ts (foods post-processing), migrate.ts (loadValidLevel2 call)"),
  num("Historical fill: run npx tsx scripts/fill-historical-ingredients.ts to populate food.foods[].ingredients for all existing rows from the embedded reviewed map (see Section 12.3)"),
  num("Verify with scripts/inspect-ingredients.ts and reconcile with scripts/reconcile-foods.ts"),
);
C(note("Note: Old source rows that used descriptive parentheses such as (국만), (국물), (밥만), or a content list like 회(도다리 세꼬시와 광어) must be cleaned before re-migration, because parseFoodIngredients() reads anything in parentheses as an ingredient list and will reject non-level2 values. scripts/scan-bad-parens.ts lists every offending row."));


C(h3("10.3.4 Migration Results"));
C(note("Note: Re-migration completed 30 April 2026 with v1.4 schema (43,123 documents). A full re-migration was performed after v3.0 column AO insertion, and again after v3.1 ingredient adoption. The figures below are the v1.4 baseline; the v3.1 food-row reconciliation result is recorded in Section 12.4."));
C(table(["Sheet","Total rows","Skipped","Inserted","Errors"],[
  ["~2025","41,327","1","41,326","0"],
  ["2026","1,797","0","1,797","0"],
  ["Total","43,124","1","43,123","0"],
],[2160,2000,1700,1900,1600]));
C(spacer());



C(h3("10.3.5 v4.8 Timezone Re-migration (13 September 2026)"));
C(p("Triggered by the wall-clock defect described in \u00a75.3. Both migration files changed (transform.ts: parseDateTime back to four parameters using Date.UTC, computeTotalSeconds keeping its offset parameters; rowToDocument.ts: parseNumber for both offsets). All years re-migrated \u2014 the ~2025 archive block and its deleteMany uncommented in migrate.ts, then re-commented."));
C(table(["Record","Before","After","Why"],[
  ["2019-10-26","510m","450m","UK clocks went back; Korean record, wrongly credited an extra hour"],
  ["2020-03-28","510m","570m","UK clocks went forward; an hour wrongly removed"],
  ["2021-03-27","669m","729m","as above"],
  ["2021-10-30","1425m","1365m","as above, reversed"],
  ["2022-03-26","240m","300m","as above"],
  ["2022-10-29","557m","497m","as above, reversed"],
  ["2023-03-25","420m","480m","as above"],
  ["2024-03-30","445m","505m","as above"],
  ["2024-10-27","469m","409m","as above, reversed"],
  ["2025-03-29","360m","420m","as above"],
  ["2025-10-25","543m","483m","as above, reversed"],
  ["2026-03-28","477m","537m","the one GENUINE UK clock-change record \u2014 handled correctly by the constructor, then corrected a second time"],
  ["2024-08-14 (flight)","360m","360m","unchanged and always correct \u2014 the displacement cancelled between the two ends"],
],[2200,1400,1400,4360]));
C(spacer());
C(bold("Source-sheet corrections made in the same pass"));
C(
  bullet("2025-08-31 and 2026-06-01 \u2014 86400s placeholders with no start or end; fixed."),
  bullet("2021-03-25 \u2014 was really 2021-03-26 00:24; fixed."),
  bullet("2021-01-07 \u2014 end day 7 should have been 8, so end preceded start and the duration clamped to zero; fixed."),
  bullet("19 records over 15 hours \u2014 am/pm slips (a 10:00 bedtime that should read 22:00); fixed."),
  bullet("IST offset in the TimeDiff tab \u2014 6 corrected to 5.5."),
);
C(note("2019-11-16 (15:00 \u2192 11:20, 20h20m) is REAL DATA \u2014 Hyoje slept more than twenty hours with a brief wake-up to take a call from his parents. It is the only record still over the 15-hour ceiling. No automatic rule can tell it from a typo, which is exactly why \u00a79.3.1 rule 4 exists rather than a sheet cleanup. Do not \u201ccorrect\u201d it."));
C(spacer());
C(bold("Open"));
C(p("timezone_master and exchange_rate were NOT resynced \u2014 migrateTimezoneMaster and migrateExchangeRate remain commented out in migrate.ts, so timezone_master still holds IST 6. Harmless today because migration reads the offset from the log sheet directly, but it is a trap for anything that later reads the collection."));
C(spacer());

C(h1("11. Daily Data Routine"));
C(h2("11.1 Overview"));
C(p("This section documents the day-to-day workflow for keeping MongoDB in sync with the Google Sheets source, including ingredient population. The routine applies whenever source data changes — most commonly when yesterday's entries are copied from the Active sheet and pasted into the 2026 archive sheet as plain values."));
C(note("(v4.22) Day to day, new records now go up by the Staging migration (§11.7): paste into 2026 AND Staging, npm run staging, then clear Staging. Staging refuses foods and drinks without ingredients, so the fill scripts (steps 3–4) are needed only after a full rebuild. The full rebuild in step 2 is for when a past record was changed in the sheet (until the edit feature, WBS #70)."));
C(h2("11.2 The Routine — Step by Step"));
C(table(["Step","Command","What it does"],[
  ["1. Drop in new data","(manual, in Google Sheets)","Copy yesterday's completed entries from the Active sheet and paste them into the 2026 archive sheet as plain values. Use the parenthesis ingredient notation on food AND drink items, e.g. 밥(쌀)+계란(계란) and 라떼(커피|우유). Items without parentheses become [\"Not Defined\"] and are repaired in steps 3-4."],
  ["2. Migrate","npm run migrate (npm run migrate -- --check first if unsure)","(v4.19) Reads and checks every row first; one refused row stops the run with nothing deleted (§11.2 note). Then deletes all 2026 documents (Log.deleteMany({ userId, 'start.year': 2026 })) and rebuilds them from the 2026 sheet. Foods with parenthesis notation get their ingredients directly from parseFoodIngredients; foods without get [\"Not Defined\"]."],
  ["3. Fill ingredients","npx tsx scripts/fill-historical-ingredients.ts","Repairs every food item whose ingredients are missing or [\"Not Defined\"] using the embedded REVIEWED_MAP + bestGuess fallback. Skips items that already have real ingredients (including today's properly-parenthesised rows)."],
  ["4. Fill drinks","npx tsx scripts/fill-historical-drinks.ts","Same as step 3 but for food.drinks[].ingredients, using the DRINK_MAP. Independent of the foods fill; order between them does not matter."],
  ["5. Inspect","npx tsx scripts/inspect-ingredients.ts + inspect-drinks.ts","Surveys both foods and drinks: items with ingredients vs Not Defined, top level2 distribution, samples."],
  ["6. Reconcile","npx tsx scripts/reconcile-foods.ts","Re-reads the source sheets with the live parser and compares against MongoDB. Reports source-vs-DB gap and any per-row parse errors. Target: gap = 0, errors = 0."],
],[1700,2900,4760]));
C(spacer());
C(note("(v4.19) The migration refuses before it deletes. It first stops if any change on /admin is not yet ticked as repeated in the sheet. Then it reads every row and checks each value against its master list in the database: activity + category, cost detail + category, reference values, alcohol item + unit, ingredients, bowel values, time-zone codes and currencies — the same rule as the admin pages’ missing-values box (src/lib/migration/checkRecords.ts, from the usage specs in lists.ts). An activity name with an empty or #N/A category, a cost detail without a category and an alcohol item without a unit are refused too. One refused row stops the run and nothing is deleted; the report lists each reason once with its sheet rows and dates. Fix the cell in the sheet, or add the value on /admin, and run it again. npm run migrate -- --check does everything except write, so it is safe on production at any time."));
C(h2("11.3 Why migrate then fill?"));
C(p("The main migrate rebuilds 2026 from the sheet, where ingredients can only come from parentheses. Older rows without parentheses would become [\"Not Defined\"]. The fill script then tops these up from the reviewed map. Running both in sequence guarantees that both new-style (parenthesised) and old-style (parenthesis-less) rows end up with correct ingredients."));
C(note("Note (Case A — no stale ingredients): Because the user always runs migrate after any source change, every 2026 document is deleted and rebuilt each time. Old ingredient values can never linger from a previous state — there is no scenario where the sheet says one thing and MongoDB shows a stale ingredient from a deleted item."));
C(h2("11.4 Idempotency & the Not-Defined Rule"));
C(p("The fill script's skip condition treats [\"Not Defined\"] as unfilled, so re-runs repair items that a migration reset to Not Defined. Items that already hold real ingredients are skipped. This makes the fill step safe to run every day:"));
C(
  bullet("Items with real ingredients (from parentheses or a prior fill) → skipped, untouched"),
  bullet("Items that are [\"Not Defined\"] → re-filled from the reviewed map"),
  bullet("Items with no ingredients field at all → filled"),
);
C(h2("11.5 Cleaning Legacy Parentheses"));
C(p("Old source rows that used descriptive (non-ingredient) parentheses — e.g. 소고기 국밥(국만), 짬뽕(국물만), 소고기 미역국(밥만), 아이스크림(와일드바디), 회(도다리 세꼬시와 광어) — will be rejected by parseFoodIngredients because the text in parentheses is not a valid level2 value. Run scripts/scan-bad-parens.ts to list every offending row, then fix them in the sheet (remove the descriptive parentheses, or convert to real ingredient notation), and re-migrate. After cleaning, reconcile should report gap = 0 and errors = 0."));



C(h2("11.6 Full Re-migration (v4.16, changed v4.17 and v4.19)"));
C(p("Needed when cells in ~2025 change. Last full run 23 Oct 2026. The master lists are NOT part of it: the database is their truth (§15.5), and (v4.19) no loader is left. Small ~2025 fixes are better applied to the database by a one-off script with a dry run (as on 24 Oct), with the same fix made in the sheet."));
C(
  bullet("1. Run the backup workflow by hand (GitHub → Actions → backup → Run workflow) and wait for a green run. On /admin no change may show ‘to repeat’"),
  bullet("2. npm run migrate -- --full --check — reads ~2025 and 2026 and checks every row; writes nothing. Fix every refused row (or add the value on /admin) until it passes"),
  bullet("3. npm run migrate -- --full — deletes and re-inserts both; it stops before deleting anything if a row is refused"),
  bullet("4. npx tsx scripts/fill-historical-ingredients.ts, then npx tsx scripts/fill-historical-drinks.ts — re-inserting ~2025 resets every older food and drink without brackets to Not Defined (§11.3)"),
  bullet("5. npx tsx --tsconfig tsconfig.json scripts/survey-sheets.ts — the report's findings should list no refused rows and no count differences; then scripts/check-master-orphans.ts should print None ✅"),
);
C(note("(v4.19) --full replaces uncommenting the ~2025 block, so nothing has to be commented out again afterwards. ~2025 row 41344 (empty category) is the end-of-sheet marker: if it holds an activity name, the check refuses it, and the marker needs a look."));
C(note("The migration reads every cell AS DISPLAYED (the Sheets API's formatted value). Accounting formats showed negatives in brackets and zeros as ‘-’, so those amounts were lost until the cells were changed to plain numbers (23 Oct). The same applies to decimals: an offset cell formatted with no decimals would store 6 for IST. Keep numeric cells in plain number formats."));

C(h2("11.7 The Staging Migration (v4.22, WBS #68)"));
C(p("A Staging tab in the Archive file, left of 2026, holds only records waiting for the server. It has the year tabs’ layout (headers in rows 1–3, records from row 4). scripts/migrate-staging.ts sends its records to the database. It only adds: it never deletes or edits a record (Hyoje, 26 Oct: Staging is an upload tool; a change to a record goes through the edit feature or a full migration)."));
C(table(["Step","Command","What it does"],[
  ["1. Paste","(manual, in Google Sheets)","Paste yesterday’s completed rows into 2026 AND into Staging, as plain values, the same paste"],
  ["2. Check (optional)","npm run staging -- --check","Everything below except the write. Safe on production"],
  ["3. Send","npm run staging","Checks, then inserts every Staging record in one transaction (all or none). Ends with the rows to clear"],
  ["4. Clear","(manual)","Delete the sent rows from Staging"],
],[1700,2900,4760]));
C(spacer());
C(p("Nothing is written unless every check passes. The run reports every problem it finds, then stops:"));
C(
  bullet("A change on /admin not yet ticked as repeated in the sheet (the daily migration’s gate)"),
  bullet("A refused row: the same checks as the daily migration (prepareSheet in checkRecords.ts — unknown master values, #N/A category, parser errors). For alcohol this means: the item and unit must be a row of /admin/alcohol together (an unknown item, an unknown unit for a known item, or an item without a unit is refused), and (v4.22, both migrations) a unit or amount without its item is refused — more units or amounts than items in AX–AZ"),
  bullet("A food or drink without ingredients: an item written without brackets (김치찌개 instead of 김치찌개(김치|돼지고기)) or with empty brackets, so its ingredients are Not Defined. Reported once per item with its rows. The fill scripts run only with a full migration (Hyoje, 26 Oct), so Staging needs the ingredients typed. The rule lives in src/lib/records/ingredients.ts (missingIngredients): pure, no database, so the entry app (WBS #71) will refuse the same records before saving. Unknown ingredient names are refused earlier, by the parser"),
  bullet("The same record twice in Staging. Two records are the same when activity name, title, start and end are the same (the title because several purchases from one order share the activity and time, e.g. 구매 - 건강 · 유산균 구매 and 구매 - 생활 · 정수기 필터 구매 at 8:10 — not a duplicate): the wall-clock datetimes, or for an all-day record (no hour, so no datetime) its local start and end dates"),
  bullet("A Staging record already in the database. One query by activity names and start times (all-day records by date) finds every possible match. So a second run with uncleared rows stops; nothing is ever duplicated"),
  bullet("(v4.25, 28 Oct) A record that breaks a record rule — the edit form’s rules for a NEW record (newRecordRules in src/lib/records/form.ts, §15.6.1): item, amount and unit together in purchases, drinks, foods, alcohol and exercise; a cost’s KRW amount and both category layers, a foreign amount with its currency; a 귀가 trip to 집 with its return type; times that make sense. Found by Hyoje: a 귀가 trip to 집 with an empty return type passed Staging on 27 Oct. A start time without an end time is a warning (an open record). The full migration does not use these rules: it rebuilds old records, and some break them (428 purchases)"),
);
C(p("Warning only (the record is still sent): a Staging record with no match in its year tab (2026; ~2025 for older years; a later year’s own tab; (v4.23) N and earlier go in the archive tab ~N, §11.8). The next full migration rebuilds the year from that tab and would drop the record, so copy the row into the year tab."));
C(note("Code: src/lib/migration/staging.ts holds the checks as plain functions (recordKey, describe, duplicatesWithin, alreadyThere, existingQuery, yearTabFor, missingFromYearTab); src/lib/migration/sheet.ts the sheet reading and the change gate, shared with scripts/migrate.ts. Tested 26 Oct against a fake sheet and an in-memory database (check, send, second run, foods and drinks without ingredients, empty Staging, twice in Staging, missing from 2026, missing 2027 tab, refused + already there together, unticked change, failed write); then by Hyoje on 26 Oct: --check on production, a real run on fargaze-log-test, then production; the full check (npm run migrate -- --full --check) passed with every row, 41,340 + 4,781, after the alcohol rule was added."));

C(h2("11.8 Year Tabs and the Rollover (v4.23, WBS #73)"));
C(p("The Archive file holds one archive tab, ~N, with every record that starts in year N or earlier, and one tab per later year, named by the year (2026, 2027 …). N is stored in the database (admin_settings.archiveUntil, §6.13; absent means 2025), so the app, which never reads the sheet, knows the tab names too. The scripts read the tab names from the Archive file and check them against N; any other tab (Staging …) is ignored, and a name must match exactly (‘2026 copy’ is ignored too)."));
C(table(["Command","Reads","Rebuilds"],[
  ["npm run migrate","Every year tab","Each year tab’s own year: deletes records starting in 2026, re-inserts the 2026 tab; from 1 Jan also 2027"],
  ["npm run migrate -- --full","The archive tab and every year tab","The archive: records starting in N or earlier; then each year tab"],
  ["npm run migrate -- --full --rollover","As --full, with the archive one year on (~N+1)","As --full; then, only if the run succeeds, N becomes N+1"],
],[3000,2600,3760]));
C(spacer());
C(p("The run stops, deleting nothing, when the tabs and N disagree: no archive tab or more than one; the archive tab is ~N+1 without --rollover (with a hint to run it); --rollover while the archive is still ~N (nothing to roll over); a year tab at or below the archive year (a half-done merge: the old year tab not yet deleted); a missing year between the archive and the newest year tab; --rollover without --full. Every check runs in --check too, and --check --rollover says what N would become."));
C(p("Wrong tab: a year tab holds only records starting in its own year, the archive only N and earlier. Any other record is refused, with the tab it belongs in, like any refused row (one stops the run). Before v4.23 a record in the wrong tab was silently doubled: the daily run cleared only 2026 records but re-inserted the whole 2026 tab, so a 2025 row there was added again on every run."));
C(bold("The January routine"));
C(
  num("1 Jan: add a tab 2027 with the same header rows 1–3. Daily: paste into 2027 and Staging (Staging finds each record’s year tab from N)"),
  num("A quiet day in early January: back up by hand (Actions → Nightly backup → Run workflow). Copy the 2026 tab’s records (row 4 down) as plain values to the end of ~2025; rename ~2025 to ~2026; delete the 2026 tab"),
  num("npm run migrate -- --full --check --rollover: the same counts as before the merge, and ‘A real run would then set the archive year to 2026’"),
  num("npm run migrate -- --full --rollover. Done when it reports ‘Archive year set to 2026’ and the counts match"),
);
C(note("Optional rehearsal in December: a copy of the Archive file, with its ID in SPREADSHEET_ID_ARCHIVE and the test database in MONGODB_URI. Code: src/lib/yearTabs.ts (planTabs, clearFilter, wrongTab, tabForYear, countsByTab, savedByTab — pure), src/lib/archiveYear.ts (get / set N), listTabs in src/lib/migration/sheet.ts. Counts saved in master_change before v4.23 (y2026 / older) still give their sheet steps on Undo. Tested 26 Oct against a fake Archive file and an in-memory database: 32 checks (today’s layout, wrong tab both ways, the January overlap, half-done merge, missing hint, rollover check and run, after the rollover, broken layouts, Staging before and after)."));
C(spacer());

C(h1("12. Master-Table Update Procedures"));
C(p("(v4.19) Every master list is changed on the admin pages (/admin, §15.5); the database is the truth and no list is loaded from the sheet. The loaders described in earlier versions (npm run migrate-alcohol, -ingredient, -bowel, -favorite-place, -place-coord, and the commented master calls in migrate.ts) were removed in #67 step 4; git keeps them. The sheet’s master tabs are kept in step by hand: each change on /admin shows its sheet step, and ‘Mark repeated’ ticks it. The migration stops while any change is unticked."));
C(h2("12.1 Changing Any Master List"));
C(
  num("Open /admin (the gear icon) and the list"),
  num("Add, edit or delete the row. A row records use has its record columns locked; activities and cost categories change them through rename, move or merge (§15.5.4), which changes the past records too"),
  num("Repeat the change in the sheet as the change list says, then tick ‘Mark repeated’"),
  num("A value must be in its list BEFORE a sheet row uses it: the migration refuses any value its list does not have, and stops (§11.2)"),
);
C(note("Alcohol conversion: 1 drink = 1 소주잔 = 50 ml soju equivalent; drinks = unitTo50ml × alcoholRatio. Changing a number changes past Insights figures at once (the widget reads alcohol_conversion at query time); no migration is needed. The same holds for bowel scores, favourite places and place points."));
C(h2("12.2 The Ingredient Taxonomy (ingredient_master)"));
C(p("ingredient_master holds the level1 / level2 taxonomy for foods and drinks and is the single source of truth for the level2 vocabulary that parseFoodIngredients checks (§6.7). Add a value or move it to another group on /admin/ingredient. Renaming a level2 value that records use waits for #67.5 (the name is locked until then)."));
C(bold("Order matters"));
C(p("Add the new level2 value on /admin first, then use it in the sheet, then run the migration — otherwise the migration refuses the row. After the migration, run both fill scripts (§11.2 steps 3–4)."));
C(bold("Taxonomy renames performed in v3.1"));
C(table(["Old level2","New level2","level1"],[
  ["생선 육수","해물 육수","육수"],
  ["야채 육수","채소 육수","육수"],
  ["기타해산물","기타 해산물","해산물"],
  ["콩류 (was under 채소-like grouping)","콩류 (unchanged name)","moved to 곡류"],
  ["청국장","청국장 (unchanged name)","moved to 곡류"],
],[3000,3000,3360]));
C(spacer());
C(h2("12.3 The Historical-Fill Reviewed Map"));
C(p("scripts/fill-historical-ingredients.ts embeds two mappings that resolve a food item name to its level2 ingredient list:"));
C(
  bullet("ITEM_MAP — the original 357 common items"),
  bullet("REVIEWED_MAP — 1,156 human-verified entries built over six review batches, merged on top of ITEM_MAP (reviewed entries take precedence)"),
  bullet("bestGuess() — a substring fallback for any item in neither map; genuinely unknown items become [\"Not Defined\"]"),
);
C(p("Together these cover 1,292 distinct food item names. The review process (six batches) corrected systematic substring-matcher traps — for example: 스테이크 defaulting to 소고기 (fixed for 양고기/생선/돼지 variants); 수육 defaulting to 돼지고기 (fixed for 아귀수육/복수육 → 생선); 차돌 dishes needing 소고기; (국만)/(국물) dishes being broth-only; explicit 밥 requiring 쌀; 라면 requiring 밀; 당면 being 전분 not 밀."));
C(note("Note: To extend coverage, run the script with --export-worklist to produce a TSV of distinct unmapped items with frequency and a suggested level2, fill in the final_level2 column, and fold the reviewed entries back into REVIEWED_MAP."));
C(h2("12.4 Reconciliation Result (v3.1)"));
C(p("After cleaning legacy parentheses, re-migrating, filling ingredients, and dropping in new-notation data, the food-row reconciliation reached full agreement:"));
C(table(["Metric","Value"],[
  ["Source food rows (all sheets)","6,154"],
  ["Expected documents with foods","6,154"],
  ["Actual MongoDB documents with foods","6,154"],
  ["Unexplained gap","0 (fully reconciled)"],
  ["Food items total","15,375"],
  ["Items with ingredients","15,375"],
  ["Items = \"Not Defined\"","0"],
],[4000,5360]));
C(spacer());



C(h2("12.5 Bowel Scores (bowel_score, v4.9)"));
C(p("bowel_score holds both the allowed bowel values and their scores (§6.8). Change a score or add a value on /admin/bowel. A score change needs nothing else: the widget reads bowel_score at query time. A NEW value must be added before a sheet row uses it, or the migration refuses that row."));

C(h2("12.6 Place Labels (favorite_place, v4.12; the page was “Favourite places” until v4.47)"));
C(p("favorite_place (§6.10) tells the Journeys widget which real place 집 / 회사 / 사이트 / 내차 meant in each period. To add a move, a new job or a new car: on /admin/favorite-place close the previous period (its To) and add the new one. The server refuses a zone that is not in the time-zone list, a half-filled boundary, From not before To, and an overlap with another period of the same label. Label and place name are fixed on existing rows until #67.5; (v4.20) renaming or merging a place on /admin/place-coord renames its periods too. Nothing else: the log is not touched, and the widget resolves names at read time."));

C(h2("12.7 Place Points and Geocoding (place_coord, v4.13)"));
C(p("place_coord (§6.11) holds a point for each From / To name. Points are added and corrected on /admin/place-coord (a point as ‘37.27011, 127.04782’, as Google Maps or OpenStreetMap copies it); the PlaceCoord tab is kept in step by hand (A Name · B Coords · C Source · D Note). The geocoding script still reads the TAB to know which names already have a row, so keep it in step."));
C(p("(v4.20) The easiest way to check or fix a point is the Map column on /admin/place-coord: Google Maps at street level with Satellite; drag the pin or tap the map, then Apply this point. When adding a place on the spot, 📍 Here uses the phone’s position and opens the map to check it (§15.5.7). Column C (Source) is left empty in new rows."));
C(bold("Finding points for new names"));
C(
  num("Run npx tsx --tsconfig tsconfig.json scripts/geocode-places.ts > geocode-places.txt (optional argument: minimum uses, default 3). It reads the sheet and the log, skips every name already in the sheet, and asks OpenStreetMap (Nominatim, ~1 s per question; answers cached in myfiles/geocode-cache.json, so a re-run never asks twice). Read-only on the database and the sheet. Needs NOMINATIM_EMAIL"),
  num("How it searches: the name is tidied for searching only (‘(T2)’ and ‘8번출구’ dropped; outside Korea ‘X 역’ → ‘X station’, ‘공항’ → ‘Airport’); it looks within ~40 km of the home in use when the name was mostly used and takes the match nearest home, then the whole country; then without the branch name (‘… 강남점’) or the last word. Homes, site codes, offices, ‘… 집 / 댁’ and personal places go straight to ‘by hand’"),
  num("It writes place-coords-new.csv in the sheet’s columns, worst first: by hand → not found → check (a dropped branch name, a district or road match, or > 50 km from home) → found. Import it into the PlaceCoord tab (File → Import → Upload, Append to current sheet, Comma, ‘Convert text to numbers…’ UNTICKED) and delete the CSV’s own header row. (v4.19) The tab no longer reaches the database: add each point worth keeping on /admin/place-coord too. A bulk import on /admin is not built"),
  num("Fix what is worth fixing. A wrong point: replace it, or CLEAR the Coords cell and keep the row — deleting the row makes the next search find the same wrong answer. Korean places: Google Maps hides coordinates for Korea, so use openstreetmap.org (right-click → Show address puts the numbers in the search box); UK places: Google Maps’ right-click menu shows them"),
);
C(bold("Ongoing correction routine"));
C(p("Open /api/insights/stats?metric=transport.summary&timeMode=period&dateFrom=2019-01-01&dateTo=<yesterday> and read checks: tooFast (all time — one end of each pair is a wrong point, usually the less familiar one) and placesWithoutPoint (the busiest names with no point in the dates asked). The Places tab’s missing-places pop-up gives the same list for the current filter, with Copy names. (v4.19) Fix a few on /admin/place-coord (and in the tab), and the ‘% known’ figure rises at once."));
C(note("Rejected: Kakao Local API and Google Geocoding / Places as the source — their terms forbid storing results (Kakao staff, Aug 2026: real-time calls only, not even temporary storage). Naver’s local search returns at most five results with no location bias."));

C(h2("12.8 Backups and Restore (v4.15)"));
C(p("Atlas has no backups on the free tier, so two GitHub Actions workflows in the repository provide them. Both run on GitHub’s machines, so Hyoje’s PC need not be on; they use the official mongo:8.0 image for mongodump, mongorestore and mongosh, and rclone for Google Drive."));
C(table(["Workflow","When","What it does"],[
  [".github/workflows/backup.yml","Nightly at 02:23 UTC ((v4.23) not on the hour: GitHub delays or drops scheduled runs at minute 0, silently — the 26 Oct run was lost that way); also Actions → Nightly backup → Run workflow","mongodump of the whole fargaze-log database into one gzipped archive, fargaze-log-YYYY-MM-DD.gz; uploads it to the Drive folder FarGaze Backups; deletes archives older than 30 days permanently (not to the Drive bin); writes the file size and the number kept to the run summary. A failed run emails Hyoje"],
  [".github/workflows/restore-test.yml","By hand only: Actions → Restore backup to test → Run workflow, with a date or empty for the newest","Downloads the archive, restores it into fargaze-log-test with --nsFrom fargaze-log.* --nsTo fargaze-log-test.* --drop, and writes a table of record counts per collection, test beside production, to the run summary. Atlas Search indexes are not in a dump and are not restored"],
  [".github/workflows/export.yml","(v4.33) Nightly at 02:53 UTC; also Actions → Nightly export → Run workflow","The export to the FarGaze Export spreadsheet (§15.8): rewrites the year tabs that changed, or all, or only checks. On the 1st of each month a keep-alive job switches this workflow and backup.yml back on, so GitHub’s 60-day rule never stops them"],
],[2600,2400,4360]));
C(spacer());
C(bold("Why it is built this way"));
C(
  bullet("Google Drive through Hyoje’s own sign-in: a service account has no Drive storage of its own, and the shared-drive workaround needs a paid Workspace account"),
  bullet("Own OAuth client: rclone’s shared Google client is being retired during 2026. A Desktop client named rclone backup lives in the fargaze-log Google Cloud project, with the drive.file scope only; the consent screen is published (an app left in Testing loses its grant after about a week), which needed Branding → home page https://log.fargaze.co, privacy link https://log.fargaze.co/privacy and authorised domain fargaze.co, and no logo"),
  bullet("Least privilege: the backup user can only read; the restore user can only write to fargaze-log-test, so a wrong namespace is refused by Atlas"),
  bullet("Secrets: BACKUP_MONGODB_URI, RESTORE_MONGODB_URI and RCLONE_CONFIG (§2.4). The repository is public but secrets never appear, even in logs; archives go only to Drive"),
);
C(bold("Things to know"));
C(
  bullet("GitHub switches scheduled workflows off in a public repository after 60 days without any repository activity; a push re-arms it"),
  bullet("First run 22 Oct 2026: restore matched every collection — activity_master 245, alcohol_conversion 56, bowel_score 24, calendar_settings 1, cost_master 134, exchange_rate 3, favorite_place 14, ingredient_master 75, log 46,038, place_coord 342, reference_lists 12, timezone_master 18"),
  bullet("Rehearse a restore after any change to the workflows or to the database users. If the Drive grant is ever revoked, rerun rclone config in WSL with the same client id and secret and replace the RCLONE_CONFIG secret"),
  bullet("An empty database named test (4 kB) exists from an early script and is unrelated; the test database is fargaze-log-test"),
);

// ===== 13. GOOGLE CALENDAR SYNC =====
C(h1("13. Google Calendar Sync"));
C(note("Retired: Hyoje stopped this Apps Script when the sheet was frozen (14 Nov 2026). Since 26 Nov the app itself sends records and plans to Google Calendar — see §15.9. The section is kept as the record of how the old events were made (their IDs are in sync.eventId)."));
C(p("A Google Apps Script pushes selected Active and Future rows into a Google Calendar. It predates the FarGaze Log project and is documented here from v4.3 because it reads and writes source-sheet columns by position, which makes it sensitive to any column insertion. It is independent of MongoDB \u2014 nothing in this section affects migration or the dashboards."));

C(h2("13.1 Where the Script Lives"));
C(table(["Item","Value"],[
  ["Apps Script project","FarGazeLogMigration \u2014 bound to the Active spreadsheet, single file Code.gs"],
  ["Entry point","migrateToCalendar(e)"],
  ["Menu","\uD83D\uDE80 Far Gaze \u2192 Sync to Calendar (added by onOpen)"],
  ["Trigger","Runs when the Calendar sheet cell Q1 is edited; exits immediately unless Q1 is TRUE"],
  ["Advanced service","Calendar (Calendar.Events.insert / update / remove)"],
  ["Target calendar","A shared family calendar, referenced by calendar ID inside the script"],
  ["Source sheets","Active and Future only. Archive sheets (~2025, 2026) are never synced."],
  ["Not in the Git repository","The script lives in the spreadsheet, not in nullpitch-dev/fargaze-log"],
],[3000,6360]));
C(spacer());

C(h2("13.2 The Calendar Staging Sheet"));
C(p("The script does not read the Active and Future sheets directly. It reads sixteen columns from a helper sheet named Calendar, which is produced by a single spilled ARRAYFORMULA + QUERY in that sheet. Only the anchor cell holds the formula; every other cell displays as plain text. The formula stacks an Active block and a Future block, tags each row with its source sheet name and source row number, then filters to rows where the export flag is Y or U, or where the flag is blank but an Event_ID exists (the deletion case)."));
C(table(["Staging column","Index in script","Contents","Source"],[
  ["A","row[0]","Source sheet name","Literal \"Active\" or \"Future\""],
  ["B","row[1]","Export flag (Y / U / blank)","Column E"],
  ["C","row[2]","Title","Column C"],
  ["D","row[3]","Start date","DATE(I, J, K)"],
  ["E","row[4]","Start time","Column M, blank when 0"],
  ["F","row[5]","Start timezone","VLOOKUP of column H against the TimeDiff sheet; falls back to Europe/London"],
  ["G","row[6]","End date","DATE(P, Q, R)"],
  ["H","row[7]","End time","Column T, blank when 0"],
  ["I","row[8]","End timezone","VLOOKUP of column O against TimeDiff; falls back to Europe/London"],
  ["J","row[9]","All-day flag","TRUE when column M is blank"],
  ["K","row[10]","Description","Column D"],
  ["L","row[11]","Location","Column AA"],
  ["M","row[12]","Participants","Column BD"],
  ["N","row[13]","Sync_Status","Column CG (was CE before v4.3)"],
  ["O","row[14]","Event_ID","Column CH (was CF before v4.3)"],
  ["P","row[15]","Source row number","ROW()"],
],[2000,1700,2600,3060]));
C(spacer());
C(note("Note: the description comes from column D, not from notes (\uBE44\uACE0) in column CF. The notes column is never read by this script."));

C(h2("13.3 The Five Rules"));
C(p("For each staging row the script compares the export flag against Sync_Status and decides what to do:"));
C(table(["Flag","Sync_Status","Action"],[
  ["blank","blank","Skip \u2014 the row was never meant to be synced"],
  ["Y","Synced","Skip \u2014 already in the calendar and unchanged"],
  ["blank","Synced","Delete the calendar event, then clear Sync_Status and Event_ID on the source row"],
  ["Y","blank","Insert a new calendar event, then write Synced and the new Event_ID back"],
  ["U","(any)","Update the existing event by Event_ID, then write Synced and the Event_ID back"],
],[1300,1700,6360]));
C(spacer());
C(p("Anything that is neither Y nor U, and does not match the deletion case, is skipped. After each successful write the script sleeps 1.5 seconds to stay inside the Calendar API quota."));

C(h2("13.4 Write-back Columns \u2014 the Position Hazard"));
C(p("Two functions write back to the source sheet: finalizeSourceRow (on insert or update) and clearSourceStatus (on delete). Both address cells with getRange(rowNum, columnNumber), which is 1-based, whereas the index column in Section 10.1.5 is 0-based. The two numbering systems differ by one, and the column insertions in v3.0 and v4.3 moved both targets."));
C(table(["What the script writes","0-based index","Column letter","getRange() number"],[
  ["Export flag \u2014 set to Y","4","E","5 (never moved)"],
  ["Sync_Status","84","CG","85 (was 83 before v4.3)"],
  ["Event_ID","85","CH","86 (was 84 before v4.3)"],
],[3000,1800,1700,2860]));
C(spacer());
C(note("Warning: the staging formula uses A1-style references (Active!CG:CG, Active!CH:CH), which Google Sheets rewrites automatically when columns are inserted. The getRange() numbers in the script are hard-coded and do NOT rewrite. After any column insertion the two sides disagree: the script reads the correct columns but writes to the old ones. Before v4.3 the stale write targets were CE (\uC8FC\uC81C) and CF (\uBE44\uACE0), so an unpatched run would have overwritten travel themes and notes with Synced markers and calendar event IDs, and would then have re-inserted every event as a duplicate because Sync_Status read back as blank."));

C(h2("13.5 Procedure After Any Column Insertion"));
C(
  num("Insert the new columns in all five sheets"),
  num("Open the Calendar sheet and confirm the staging formula rewrote its Sync_Status and Event_ID references to the new letters"),
  num("Open Extensions \u2192 Apps Script and update the getRange() numbers in finalizeSourceRow and clearSourceStatus, remembering the +1 offset from the 0-based index"),
  num("Save the script \u2014 no deployment step is required, the trigger picks up saved code"),
  num("Update the migration fetch range in scripts/migrate.ts and the column indices in rowToDocument.ts"),
  num("Only then tick Q1 on the Calendar sheet"),
);
C(note("Note: run a single test row before a full sync. If Sync_Status and Event_ID land in the intended columns and no duplicate events appear in the calendar, the patch is correct."));
C(spacer());




// ===== 14. CALENDAR (v4.11) =====
C(h1("14. Calendar (WBS #59)"));
C(p("A native calendar over every record, modelled on Google Calendar. Page src/app/calendar/page.tsx; the menu reads Calendar · Insights · Search · Spending and the home page redirects to it. Read-only until Phase 5; the layout leaves room for creating and moving records."));

C(h2("14.1 Views, Navigation and Layout"));
C(table(["Item","Behaviour"],[
  ["Views","Day · Week · Month · Year · Schedule, plus Search. The page always opens on Month. View and date live in the address (?view=week&date=2021-07-09), so the back button and bookmarks work"],
  ["Toolbar","☰ folds the filter column (wide screens; remembered per device) · Today · ‹ › stepping by the view’s unit (day, week, month, year; Schedule steps a month) · the title, which opens a month picker (year arrows or drop-down from the first record’s year to next year, then twelve months; from Year it opens that month) · the search box · the view switch. A phone shows a Filters button and a search icon instead"],
  ["Full height","Month, Week/Day, Schedule and Search results fill the window below their own top edge (measured in the browser, re-measured on resize and when the toolbar wraps). Month shares the height equally between week rows and gives each row as many lines as fit (at least two)"],
  ["Week numbers","ISO 8601 (Monday-first; week 1 holds the year’s first Thursday). Month: a narrow W26 column left of each week. Week and Day: in the corner above the hour labels"],
  ["Day pop-up","One pop-up for Month, Week, Day and Year: the day’s Reading & study with “day N of M”, then every record with its time range (a record crossing midnight shows the other date). ‹ › and the arrow keys step a day, moving the loaded range when needed; Escape closes; “Open day ›” opens the Day view. Year fetches the day itself, since it loads counts only"],
  ["Clicks","A record opens the shared detail pane (§7.7). Month: a date number opens that Day view; empty cell space and “+N more” open the pop-up. Week/Day: a header date opens that Day view; empty strip space opens the pop-up. Year: a day opens the pop-up; a month name opens that month. Schedule and Search: a date opens that Day view"],
],[1800,7560]));
C(spacer());

C(h2("14.2 Time Zones — Google’s Rule"));
C(p("Hyoje asked to follow Google Calendar, whose help page says events “are converted into UTC, but you’ll always see them in your local time”, and that on travel “your calendar appears in the local time”."));
C(
  bullet("A timed record is ONE MOMENT: each end’s stored naive wall clock minus that end’s own offset (§5.3). A London → Seoul flight is logged in BST at the start and KST at the end; the Calendar shows both ends in London time before departure and both in Seoul time after arrival"),
  bullet("Every timed record is shown in ONE display zone: this device’s zone by default, switchable in the filter panel (quick picks: this device, Europe/London, Asia/Seoul; then every zone). The choice is not remembered; an amber “Shown in …” label marks a non-device zone"),
  bullet("All-day records carry no zone and stay on their logged dates. The logged end date is INCLUSIVE — the last day shown. No multi-day all-day record exists in the data today; the “(기간)” periods and 00:00–23:59 holidays are timed"),
  bullet("Consequence: viewed from the UK, the Korean years shift 8–9 hours earlier and early-morning records land on the previous day. Switching the picker to Seoul restores them. An “as logged” mode was considered and rejected: a Seoul → London flight shown as logged would end before it starts"),
  bullet("Because widgets count by logged date (§5.3), the Calendar and a widget can differ for the same period; verified on Bowel July 2021 — 39 by logged date and in Seoul time, 36 in London time"),
);

C(h2("14.3 Events API — GET /api/calendar"));
C(p("from, to: display dates, inclusive, at most 400 days apart (a Year needs 366). tz: an IANA zone. Optional excludeCategories, crossActivities (include list), excludeCrossActivities, excludeNames. shape=days returns per-day counts instead of events. Logic in src/lib/calendar/calendar.ts."));
C(bold("Candidate query (loose; the exact cut is in memory)"));
C(
  bullet("Timed records starting between the range start minus 15 h minus 31 days and the range end plus 15 h — the 15 h covers any offset, the 31 days records still running"),
  bullet("All-day records with start.year from the year before the range to its last year"),
  bullet("Timed records longer than 31 days (duration.totalSeconds), however long ago they started — the reading and study periods; 34 exist, the longest 474 days (주역 역전, from 2019-01-09). Served by the Log index { userId, duration.totalSeconds }"),
);
C(bold("Event rules (buildCalendarEvents)"));
C(
  bullet("kind: timed; point — a timed record with no end; allDay. An end before its start is drawn as a point and counted in diagnostics.endBeforeStart"),
  bullet("A timed record is kept if it overlaps the range; one ending exactly at local midnight belongs to the day before. startDate/endDate are display dates; future = starts after now"),
  bullet("diagnostics: candidates, noStart, noOffset, endBeforeStart (+ first ids), startsInRange by category/name — the verification hook"),
  bullet("shape=days counts a record on every day it touches; the Year view passes the page’s filters and leaves reading & study out"),
);

C(h2("14.4 Other Endpoints"));
C(table(["Endpoint","Returns"],[
  ["GET /api/calendar/options","categories with all-time counts; crossActivities; firstYear (month picker range); longestTimed, longTimedCount, longTimedLimitDays (31) — the check behind the long-record branch"],
  ["GET / PUT /api/calendar/settings","calendar_settings (§6.9). PUT replaces only the fields sent, each validated"],
  ["GET /api/calendar/record?id=","One whole record for the detail pane; the events list carries only what the grid needs"],
  ["GET /api/calendar/search","§14.8"],
],[3000,6360]));
C(spacer());

C(h2("14.5 Layout Rules"));
C(bold("Month (month-layout.ts)"));
C(
  bullet("Bars: all-day records and timed records of 24 h or more, spanning every day they touch and continuing into the next week row (square edge, ‹ on the continuation)"),
  bullet("Chips: every other timed record, on its START day only (our rule — a night’s sleep would otherwise double every morning). Time is shown only when a day cell is at least 110 px wide; a phone never shows it"),
  bullet("Lanes: bars first (earliest, then longest), then chips by time, each in the lowest free lane. A day whose items pass the last lane shows “+N more” there instead"),
);
C(bold("Week and Day (time-layout.ts, TimeGridView.tsx)"));
C(
  bullet("24 hours in the display zone, 48 px an hour (40 on a phone); only the hours scroll; opens at 07:00, or an hour before now when today is in view; a red line marks now and moves each minute"),
  bullet("A record crossing midnight is cut into one piece per day. Every piece is drawn at least 15 minutes tall so a point stays clickable; overlap is judged on the drawn size"),
  bullet("Overlapping pieces form a cluster; each takes the first free column; a piece then widens right across every column free for its whole time (Google’s behaviour). v4.32 layered pieces instead; v4.35 (24 Nov) returned to columns with layering only where titles don’t clash — see §15.7.13"),
  bullet("The strip above the hours holds the Reading & study row, then bars in up to three lanes, then “+N more”"),
);
C(bold("Year, Schedule"));
C(
  bullet("Year: twelve Monday-first months; a dark number for a day with records, dim without, a blue circle for today. Colouring days by a measure is deferred (27 Sep) — with every category shown almost every day is dark; filtering (e.g. 골프 only) makes it a “which days” map"),
  bullet("Schedule: one month as a list; only days with records, plus the chosen day and today (“Nothing recorded.”) so Today can always scroll to its row; each day uses the pop-up’s list; reading appears only on start and finish days"),
);

C(h2("14.6 Reading & Study"));
C(p("독서(기간) and 공부(기간) records run for months and overlap (three or four books at once), so they never become bars. They share ONE row per week (Month) or strip (Week/Day): ▶ title on a start day, ✓ title on a finish day, otherwise a book icon with the number ongoing; “+k” when several change on one day. The row appears only in weeks with reading, and a switch in the filter panel hides it everywhere (Hyoje: one strip’s space is expensive on a phone)."));

C(h2("14.7 Filters and Colours"));
C(
  bullet("Order in the panel: Time zone · Activity type (cross-activity drop-down) · Rows (Reading & study) · Categories (tick, colour, all-time count; Show all / Hide all) · Hidden activities, FOLDED at the very bottom and folded again on every visit — hidden things stay out of sight"),
  bullet("Filtering is in the browser for Day/Week/Month/Schedule (instant ticks) and in the API for Year counts and Search, so their limits count only records that would show"),
  bullet("Colours: a 13-colour palette (red … grey) chosen from each category’s ⋯ button; Default colour removes the choice. Defaults by family so related categories share a colour: 식음 orange; 생리/낮잠 violet; 이동/숙박/여행/출장 sky; 회사 업무/개인 업무/제품 개발 blue; 운동/골프/스키 green; money categories amber; 의료/신체 측정 red; 관계/경조사/가족 예식/기념/종교활동 pink; 육아 purple; 문화/취미/기타 놀이 teal; anything else grey. Bars are filled with white or dark text by luminance; chips carry a coloured dot; future records are drawn at 55% opacity"),
);

C(h2("14.8 Search"));
C(p("Google’s model with the Search page’s 상세 검색. The box sits in the toolbar; ▾ opens 기간 (two dates with their own 초기화), 필드 조건 (AND) rows with the Search page’s twelve fields and labels, and 제외 단어 (Google’s “Doesn’t have”). A search is a view of its own in the address (?view=search&q=…&cond=field:value|…&not=…&sfrom=…&sto=…&prev=month); entering it adds a history step, refining replaces it; ← or Escape returns to the view it came from. The filter panel applies."));
C(table(["Rule","Detail"],[
  ["Matching","CONTAINS, case-insensitive, over the Search page’s 23 text fields for the main box, or the one field of a condition row. Words separated by spaces must ALL appear; “quoted phrases” stay together; 제외 단어 removes records containing any of its words. Not fuzzy — and so 대변 also matches 대변 실패"],
  ["Order and limit","Newest day first, each day’s records in time order. Up to 2,000 matches are fetched newest first and cut exactly by display date; the latest 200 are shown. Above 200 (or 2,000) a line says so and suggests a date range, as Google does"],
  ["Dates","A match must START on a display date inside 기간"],
  ["Speed","Measured on real data: ~0.27 s for a month-bounded search, ~1.2 s for 체중 across every year (2,000+ matches). A text index is the remedy if it ever feels slow"],
],[1800,7560]));
C(spacer());

C(h2("14.9 Verified Values"));
C(table(["Check","Result"],[
  ["Bowel movements, July 2021, events API in Seoul time","39 — equals the Bowel Summary"],
  ["Same month in London time","36; the first record 08:11 KST reads 00:11 BST on 1 July"],
  ["Long-record branch","주역 역전 appears in December 2019 with dates 2019-01-09 → 2020-04-28"],
  ["Diagnostics, 2019–2026 samples","noStart 0, noOffset 0"],
  ["Search: 활동명 대변, July 2021, Seoul","42 (39 + 3 대변 실패); with 제외 단어 실패, 39"],
  ["Search: “여름 휴가”, July 2021","6 — five all-day 휴가 records (26–30 Jul) and the 여행(기간) 부산 본가 방문"],
  ["ISO weeks","2021-07-05 → W27; 2021-01-01 → W53 (of 2020); 2025-12-29 → W1; 2026-09-28 → W40"],
],[4000,5360]));
C(spacer());

C(h2("14.10 Sheet Anomalies Found"));
C(p("Records whose end is before their start (drawn as points until corrected in the sheet): 6ab7da3f5ef99b2c70d6c1eb and 6ab7da3f5ef99b2c70d6c1f4 (December 2019), 6ab7da445ef99b2c70d71fd8 (July 2021), and three in 2025 whose ids are listed by /api/calendar?from=2025-01-01&to=2025-12-31 under diagnostics.endBeforeStartIds."));

// ===== 15. DATA ENTRY (PHASE 5) =====
C(h1("15. Data Entry (Phase 5, v4.15–v4.20)"));
C(p("Started 19 Oct 2026. The live plan, with its risk register and next steps, is the Data Entry Plan document (" + "https://claude.ai/code/artifact/1061a843-f14f-4b79-bef0-d34608dc3c1e" + "); this section records what was agreed and why. Target: cutover on or before 1 January 2027."));
C(h2("15.1 Stages"));
C(table(["Stage","Truth for logs","What happens"],[
  ["1 · Master lists","Spreadsheet","Every supporting collection leaves the migration and is edited on admin pages in production (one generic table editor rather than ten pages). The database becomes their truth; the sheet’s master tabs are kept in step by hand, and the migration’s refusal of an unknown value is the reminder"],
  ["2 · Building the app","Spreadsheet","Hyoje keeps entering in the sheet. Added: a Staging tab and Staging migration (records waiting for the server only; rows cleared by hand after a successful run; each record also stays in the year tab), an edit feature (changes mirrored in the sheet by hand, with a change list that must be ticked off before any full migration), a disposable test database ((v4.23) refreshed from the nightly backup by restore-test.yml; local dev reads it), and the entry app writing only to the test database, compared with production after the same records are migrated"],
  ["3 · App in production","Database","At cutover the app writes to production. The sheet is frozen; a nightly export writes the database to an export spreadsheet from day one, layout as close to the original as possible. Fallback when the app fails: Active sheet → Staging → server. No separate stabilising stage"],
],[2000,1600,5760]));
C(spacer());
C(h2("15.2 Decisions"));
C(
  bullet("The app is independent: it never reads or writes the sheet. The sheet is Hyoje’s own tool (19 Oct)"),
  bullet("One flexible entry form, like a sheet row (20 Oct): choosing an ACTIVITY opens its usual field groups and sets its required fields (대변 must have bowel data); any group can be added to any record, and no activity or category has a page of its own. The rules are per activity, with the category’s rules as the fallback for new or rarely used activities (23 Oct — a category is too coarse: 생리 holds 대변, 수면 and 대변 실패). They are data, seeded from the survey (§15.4) and edited on an admin page"),
  bullet("Offline-first installable web app (PWA) in the existing Next.js project; the phone is Android, so waiting entries upload in the background when a signal returns. Each entry gets its ID on the phone, so a retry never duplicates; airplane mode works the same way"),
  bullet("Time zones: the phone’s zone is only the default; start and end zones are set separately per record (a flight can use departure and arrival zones; a future schedule the zone where it happens); the offset comes from the zone and the date"),
  bullet("Cutover on any day, at a quiet moment so no record straddles it; records starting before it belong to the sheet"),
  bullet("Year rollover: until 31 Dec daily records go in the 2026 tab. In early January 2026 is merged into ~2025, which is renamed ~2026 (archive, never for daily entry), and a 2027 tab is added; the migration reads its tab names from a setting, done before then. If the app is live by then, the sheet takes no daily records. (v4.23) Built 26 Oct, brought forward: the tab names come from the Archive file, checked against the stored archive year; npm run migrate -- --full --rollover after the merge (§11.8)"),
  bullet("Test database fargaze-log-test on the same cluster; production holds 62 MB of data (about 15% of the free tier), so a full-history copy fits"),
  bullet("Backups first: shipped 22 Oct (§12.8)"),
  bullet("(23 Oct) The category → activity structure keeps changing, so the UI is flexible but the data precise: a record’s activity must exist in the activity list. A new activity is created only on the master admin page, never from the entry form. Renaming, merging or deleting an activity or category there is applied to the historical records too; before cutover the same change must also reach the sheet, or the next full migration undoes it"),
  bullet("(23 Oct) Open activities (the History sheet) and future plans (the Future sheet) are not migrated today; the entry feature must cover both. How open activities are handled is still to be designed"),
  bullet("(23 Oct, open) 심리 측정, logged in the Happiness tab: recommended as one more field group in the entry app before cutover, with a one-off import of the Happiness history; no column insertion in the sheet during the build (it would touch five tabs, the Calendar script’s write-back numbers (§13.5), the migration’s column map and the survey)"),
  bullet("(23 Oct) Exchange rates: the sheet is correct. The server reads no rates today, because each record stores both amounts"),
  bullet("(24 Oct) The migration will REFUSE, and report, any record whose value is not in the database’s list — activity + category, cost detail + category, alcohol item + unit, reference values — not only ingredients and bowel values as before (#67 step 4, done 25 Oct: also time-zone codes and currencies, every list with records). One refused row stops the whole run before anything is deleted. Tighter, mandatory integrity replaces the sheet’s loose checks"),
  bullet("(24 Oct) A change not yet ticked as repeated in the sheet BLOCKS every migration run, including the daily one; no override (#67 step 4). (v4.33) Ended with the freeze, 14 Nov: nothing waits for the sheet (§15.8.5)"),
  bullet("(24 Oct) An activity name is unique across all categories (§6.2)"),
  bullet("(24 Oct) Rename, merge and move change past records for activities and cost categories first; ingredients, alcohol items, bowel values, people categories and place names follow later. Hyoje’s planned people-category clean-up: 친목 → 친구 (가족|친목 → 가족|친구), 업무친목 → 업무친구, 업무지인 → 업무친구"),
  bullet("(24 Oct) Reference lists for drink notes, food notes and alcohol items retired (§6.3)"),
  bullet("(24 Oct) Record time-zone offsets are kept for good: each is a fact about its moment (including summer time), the list’s offset is only the default for new entries, and recomputing from zone rules could drift"),
  bullet("(25 Oct) Any admin feature that changes past records (rename, merge, later the edit feature) is tried on fargaze-log-test first, then used in production. Until the test sync (#69) exists, the test database is refreshed with the restore-to-test workflow and .env.local is pointed at it. (v4.23, 26 Oct) #69 reduced by Hyoje: the sync was only a way to check test data, and the pages already show it — local dev (next dev) reads fargaze-log-test from .env.development.local, the scripts still read .env.local (production), and test is refreshed by restore-test.yml. So ‘test first’ is: restore → npm run dev → test; no switching"),
  bullet("(25 Oct) The names the site’s code looks for are locked for now. Before demo data in English, they move into a per-user setting (which activity means sleep, bowel, reading …) read by both the pages and the lock. (v4.43) Done: they are per-user settings (§15.16) and the locks are gone — a rename moves the setting instead"),
);
C(h2("15.3 Order of work"));
C(
  bullet("1. Nightly backups and a rehearsed restore — done 22 Oct"),
  bullet("2. Read-only survey: master tabs and the sheet columns that use them, typed vs formula columns, which columns each activity uses — done 23 Oct (§15.4)"),
  bullet("3. Master lists out of the migration; generic admin editor in production — steps 1–4 and 6 done 25–26 Oct; rename for the reference lists done 8 Nov (§15.5.11); ingredients, alcohol items and bowel values after cutover (§15.5)"),
  bullet("4. Staging tab and migration, with the duplicate and year-tab checks — done 26 Oct, tested on fargaze-log-test, then production (§11.7)"),
  bullet("5. Test database — (v4.23) reduced 26 Oct: local dev on fargaze-log-test via .env.development.local, refreshed by restore-test.yml; no sync script. Done"),
  bullet("6. Edit feature with its change list, test then production — designed 26–27 Oct; steps 1–3 of 5 done (§15.6; step 3, the edit page, 7 Nov)"),
  bullet("7. Entry app: offline, all field groups, on test; the comparison report"),
  bullet("8. Nightly export to a spreadsheet, proven on test — done 13 Nov (§15.8)"),
  bullet("9. Year rollover setting (before January) — brought forward and done 26 Oct, right after 5 (§11.8); reminders set for 12 Dec, 1 Jan and 2 Jan"),
  bullet("10. Cutover — the sheet frozen 14 Nov (§15.8.5); the rollover dropped (12 Nov)"),
);
C(h2("15.4 Sheet Survey (23 Oct)"));
C(p("scripts/survey-sheets.ts (read-only; run in WSL, ~20 s) writes myfiles/survey/survey-YYYY-MM-DD.md and .json. It reads the Active, Future and History sheets cell by cell (formulas, dropdowns, values), every tab’s formulas, the master tabs, both year tabs, and the database (find / aggregate only). Every year-tab row goes through the migration’s own row filter and rowToDocument, so the figures are what the database stores. The analysis is in src/lib/survey/sheetSurvey.ts (pure)."));
C(table(["Part","Result on 23 Oct"],[
  ["Tabs and dependencies","Active_2026Aug22: 13 tabs. The entry sheets read Activity (category formula, 10 dropdown columns), TimeDiff (offsets, exchange rates) and Cost (cost category). Calendar reads Active, Future and TimeDiff; Happiness reads Activity and TimeDiff (§4.1, §10.1.5)"],
  ["Typed vs formula","See §10.1.5 — only V–Z (duration) are not stored and must be computed by the export"],
  ["Migration","46,061 rows read, 46,060 records accepted (the other is the end-of-sheet marker); none refused; sheet and database counts match for every year × category"],
  ["Master lists","After the full re-migration (§11.6) all 21 lists match the database: cost 136, activities 254, 12 reference lists, time zones 18, currencies 3, alcohol 56, ingredients 75, bowel 24, favourite places 14, place points 343. CORRECTED 24 Oct: the survey read every master tab from row 2, like the loaders, so row 1 was never compared. Only the Cost tab had data in row 1 (통신 › 휴대폰, 101 records); it was added to the database and the tab now has a header"],
  ["Cleaned in the sheet","Accounting formats (negatives in brackets, zeros as ‘-’) changed to plain numbers; a few typing slips (text in cost cells, purchase / food amounts without an item)"],
  ["Field-group rules","Per activity (activities with 20+ records listed in the report’s §9b; all in the .json). Examples: 대변 → bowel, 수면 → sleep, 체중 → body, 식사 → foods, 음료 → drinks, 이동 → 이동, 라운드 → golf (all 100%); 음주 → alcohol 97%. Thresholds: required ≥ 98%, default ≥ 50%, on the last 12 months when the activity has 20+ records in them, otherwise on all years. Time, place, cross activity and relationship are filled for every record — the app should fill these itself rather than ask"],
],[2200,7160]));
C(spacer());

C(h2("15.5 Master Lists in the Database (WBS #67, v4.17–4.20)"));
C(p("Agreed 23–24 Oct 2026. The database is the truth for every master list; the sheet’s master tabs are kept in step by hand until cutover. One generic table editor serves all 18 lists; each list is described once in src/lib/admin/lists.ts (columns and types, unique columns, the record fields that use it, where it lives in the sheet, which columns lock)."));
C(table(["Step","What","Status"],[
  ["1","List descriptions; change log (master_change, §6.12); reference lists one document per value; read-only pages /admin and /admin/<list> with record counts, missing values (amber box) and changes since a date; gear icon in the menu; Mark repeated tick","Done 24 Oct"],
  ["2","Add, edit and delete in place, with server checks and a logged sheet step","Done 24 Oct"],
  ["3","Rename and merge for activities and cost categories: preview (records, years), the sheet steps (row in the master tab; whole-cell Find & Replace in the year tabs, Active, History and Future; for a category, column A of the year tabs too, which hold plain values), records changed in one operation, Undo until the next migration","Done 25 Oct (§15.5.4)"],
  ["4","Migration refuses unknown values (every row checked before anything is deleted; --check and --full); master loaders removed from the repo. The pending-change gate was brought forward into step 3. §11.2, §11.6, §12","Done 25 Oct"],
  ["4+","(26 Oct, beyond the plan) Gear menu with pinned shortcuts; narrow-screen menu bar; case-insensitive order; Place points: alphabet bar, records counted, rename and merge, Map and 📍 Here. §15.5.5–15.5.7","Done 26 Oct"],
  ["4++","(8 Nov, WBS 67.5) Rename and merge for the nine reference lists, records following (§15.5.11). Ingredients, alcohol items and bowel values after cutover (WBS 67.9), when the app is the truth and no sheet steps are needed","Done 8 Nov"],
  ["5","Design and WBS; Data Entry Plan","Each session"],
],[700,6860,1800]));
C(spacer());
C(h3("15.5.1 Rules"));
C(
  bullet("Every write checks the session, takes the user from the session, validates on the server and is logged (risk register #9)"),
  bullet("Edit happens in place in the table (Enter saves, Esc cancels); + Add opens an empty row at the top"),
  bullet("On a row records use, the columns records point to are LOCKED (grey): activity and category, cost detail and category, ingredient, alcohol item and unit, currency, time-zone code, bowel field and value, each reference value. Changing them is rename / merge (step 3). Every other column stays editable. On activities and cost categories these columns are open, because a change there IS a rename, move or merge and goes through its preview (§15.5.4)"),
  bullet("Favourite places (label, name) have no record count, so those columns are locked on EVERY existing row: records refer to them by name. (v4.20) Place points count records and rename like activities (§15.5.6)"),
  bullet("Delete only a row no record uses. Favourite places (no count) warn that Journeys will change; (v4.20) a place point that a favourite-place period names can’t be deleted. Never ‘rename’ by adding a row and deleting the old one"),
  bullet("A new category, group or label asks “Create a new … ?” first (confirmNew on the server)"),
  bullet("Server refusals: required value empty; a number column not a number; a duplicate (an activity name says which category holds it); a locked column changed on a used row; favourite places — zone not in the time-zone list, time not YYYY-MM-DD HH:mm, half-filled boundary, From not before To, overlap with another period of the same label; place points — not “lat, lng” or out of range"),
  bullet("Editing an alcohol conversion number or a bowel score changes past figures in Insights (they are computed from the lists). A time-zone offset or exchange rate does not: each record stores its own"),
);
C(h3("15.5.2 The Change List"));
C(p("Each change shows on its list page with its sheet step in plain words, e.g. “Cost tab: add a row 휴대폰 | 통신”, “Activity tab, column N: add 업무지인. Check the dropdown in Active BC still covers the whole column.” (the Active dropdowns read a fixed range with one spare row). Mark repeated ticks it (undo unticks); unticked changes always show, however old. /admin shows the total to repeat per list. Since 25 Oct the migration will not run while any change is unticked: it lists them and stops before deleting anything; there is no override."));
C(p("(v4.33) Since the freeze (14 Nov) nothing is repeated in the sheet: changes are saved as done, with no steps, and the list is a history with Undo (§15.8.5)."));
C(h3("15.5.3 Clean-up Done on 24 Oct"));
C(
  bullet("prepare-master-admin.ts: activity names checked (three ~2025 records sat under a second category; fixed below), reference lists converted (71 values), unique-name index built"),
  bullet("One-off scripts, each with a dry run (delete them once applied; oneoff-fix-orphans.ts was still in the repo at v4.17): 시험 split (6 records); ~2025 fixes — 운동 › 나들이 → 육아, 비용 지불 › 주식 세금 납부 → 재테크, 낮잠 › 수면 → 생리, alcohol 기억 안남 → 소주; orphans — cost 2022-11-07 → 패션 › 기타 잡화, 2019-09-28 → 식음 › 음료, 2020-06-13 → 의료비/건강 › 치료, 2021-06-07 carbs l → L and fat h → H, 2022-02-04 people method 웹콜/대면 → 웹콜 (6) | 대면 (3); historical-fill ingredients 기타해산물 → 기타 해산물 (27), 야채 육수 → 채소 육수 (65), 춘장 → 짜장 (25); added 통신 › 휴대폰, people category 업무지인, SGD at 1,048 KRW. The same fixes were made in the sheet"),
  bullet("scripts/check-master-orphans.ts (read-only) lists, for every list, values used in records but missing from it, with years and dates; after the clean-up only 생활 › 선물 (2026-08-29, already fixed in the 2026 tab) remained, to clear with the next daily migration"),
);
C(h3("15.5.4 Rename, Move and Merge (step 3, 25 Oct)"));
C(p("For activities and cost categories, past records follow. The code is src/lib/admin/rename.ts; routes POST /api/admin/lists/<slug>/rename (preview, or apply with the preview’s record count) and POST /api/admin/changes/<id>/undo."));
C(table(["Change","How it is made","Records"],[
  ["Rename","Edit the row, change its name","Every record with the old name takes the new name; the category of each record is left as it is"],
  ["Move","Edit the row, change its category","Every record with that name takes the new category"],
  ["Merge","Edit the row, type the name of another row","Records take the other row’s name and category; the old row is deleted"],
  ["Rename a category","‘Rename a category’ button, new name","Every row and record of that category"],
  ["Merge categories","Same button, the name of an existing category","Every row and record joins the existing category"],
],[2000,3200,4160]));
C(
  bullet("Preview first: record count, years, 2026 vs earlier, warnings (new category, merge deletes a row, records with this name under another category, Calendar settings that follow) and the numbered sheet steps. Confirm sends the preview’s count; if the records changed meanwhile, it refuses and asks for a new preview"),
  bullet("Records follow by the row’s unique column (activity name, cost detail), as a whole-cell Find & Replace does in the sheet, so the two stay the same"),
  bullet("One transaction: the list, the records, the Calendar settings (category colour and hidden tick; hidden activity names) and the master_change entry, with the record IDs"),
  bullet("Sheet steps: the master-tab row; Find & Replace with Match case and Match entire cell contents, one range at a time — archive 2026 and ~2025 from row 4 (expected counts given), Active, History and Future from row 3. A move can’t be done with Find & Replace: filter by the name, type the category in the visible cells with Ctrl+Enter, then check the filter list (a check catches hidden rows filled by mistake). Activity column A in the entry sheets is a formula, so only the archive tabs change there; cost category AH is typed everywhere"),
  bullet("Undo: puts back the same records, matched by the saved IDs, and the list row (a merged row returns with its own ID). Refused when any of those records is gone or changed (a migration makes new IDs), when the old name is back in the list, or when the target row is gone. A merge can be undone only before it is ticked, because the sheet can’t tell its rows apart afterwards. Undone before the tick: nothing to do in the sheet; after: the reverse steps are listed"),
  bullet("Locked: 수면, 대변, 독서(기간), 공부(기간) and the categories 생리, 이동, 운동, which the site’s code looks for by name (Sleep, Bowel, Insights stats, Transport, Journeys, Exercise, the Calendar’s reading row). Shown as 🔒 Locked and greyed out in the category list; the server refuses them too"),
  bullet("Tested on fargaze-log-test (25 Oct): rename, undo, checks in Atlas. In the cloud: 23 checks with in-memory models"),
);

C(h3("15.5.5 Gear Menu, Narrow Screens and Order (26 Oct)"));
C(
  bullet("The gear icon opens a small menu: All master lists, then the pinned lists. Each list on /admin has ☆ / ★ in front; tapping it pins or unpins at once (put back if the server refuses). Pins are kept per user in admin_settings (§6.13), so phone and desktop show the same menu; shortcuts follow /admin order. Esc, a tap outside, or moving to another page closes the menu"),
  bullet("Narrow screens (under 520 px, e.g. the Galaxy Z Fold 6 outer screen, about 344 px): the menu bar hides the FARGAZE word and puts the links closer, so it fits. It used to be wider than the screen, which made the browser zoom the whole page out and left an empty strip on the right of every page. Wider screens are unchanged"),
  bullet("Every list sorts with case ignored and accents kept (collation { locale: ‘en’, strength: 2 } in GET /api/admin/lists/<slug>): cardfactory before Courtyard; Latin before Korean, as before"),
);

C(h3("15.5.6 Place Points: Records, Rename and Merge (26 Oct)"));
C(
  bullet("Alphabet bar above the table for lists with indexBy (place points): All · ㄱ–ㅎ, then A–Z · #. Korean by first consonant (까치산 → ㄱ), Latin with accents dropped (Éclair → E), anything else #. Empty letters are greyed; it works with the search box. Source is no longer shown (values kept; sheet steps leave column C empty); Note is narrow (cut with …, whole on hover) and not searched (noSearch)"),
  bullet("Records column: records with the name in Place (location.activity, sheet AA), From (transport.from, BE) or To (transport.to, BF), each counted once; hover shows Place · From · To. viaFavorites: a record that says 집 / 회사 / 사이트 / 내차 counts for the place that label meant then — Place and From at the record’s start, To at its end, as Journeys resolves them (true instant = datetime − offset; (v4.29) an all-day record counts as 12:00 on its local date in its own zone — the midday rule, agreed 7 Nov — before that it kept the label). The resolution is a $switch over the favourite-place periods inside the aggregation"),
  bullet("refuseUnknown: false — names in records without a point are normal (and 집 … are labels), so there is no amber box and the migration does not refuse them (checkRecords.ts and check-master-orphans.ts skip the list)"),
  bullet("Rename and merge as for activities (src/lib/admin/renamePlace.ts; rename.ts hands place points over): a new name renames (the point stays); the name of another row merges (that row’s point and note win; the distance between the two points is shown). The name changes on its own: a change that also moves the point or edits the note is refused. Records follow where the name is written; favourite-place periods that name it are renamed in the same transaction, so records that say 집 follow with them (they are not in the preview’s count). Sheet steps: PlaceCoord row; FavoritePlace column B when needed; Find & Replace in AA, BE and BF — archive 2026 and ~2025 from row 4 with expected counts per column, Active, History and Future from row 3"),
  bullet("Undo: record IDs kept per field and the favourite-place IDs (master_change.extra { fieldIds, favIds }); a merged row comes back with its own ID, point, note and source. Same limits as activities: until the next migration, a merge only before it is ticked"),
  bullet("Delete: refused when records use the place, and (write.ts) when a favourite-place period names it, even with no records yet. (v4.29) Records are counted as the Records column counts them (computeUsage over all points), so a point named like a favourite label — Morrisons, with the label Morrisons → Morrisons Weybridge — can be deleted unless a record outside the label’s periods still needs it"),
  bullet("Counting (usage.ts, v4.20): Atlas’s free tier caps a $group at 100 MB and ignores allowDiskUse, and collecting record IDs per name broke on place points. Lists whose specs open no arrays now count instead — one spec by value; several single-column specs (place points, time zones, nutrient levels) in one pass that takes each record’s values as a set. Lists that open arrays (ingredients, alcohol, bowel, people) keep record IDs. Checked against a brute-force count on fake data with mingo, including the favourite-place resolution"),
  bullet("Tested on fargaze-log-test by Hyoje (26 Oct): counts, delete refused, merge, Atlas, Undo, rename. In the cloud: 30 checks with in-memory models"),
);

C(h3("15.5.7 Map and 📍 Here (26 Oct)"));
C(
  bullet("A list with a point column gets a Map column after it. Map opens a pop-up (src/app/admin/_components/PointPicker.tsx) with Google Maps at street level, Map / Satellite, the point as a pin: drag it or tap the map. It shows the new point (6 decimals) and how far it moved. Apply this point saves it as an ordinary edit (PATCH, logged with its sheet step); it stays disabled until the pin has moved"),
  bullet("In the row being edited or added: 📍 asks the device for its position (Geolocation API, high accuracy, 15 s; needs https or localhost and the user’s permission) and opens the map there with ±accuracy (a note above ±50 m); Use this point puts it in the Point box, and Save saves as usual. Map there works the same; an empty point starts on Weybridge. The pop-up has its own 📍 Here"),
  bullet("Google Maps, not OpenStreetMap: Hyoje found OpenStreetMap’s quality poor. A pin the user places is the user’s own data, so it is kept as is (Google’s terms concern its geocoding results and copying its map data). No OpenStreetMap round trip: it would move the point to the nearest mapped object"),
  bullet("The pin is Google’s classic Marker: AdvancedMarkerElement needs a Map ID. It logs a deprecation notice in the console; it is still supported. The loader moved from JourneyMap.tsx to src/app/_components/google-maps.ts, shared by both maps; the key still comes from /api/maps-key"),
);
C(spacer());

C(h3("15.5.8 Search, Tapped Places and No Sheet Steps (5 Nov)"));
C(p("After Hyoje’s holiday: 📍 Here was easy for a place he was at, but a place visited earlier was hard to add."));
C(
  bullet("Search above the map: suggestions as you type, biased to what the map shows (Places API (New), AutocompleteSuggestion with a session token); picking one moves the pin there (zoom 18) and shows its name and address. Needs “Places API (New)” on in Cloud project fargaze-log and allowed on the browser key; without it an amber note says so and the map still works"),
  bullet("Tapping a place’s icon on the map selects that place (clickableIcons; Google’s own pop-up is stopped; Place.fetchFields) and replaces a searched one. Tapping an empty spot or dragging only moves the pin; the selected name stays"),
  bullet("Nothing applies until the main button. A ‘Use this name’ tick box under the selected place — ticked when the Place box is empty, unticked when it already has a name — turns the button into ‘Use this point and name’, which fills both and closes (Hyoje: a separate Use this name button that acted at once was inconsistent). From a saved row’s Map button there is no tick box: changing the name there would be a rename"),
  bullet("No sheet steps for place points (Hyoje agreed 5 Nov): nothing reads the PlaceCoord tab any more, so an add, move, note or delete is logged already ticked (‘Nothing to do in the sheet’; SheetPlace.tabUnused, write.ts logged()). A rename or merge of a name that records or favourite periods use still has its tick, with only the AA / BE / BF and FavoritePlace steps — otherwise a full migration would quietly bring the old name back (place names are not refused when unknown). A rename with no records is logged ticked, and its Undo needs nothing either"),
);
C(spacer());

C(h3("15.5.9 Place Details: “A - B” (agreed 5 Nov, built 7 Nov, v4.28)"));
C(p("Hyoje’s convention from his trip: in a place name, “A - B” means A has a point and B — a hotel room, a golf course’s course, a department store’s shop — does not. His old records don’t follow it yet; he will tidy them with the edit feature."));
C(
  bullet("The separator is exactly “ - ” (space, hyphen, space), so ‘Saint-Denis’ stays one name"),
  bullet("A record uses the point of the longest name that has one: drop “ - …” parts from the end until a name with a point is found. ‘Harrods - Food Hall - The Steak House’ uses ‘Harrods - Food Hall’ if that has a point, otherwise ‘Harrods’; an exact point always wins, so old names with their own point keep working"),
  bullet("The same for Place (AA), From (BE) and To (BF), and for favourites: ‘회사 - 회의실’ uses the point 회사 had at that time"),
  bullet("Place points: each record counts once, under the point it uses (‘12 (5 with details)’); ‘A - B’ is not a missing point when A resolves"),
  bullet("Renaming a point renames everything under it (Harrods → Harrods London also changes ‘Harrods - …’); the sheet step is a regular-expression Find & Replace that matches the name alone or followed by “ - …”"),
  bullet("The entry app (#71) has two boxes, Place (picked from the points) and Detail (free text); the sheet keeps “A - B” in one cell"),
  bullet("(v4.28, built) One helper for all of it, src/lib/places/details.ts: pointNameFor (the longest name with a point), withFavorite (a label at the head: ‘회사 - 회의실’ → ‘<the real 회사> - 회의실’), underFilter (MongoDB ^A( - .*)?$). Counting is one $group by the three resolved values; the longest-name rule runs in code, so a record with ‘A - B’ in Place and ‘A’ in To counts once"),
  bullet("(v4.28) A rename carries child points too (‘Harrods - Food Hall’ → ‘Harrods London - Food Hall’) and favourite periods whose name is under it. Refused: a child landing on a name another point already has — a merge included, the message names it — and a new name that starts with the old one and “ - ” (everything under it would change too). Sheet step: Find ^A( - .*)?$, replace A′$1, with ‘Search using regular expressions’. Undo reverses the head swap on the same records"),
  bullet("(v4.28) Journeys: From and To count as the longest form that is a favourite label or has a point, so legs join, 집 ends a journey and workplaces are found as without the detail (Hyoje puts no details in From / To; this is in case); map routes are grouped by point; only a name where no part has a point is missing"),
);
C(spacer());

C(h3("15.5.10 Place Points Page Tools (v4.28, 7 Nov)"));
C(p("Asked for by Hyoje on 7 Nov to find and fix names with no point. The page only; the other lists are unchanged (lists.ts page: hideColumns, changedColumn, foldable, missingPoints)."));
C(
  bullet("Note left out of the table (its box stays in the edit row); a Changed column: when the point was last added or edited, ‘Added …’ on hover, sorted newest first on the first click. Points loaded by the old PlaceCoord migration all carry that run’s date"),
  bullet("Foldable parts, each with ▸ / ▾: Places (open), Changes since, Missing points and Excluded (folded); remembered per list on the browser (localStorage). Missing points and Excluded load only while one is open"),
  bullet("Places rows with details: ‘▸ (N with details)’ opens the names logged under the point, each with its count and Rename"),
  bullet("Missing points (GET /api/admin/lists/place-coord/missing?months=3|6|12|all; London date, local start dates): names in Place, From and To with no point under the longest-name rule, favourite labels resolved; listed under A (‘+N with details’, which opens each name as logged). Columns: Name, Records (by field on hover), Last used, then + Add point (the Add row with the name filled in), Exclude, Rename. A bare favourite label (an all-day record, or no period covering it) is left out: it needs a period, not a point"),
  bullet("Exclude (a car in Location: 내차, 민아 차, 렌터카 …): the name — and everything under it — leaves Missing points; Excluded lists it with its records in the same period, last used and when excluded, and Put back. Kept in admin_settings.pointExcluded (§6.13), so phone and desktop agree; records, counts and the sheet don’t change. Hyoje does not want Location filled automatically for 이동: the app can’t know whose car, or where he is between two cities"),
  bullet("Rename a name with no point (POST …/missing { rename: { from, to }, expectRecords? }; without expectRecords, the preview): exactly that text in Place, From, To and favourite periods; the preview gives the records by tab and field, which point the new name will use, and how many records already say it (they join); the sheet step is Find ^X$ → Y. One change-list entry (place-coord, rename, plan mode ‘name’) with Undo until the next migration. Refused: a name that has a point (rename it under Places), a favourite label, a name no record says exactly. Cases: ‘Brooklands College 302’ → ‘Brooklands College - 302’; the old front-nine / back-nine names ‘Farleigh Golf Club Blue - Yellow’ → ‘Farleigh Golf Club - Blue > Yellow’"),
);
C(spacer());

C(h3("15.5.11 Reference Lists: Rename and Merge (WBS 67.5, v4.30, 8 Nov)"));
C(p("Asked for by Hyoje on 8 Nov: People types change from an activity perspective to a person perspective (친목 → 친구, 업무친목 → 업무친구, 업무지인 merged into 업무친구; 경조사 split record by record later on the edit page). The nine reference lists (Cross activity, Relationship, Nutrient level, Food type, Transport purpose / method / return type, People method / type) now have recordsFollow; the logic is src/lib/admin/renameRef.ts, which rename.ts hands them to in preview, apply and undo (as for place points)."));
C(
  bullet("Edit a value and type a new one: a value the list lacks renames the row; a value it has merges into it — the old row is deleted and its records take the kept value. Records are changed, never deleted. Preview first (records by tab, warnings, numbered sheet steps); one change-list entry; Undo until the next migration, a merge only before it is ticked"),
  bullet("Record fields per list come from the list’s usage spec: scalar paths (Nutrient level: food.carbs, food.fat and food.spiciness — sheet AM, AN, AO) and people (people.method BB, people.category BC, every person with the value)"),
  bullet("Locked both ways — not renamed, and nothing merged into them — because the code looks for them: Relationship 혼자 / 함께 / 타인; People method 타인 (the Relationship formula); Transport purpose 출근, 귀가; Transport method 도보, 기차, 비행기; Return type 근무 후 귀가, 퇴근길 식사 후 귀가, 퇴근길 볼일 후 귀가, 업무회식 후 귀가, 친목모임 후 귀가; Meal type 아침, 점심, 저녁; Cross activity 골프. A | in a new value is refused (it separates people groups)"),
  bullet("People combinations: the People lists also hold rows like 가족|친목 with no records — the sheet’s BC dropdown offers them to enter two groups at once; the migration checks each part. Renaming 친목 renames every combination with it as one | part; one that then equals another row is deleted (merged). Hyoje keeps them until cutover (8 Nov); after cutover the app enters groups separately and they can go"),
  bullet("Sheet steps: the Activity tab column (change, or remove and move up on a merge; combinations too); a whole-cell Find & Replace per scalar column; for BB / BC a regular expression (^|\\|)value(\\||$) → $1new$2 that matches the value only as a whole part, with the count per tab for the first and the second run (Sheets replaces one of two neighbouring parts per run). A merge can leave two neighbouring groups with the same method and type (업무친구|업무친구): left as it is, because the migration reads it as the same people; the preview says in how many records"),
  bullet("Undo: master_change.extra.hits keeps, per record, the scalar paths and the people positions the change wrote, so a merge’s Undo puts back only those (a person who already had the kept value stays). Refused when any of them no longer holds the new value (a migration or an edit since)"),
  bullet("Drinking’s fixed colour for 친목 also applies to 친구"),
  bullet("Tested by Hyoje on fargaze-log-test and in production on 8 Nov: 친목 → 친구 (1,490 records), 업무친목 → 업무친구 (85), 업무지인 merged into 업무친구 (92); sheet steps repeated and ticked"),
);
C(spacer());

C(h3("15.5.12 Ingredients, Alcohol Items, Bowel Values: Rename and Merge (WBS 67.9, v4.37, 25 Nov)"));
C(
  bullet("The same flow as the reference lists (§15.5.11): on /admin/ingredient, /admin/alcohol or /admin/bowel, edit a row and type a new name — a rename; type a name the list has already — a merge into that row (the old row is deleted; its records take the kept row’s group, conversion or score). Preview with the records counted by tab; Confirm; one change-list entry; Undo while the records still hold what the change gave them. Used or not, a name change goes through the preview"),
  bullet("What a name is: ingredients — Ingredient (level2; the group is an ordinary edit); alcohol — Item + Unit together (one row is one item in one unit, so renaming 맥주 in three units is three renames); bowel — Value within its Field (the Field box is grey on an existing row, fixedOnEdit + fixedWhy, 25 Nov). The name changes on its own: other columns in a second save"),
  bullet("Records: ingredients in food.foods[].ingredients and food.drinks[].ingredients (after a merge a list holding both names keeps the kept one once); alcohol in food.alcohols[] (item and unit); bowel in bowel.amount, bowel.quality[] or bowel.characteristics[] (merged arrays hold the kept value once). OPEN PLANS (log_plan) follow too, so they still save; done and deleted plans don’t. The form’s saved suggestion lists (entry_cache) are cleared"),
  bullet("Refused: 편하게 / 급하게 / 힘들게 (bowel characteristics), both ways — the Bowel insight looks for them; their Value box is grey while the score stays editable (codeLockKeyOnly). Warned: a bowel QUALITY value renamed out of the insight’s order (QUALITY_ORDER in insights/bowel.ts and BowelWidget.tsx) goes after 설사 until the code learns it"),
  bullet("Undo keeps, per record and plan, the exact fields before and after (extra.hits). Refused when any record has changed since; plans that changed since stay as they are. A merge’s Undo re-creates the row under its old id"),
  bullet("To see an ingredient’s records (25 Nov): Calendar search → 상세 검색 → 재료 (food and drink ingredients; FIELD_PATHS in calendar/search.ts maps it to both paths). Plans are found too"),
  bullet("Code: src/lib/admin/renameItem.ts (isItemList, previewItemRename, applyItemRename, undoItemChange), dispatched from rename.ts; lists.ts marks the three lists recordsFollow. Not tested against a real database from the cloud: test on fargaze-log-test first"),
);

C(h2("15.6 The Edit Feature (WBS #70, v4.24)"));
C(p("Changes and deletions of existing records, made in the app and repeated in the sheet by hand until cutover. Agreed with Hyoje on 26–27 Oct. Editing is more than half of the entry app (#71): the same form will add new records."));
C(h3("15.6.1 Decisions"));
C(
  bullet("The record keeps its own shape (27 Oct). The database already holds lists of objects — each food with item, amount, unit, note and ingredients; each person with method, type and person. The sheet’s comma lists, | groups and + exist only in the sheet, because a cell can’t hold a list. Going from the sheet to the database loses some of that text (‘A+B’ becomes two foods with the amount halved; ‘등’ is dropped), so the database can’t rebuild the sheet’s exact cells, and edits don’t round-trip through a row. The nightly export (#72) gets its own record → row, as close to the sheet as possible, and may differ only where the sheet can’t hold the shape"),
  bullet("The checks run on the record. Refused: no activity or one not in Activities; no start date; a date or time that isn’t one; a date without a time zone; an end time without an end date or without a start time; end before start; any value not in its master list (unknownValues, the migration’s rule: activity with category, cost layers, currency, alcohol item with unit, ingredients, bowel values, time zones, every reference list); item, amount and unit missing any of the three — purchases, drinks, foods, alcohol, exercise (Hyoje, 27 Oct); a food or drink added or changed with no ingredients; a cost without its KRW amount or either category layer, or a foreign amount without its currency (or the reverse); a 귀가 trip to 집 without a return type (Hyoje, 27 Oct); a number field that isn’t a number; another record with the same activity, title, start and end (the Staging rule); nothing changed; the record changed since it was opened (409); until cutover, a character the sheet splits that cell on (SHEET_IS_TRUTH in src/lib/records/edit.ts) — as the migration reads it: ‘,’ in every list column; also ‘+’ in food, drink, alcohol and exercise items; also ‘| ( )’ in food and drink items (ingredients); ‘,’ and ‘|’ in a person’s name, method and type (people groups). ‘+’ and ‘(’ in purchase items and notes are plain text (corrected 27 Oct: the first rule refused 1,291 old purchases such as ‘올리브유+와인’ and 50 wine notes)"),
  bullet("The Staging migration applies the same rules to every Staging record, as new records (newRecordRules, §11.7, 28 Oct); the full migration doesn’t, because it rebuilds old records"),
  bullet("A rule an old record already breaks doesn’t block an edit that leaves that part as it was: it shows as a warning (‘as before’); new or changed parts must pass. Warnings also: a start time with no end time — saved as an open record with no duration, for the ongoing and planned records of #71 (Hyoje, 27 Oct). Not checked, as in the migration: place names, free text, and which field groups an activity needs (#71). scripts/check-record-form.ts lists old records that break a rule"),
  bullet("A start or end the form leaves as it was is kept as stored — date, time, zone, offset, datetime — and so is the duration when both are; only a changed point is worked out again. Found by check-record-form.ts on production (27 Oct): 28 records have broken times (end before start, an end year 0, ‘8:045:00 오후’, ‘21-01-26’); recomputing them would have shown change lines nobody made. Empty lists are stored as [] (the database’s array default); a list entry’s own _id carries no data"),
  bullet("Weekdays are calculated, never entered (Hyoje, 27 Oct): the same check found 4,351 stored weekdays that didn’t match their dates, and some 2026 records saying ‘Fri’. weekdayOf (transform.ts) gives 일–토 from the local date — already the date in the record’s own zone. The migrations no longer read columns L and S; the form has no weekday field and sets it on every save; the change list has no weekday lines; the entry app (#71) has no weekday field. One full migration recalculates every record"),
  bullet("Calculated by the server, as the sheet does: the category from the activity list, weekdays, all-day, duration, and the offset — kept when the zone, date and time are unchanged (§15.2), otherwise the zone code’s offset from the Time zones list, as the TimeDiff tab gives it. Each code has one offset: GMT and BST are separate codes (corrected 27 Oct: the first build used the IANA zone’s rules, which would give BST +0 in winter). The same time written differently (09:00) keeps the stored text"),
  bullet("Each save is one change-list entry (master_change, list records, kind edit; a delete is kind delete, an undone delete add) with one Mark repeated tick. While unticked it blocks migrate and staging like a list change; the gate lists it by title"),
  bullet("A record whose start moves to another year tab: delete the row there, add it to the new tab"),
  bullet("Delete moves the record whole to log_trash (§6.14). Undo: an edit, while the record is as the edit left it; a delete, unless a migration has rebuilt that year since (every record of the year was then created after the delete) or another record now has the same key. Undo after the tick is its own entry with the reverse sheet lines"),
  bullet("A record changed since it was opened is refused (409): the save sends the updatedAt it read"),
  bullet("Test database first (local dev reads it, §15.2), then production"),
  bullet("(v4.27, 5–7 Nov, from Hyoje’s testing) Relationship is calculated, never typed: the sheet’s formula in G — =IF(BB=\"타인\",\"타인\",IF(BB>0,\"함께\",\"혼자\")) — on the People method cell BB (relationshipOf, src/lib/records/relationship.ts). The sheet writes a method (or type) shared by every group ONCE (BB ‘타인’, BC ‘가족|친목’; the migration gives it to each group), so the code does the same (oneIfSame) — first built as ‘타인|타인’, which wrongly gave 함께 for 246 가족 기록 records. The form shows Relationship read-only (‘Follows People’)"),
  bullet("(v4.27) More refusals: a people group with no name (82 old 회의 records have one: a warning when left as they are); a journey ADDED to a record that had none without From, To, Purpose and Method; a record whose activity category is 이동 without its whole journey — Staging rows too (newRecordRules); an old one left unchanged warns. Editing an existing journey of another activity keeps the old rules"),
  bullet("(v4.27) Cost: no currency — the KRW amount is typed; a currency — the foreign amount and a rate are typed, KRW = round(foreign × rate) and is read-only (in Active a foreign-cost line has a formula in AD, so the change table marks AD calculated). The rate starts from the Exchange rates list, or for a saved cost from its own KRW ÷ foreign, so an untouched cost never changes; it is used for that record only and not stored — no rate history (Hyoje, 5 Nov)"),
  bullet("(v4.27) Body: the scale gives weight, muscle mass and body fat %; body fat (kg) = round(weight × % ÷ 100, 1), read-only; a stored value stays until weight or % change (Hyoje, 7 Nov)"),
  bullet("(v4.27) Whole meal (Hyoje, 7 Nov): a tick above Foods; one amount and unit for the meal; each food has a Portion (%) — editable when ticked, amount = whole × portion ÷ all portions; unticked, the portion is worked out from the food’s own amount. As the sheet’s ‘A+B’ with one amount, which the migration divides. Portions live on the page only; only amounts are stored; the tick is off when a record opens"),
);
C(h3("15.6.2 The Change List: One Line per Changed Cell"));
C(p("Hyoje, 27 Oct: a table, with how to find the row, the column, the original and the changed value; several changed cells in one row are several lines. src/lib/records/sheetCells.ts writes it."));
C(table(["Column","What it holds"],[
  ["Tab","The year tab (2026, ~2025 …, §11.8)"],
  ["Find the row","‘2026-10-26 (월) 19:30 · 저녁 · 회식’ — date, weekday, time, activity, title"],
  ["Column","Letter and name, e.g. ‘BD People’, ‘AT Food item’"],
  ["What changed","The line to act on: Added / Removed / Changed, naming the item — ‘Added 최정문 to group 2 (대면 · 친목), after 이창섭’; ‘양념 치킨 (1st): removed ingredient 밀’; ‘Added 김밥(김|쌀) as the 3rd item, after 떡볶이’"],
  ["Before / After","The WHOLE cell, written the sheet’s way, so the change can be placed. It is the database’s value: ‘A+B’ shows as ‘A, B’, so the row is found by date and time, not by its text"],
],[2200,7160]));
C(spacer());
C(
  bullet("Linked columns: foods, drinks, alcohol, purchases and exercise are matched by position across their columns (item, amount, unit, note …); people by | group across method, type and person. Lists are aligned by name, so an insertion or removal reads as one change, not a shift of every later item"),
  bullet("Several changes in one cell: one line each"),
  bullet("Calculated cells (category, offset) are listed too, marked calculated: the year tabs hold their values; weekdays are not listed (not read). Columns V–Z are not in the database; when the start or end changes, one line says to update them if the sheet keeps values there"),
  bullet("Moving to another tab: a ‘Delete this row from …’ line, then ‘Add a row to …’ with every filled cell. A delete: one ‘Delete this row’ line"),
  bullet("(v4.27) PLAIN LINES (Hyoje, 5 Nov: the cell lines alone read as ‘one item, one amount and one unit were removed’). plainChanges (sheetCells.ts) writes one line per real change, the way a person says it: ‘Added 라면 (밀, 고기 국물) 1 인분 to Foods’, ‘Removed 소주 2 병 from Alcohol’, ‘Foods: 김치찌개 … 1 인분 → … 2 인분’, ‘Added 민아 to 대면 · 가족’, ‘Removed 대면 · 업무 (…)’, ‘Start: … → …’, ‘Cost: 85,000 KRW → 20 GBP (36,400 KRW)’, ‘Body: … → 80.4 kg · fat 21.5% (17.3 kg)’, ‘Added journey: A → B · 귀가 · 택시 · 대중교통’ (only once whole), ‘Removed journey: …’. A different item in the same place is Removed + Added; a renamed one stays one line. Calculated values (category, relationship, offsets) are grey with their reason. Each line carries the part of the form it came from, so the edit page can put it back. sheetChange returns lines and changes; both are stored in the entry (extra.changes; entries from before 7 Nov have none and show their cell lines as before)"),
);
C(h3("15.6.3 Bulk Find & Replace (API 27 Oct–5 Nov; page built 8 Nov, v4.29)"));
C(p("A page in the gear menu, like the place rename. Fields with a master list are changed on its admin page, not here. src/lib/records/replace.ts."));
C(table(["Field","Column","How it matches"],[
  ["Title, Additional info, Online location, Other location","C, D, AB, AC","Whole value (‘Match entire cell contents’) or part of the text"],
  ["Purchase item, Purchase unit","AI, AK","Whole value of one item in the comma list, or (v4.29) part of one item’s text"],
  ["Food item, Drink item","AT, AP","Whole name of one item, or (v4.29) part of one item’s name; the ingredients in brackets stay"],
  ["Food note, Drink note, Alcohol note","AW, AS, BA","Whole value of one item’s note"],
  ["People","BD","Whole name of one person (in a | group). Added 27 Oct: Hyoje’s first example was 길동이 → 홍길동, and names have no master list"],
],[3400,1400,4560]));
C(spacer());
C(
  bullet("Filters, optional: a start-date range and an activity. The preview lists every matching record (the first 500), the before and after cell, the places changed, and the places skipped"),
  bullet("Refused: no text to find; the same text both sides; an empty name or unit; until cutover, a character the sheet splits that cell on in the new text; nothing to change. Matching is case-sensitive"),
  bullet("When the new text contains the old (James → James Potter), a place that already reads the new text is skipped, and the preview counts the skips. The sheet’s Find & Replace can’t skip, so its steps are two passes: James → James Potter, then James Potter Potter → James Potter, each with the counts to expect per tab"),
  bullet("List cells are replaced with a regular expression (‘Search using regular expressions’) that matches only a whole item: e.g. food item (^|[,\\+]\\s*)아이스커피(\\s*[,\\+\\(]|$) → $1아이스아메리카노$2; special characters in the old text are escaped. Sheets replaces non-overlapping matches, so a cell holding the same item twice in a row needs the step run again"),
  bullet("Without a filter the sheet steps are Find & Replace per tab (year tabs and the archive, with expected counts, plus Active, History and Future). With a filter, Sheets can’t limit a Find & Replace to those rows, so the steps are one line per record (tab, how to find the row, column, before, after)"),
  bullet("Apply sends the preview’s place count (expectPlaces); records changed since stop it (409). One bulkWrite in a transaction; each record must still have the updatedAt the preview read. One change-list entry: list records, kind replace, with each record’s field before and after for Undo"),
  bullet("Undo: every record must still be as the replace left it (none edited or rebuilt by a migration since). After the tick its sheet steps are one line per record — a reverse Find & Replace would also change text that said the new value before"),
  bullet("(v4.29) Part of the text for items (Hyoje, 8 Nov): inside one item’s name or unit; the text to find can’t hold the cell’s separators, and a replace that leaves an item empty is refused. Food and drink cells hold the ingredients in the sheet (아이스커피(커피,우유)), so a part replace there is refused when the text appears in any record’s ingredients — the sheet’s Find & Replace would change them too (e.g. 곡류 in 기타 곡류). Whole item is the usual choice: 씨리얼 → 시리얼 renames items called exactly 씨리얼; part would also change 초코씨리얼 and 씨리얼바. The sheet step for a part replace is a plain Find & Replace on the column"),
  bullet("(v4.29) The page, /records/replace (gear menu, under Record changes): Field (grouped Text / Items / Notes / People, with its column), Match (Whole value or item / Part of the text, where allowed), Find with values already used (GET /api/records/replace?field=&q=, most used first), Replace with, ‘Only some records’ (dates, activity), and a Preview button — not live, since a preview reads every matching record. The preview: title, records and places per tab, problems in red (they block Confirm), rows date · activity · before → after with the old text red and the new green; a row opens the record pane (GET /api/records/<id>?view=1), so the preview stays. ‘Then in the sheet’ folded; a sticky Confirm bar; then a Saved screen with the steps open, Mark repeated, Undo and Another"),
  bullet("(v4.29) The step-2 routes were not in the repo as built: /api/records/replace held the preview, and apply had no route. Now GET /api/records/replace (fields, or used values), POST (apply), POST /api/records/replace/preview"),
  bullet("API: GET /api/records/replace → the fields; POST /api/records/replace/preview { field, mode, from, to, dateFrom?, dateTo?, activity? }; POST /api/records/replace { …, expectPlaces }; Undo through POST /api/admin/changes/<id>/undo. In the cloud: 26 checks (the replacer, the generated patterns run on real-looking cells, preview, apply, filters, refusals, Undo before and after the tick, a record changed since)"),
);
C(h3("15.6.4 Pages and API"));
C(
  bullet("(v4.27, built) The record pane (Calendar, Search) is in English — the app is meant to be global; the data stays as written — with an Edit button that opens /records/<id>"),
  bullet("(v4.27) The edit page: one column with a sticky Save bar on narrow screens (the Fold 6 outer screen, 344 px); the Check card beside the form from 1024 px. Sections the record uses are shown, others added from ‘Add a section’; Activity, Time, Place and Notes always; Journey always for 이동, without Remove. Checked as you type: the form goes to the preview half a second after the last change; problems (red) block Save, notes (amber) don’t. The Check card: plain lines, each with an × that puts that part back as it was (a removed section comes back the same way — no pop-ups), then ‘Sheet cells’ folded. Leaving with unsaved changes asks first; a record changed since it was opened gives a Reload button"),
  bullet("(v4.27) Inputs: list values are drop-downs that keep an old value outside the list (marked) or, for long lists, type-to-search boxes (alcohol, cost category; ingredients as chips); free text suggests values already used, most used first (GET /api/records/options, kept ten minutes per user); people are cards — How, Type, name chips (free text, no names list; renaming everywhere is Find & replace’s job); times use the device’s time picker; the weekday shows beside the date, never typed; notes fold behind ‘+ Note’"),
  bullet("(v4.27) After Save or Delete, a result screen: the plain lines with the sheet cells open, Mark repeated and Undo. An Undo of a change already repeated is its own entry with its own lines and tick"),
  bullet("(v4.29) Sheet steps, wherever they are shown (master lists, Place points, Record changes, Find & replace): ‘expect N’ in bold, and the text to find and the text to put in bold and underlined — a click copies it (src/app/_components/SheetSteps.tsx). The steps stay plain strings from the server, so old entries work too; the component recognises the shapes they are written in"),
  bullet("(v4.27, brought forward from step 4) Record changes, /records/changes, in the gear menu with a count (and an amber dot on the gear while any wait; GET /api/records/changes?count=1): every change still waiting for the sheet, however old, with its lines (or Find & Replace steps), Mark repeated, Undo and Open the record; those ticked in the last 30 days folded below"),
  bullet("GET /api/records/<id> → { form, updatedAt, category, tab, findRow }. POST /api/records/<id>/preview { form } → { problems, warnings, title, tab, findRow, moveTo, lines }. PUT /api/records/<id> { form, updatedAt } → saves (409 changed since; 422 { problems }). DELETE /api/records/<id> { updatedAt } → to log_trash. GET /api/records/changes?since= → the Record changes list. Tick: PATCH /api/admin/changes/<id>; Undo: POST /api/admin/changes/<id>/undo (dispatches to undoRecordChange)"),
  bullet("Code: src/lib/records/form.ts (RecordForm, fromRecord, buildRecord, normaliseHour — pure), src/lib/records/sheetCells.ts (sheetCells, changeLines, sheetChange, findRowText — pure), src/lib/records/edit.ts (server). scripts/check-record-form.ts (read-only): opens every record in the form and reports any the form would refuse or change without an edit, and old records that break a rule"),
);
C(h3("15.6.5 Order of Work"));
C(table(["Step","What","Status"],[
  ["1","Single-record API: read, preview, save, delete to trash, Undo; the change lines; the migration gate; check-record-form.ts","Done 27 Oct (production check: all 46,132 records unchanged through the form); rules corrected the same day after Hyoje’s review. In the cloud: 35 checks with an in-memory database (round trip, people group, ingredient, added / removed food, times, refusals, save, conflict, duplicate, year move, Undo before and after the tick, delete, Undo of a delete, a rebuilt year) 18 rule checks (item sets, open records, GMT / BST, cost, return type, old records as warnings) and 15 checks on the record shapes production showed (wrong and English weekdays, list entries with _id, + and ( in purchases, exercise and wine notes, broken times)"],
  ["2","Bulk Find & replace API: preview, apply, Undo","Done 5 Nov (§15.6.3)"],
  ["3","The form page and the Edit button; Record changes page","Done 7 Nov (§15.6.4), after six rounds of Hyoje’s testing; rendered light / dark at 1280 and 344 px with the real rules behind a fake API before each delivery"],
  ["4","Find & replace page (Record changes moved to step 3)","Done 8 Nov (§15.6.3), with part of the text for items, the record pane on preview rows and copyable sheet steps"],
  ["5","Test database, then production","Done 8 Nov: tested by Hyoje on fargaze-log-test, pushed (15b643a)"],
],[700,4300,4360]));
C(spacer());

C(h2("15.7 The Entry App (WBS #71, v4.31–4.37)"));
C(p("Replaces daily entry in the Active sheet: a phone-first app at /entry (the site’s landing page; / redirects there), built in steps on the test database and tried on test.log.fargaze.co (a second Vercel project reading fargaze-log-test). Designed with Hyoje 8–10 Nov; steps 1 and 2 built and tested 8–10 Nov. Pilot go-live 10 Nov: real records in production, the sheet kept as the backup (each app record repeated in the 2026 tab by hand) until #72 export. Step 3, offline, built 11–12 Nov and on in production from 12 Nov. Shown as Today in the menu (12 Nov); the address stays /entry."));
C(h3("15.7.1 Decisions"));
C(
  bullet("New records make no change-list entry; until cutover they live only in the database (the trial uses the test database), and #72 exports them after. A record made in the app carries origin: 'app', so editing it later shows no sheet steps (one ‘nothing to do in the sheet’ line, ticked). End now keeps the mark (bug found and fixed 10 Nov)"),
  bullet("Field groups per activity (activity_master.groups { required, shown }), category as fallback; seeded by scripts/seed-activity-groups.ts (a group in ≥98% of an activity’s records is required, ≥50% shown, five records or more) with Hyoje’s corrections (8–9 Nov): 음주 requires only alcohols, 영화 a movie, 여행(기간) travel, 구매 cost + purchase (amount may be 0), 선물 / 선물 수령 people, 구매 - 차량 렌트 / 통신기기 a place; 기념 needs no place; 골프 레슨 no cost"),
  bullet("Drafts: an open record (no end) may be saved without its required groups and incomplete parts (relaxOpen); ending it needs them (tightenOnEnd) — End now refuses with the list"),
  bullet("Plans live in log_plan, never seen by Insights. A start still to come makes a plan. States open / done / deleted (done and deleted stay as tombstones; Delete has Undo). Coming up: Start now (a long press: Done now — starts and ends now, for things with no length), Started on time, Done as planned, edit (a start moved into the past makes it a record — (v4.50) not an all-day plan, which stays a plan until Done / Done now / Start now), Delete"),
  bullet("Planned end (Hyoje, 10 Nov): End is when it actually ended. A plan has only a planned end; it travels to the record on Start, to copies (moved to today) and from repeats. An End still to come — on a plan, or a record ending later — becomes the planned end and End stays empty, so the record stays open (a draft) and shows ‘until 12:00’. Sheet records keep what was typed. The form shows it read-only (‘Planned until 12:00’ ✎ ×; ✓ / ↶ while editing); End now has a long press Ended as planned. No setting per activity (Hyoje wants no more master lists)"),
  bullet("Repeats (log_repeat): daily / weekly (days) / monthly (day), every N, until a date or a count; per rule Ask me or Count as done (a record once its planned end passes, on the next app open). Made 60 days ahead; a rule change replaces untouched occurrences still to come. The API and the fill on app open exist; the Repeats page moved to after cutover (Hyoje, 10 Nov). SUPERSEDED 24 Nov: repeats are set on the form itself, as Google Calendar does (§15.7.12)"),
  bullet("Presets were built (open / moment / length kinds) and hidden on 10 Nov (PRESETS_ON = false): Copy recent covers the need"),
  bullet("Copy recent (and a long press on any title: Copy to new entry): same fields, today at the source’s time of day (Now if needed), End empty, the planned end moved to today; amounts kept, a foreign amount re-priced at today’s list rate; a Reset on each section card of a copy clears it"),
  bullet("Ingredients: typing a food or drink item fills its ingredients from the latest record of that item (GET /api/entry/ingredients)"),
  bullet("Stamps (entry_stamps, 10 Nov): one tap saves the time when there is no time to type (talking, driving), with an optional note of a few words (보고, 역으로). Not records: they wait in Stamps on Home (End now; a tap opens New with their times and the note above the form; a long press: Edit note / Delete) and appear nowhere else"),
  bullet("Calendar (v4.31; looks changed in v4.32, §15.7.6): open plans are drawn from start to planned end; a record still going is drawn to its planned end, or to now once that has passed or when there is none, however long ago it started. The Year view counts records only. In Month view a touch anywhere in a day opens its day list (a mouse still opens the event)"),
  bullet("Place starts empty; Place (picker; favourite labels first until v4.47, now by use alone, §15.16.6) + Detail make ‘A - B’. The zone comes from the phone (the list code whose zone and offset match). Google Calendar sync and 심리 측정: after cutover"),
  bullet("A Plan tab in the Archive file uploads plans: npm run plans (-- --check first): Staging’s checks, End read as the planned end, an open plan already there stops the run; a passed start or missing ingredients only warn"),
);
C(h3("15.7.2 Home (/entry)"));
C(
  bullet("Top: + New, Copy recent (a searchable list of recent records), Stamp"),
  bullet("Stamps (only when any), Coming up (today’s plans and overdue ones — (v4.45) a timed plan’s day is the viewer’s day at its moment, so 06:00 KST on 5 Dec shows on 4 Dec in London; an all-day plan keeps its own date), In progress (since 9:30 · until 12:00; End now — (v4.50) not an all-day record with no End dated today or later — a past one stays in Ongoing, for periods; ‘until’ only with a time or another day), Done today (duration; a tap opens the record pane with Edit), Ongoing (folded: long-term open records and all-day ones). Newest first"),
  bullet("Every action has a toast with Undo. Long press (half a second; a right-click on a computer) opens a small menu at the foot of the screen; the phone’s text selection and link menu are held back"),
);
C(h3("15.7.3 The Form"));
C(
  bullet("The #70 RecordEditor in modes new / plan / edit, with the activity’s rules (required sections marked ‘· required’). Dense phone layout: Activity : Title 3:7, Additional info folded, Cross activity and Relationship in one row, time rows on one line with the weekday, Now and Later (10 / 30 / 60 min) on the label line, Place : Detail 6:4, Online / Someone else’s place 5:5; bowel amount as pills, 길에서 and 바지에 behind More"),
  bullet("A plan’s form has Planned end instead of End. Buttons: Save, End now (saves at once), Cancel; on a plan Done as planned and Started on time"),
);
C(h3("15.7.4 Data and Code"));
C(
  bullet("Collections: log_plan (the log schema + plan { state, repeatId, occurrence, edited, recordId, doneBy, doneAt, deletedAt }; unique userId + repeatId + occurrence), log_repeat, entry_presets, entry_stamps. New fields on log: origin, plannedEnd (same shape as end)"),
  bullet("src/lib/entry/: time.ts, groups.ts, drafts.ts (relaxOpen, tightenOnEnd, endAheadToPlanned), forms.ts (blankForm, copyForm, presetForm, resetSection — pure, safe on the phone), save.ts (checkEntry, createEntry, confirmPlan now / onTime / done / nowDone, adjust, delete, restore, endRecord, settleOne), repeats.ts, presets.ts, stamps.ts, home.ts, reply.ts"),
  bullet("Routes /api/entry/: home, check, records (+ [id] DELETE = Undo of a new record, [id]/end), rules, plans/[id] (+ confirm, restore), repeats, presets, stamps (+ [id]), recent, ingredients. Pages: src/app/entry (Home, new, plan/[id]); _components/LongPress.tsx. Calendar: buildPlanEvents, buildRecordEvents in src/lib/calendar/calendar.ts. Scripts: seed-activity-groups.ts, upload-plans.ts"),
);
C(h3("15.7.5 Offline (step 3, 11–12 Nov)"));
C(p("No signal is common (the ACS campus, trains): Today must work without one. Scope agreed 10 Nov: the entry app only — editing old records (the whole database would have to be on the phone) and the admin pages stay online."));
C(
  bullet("Slice 1 — the app opens offline. public/sw.js (a hand-written service worker, VERSION v2): /_next/static cache first; /entry pages network first, the saved copy after 5 s or with no signal; GET /api/entry/*, /api/records/options and /api/records/<id> network first, the saved copy after 8 s, marked x-offline-from-cache / x-offline-saved; other pages offline show a short ‘no signal’ note. Today shows ‘Saved copy from …’. The page asks the worker to refresh its copies at most every 5 minutes and when the signal returns; Today also asks for its plans, stamps, In progress / Done and 15 recent records (every 20 minutes) so Copy works offline, and for every item’s latest ingredients (GET /api/entry/ingredients?all=1)"),
  bullet("Hosts: src/lib/offline/config.ts OFFLINE_HOSTS — test.log.fargaze.co first, log.fargaze.co from 12 Nov. Anywhere else the page unregisters the worker and deletes its caches: taking a host out of the list and pushing is the off switch (tested). Add to Home screen: app/manifest.ts, start_url /entry, icons"),
  bullet("Slice 2 — new entries and stamps offline. The outbox (src/lib/offline/outbox.ts, localStorage fg-outbox-v1): items { id, kind entry | stamp | action, url, body, label, when, state waiting | refused, problems, meta }. Sent oldest first on every page, when the signal returns and every 30 s while on screen; a no-signal, server error or lost sign-in stops the run, a refusal (4xx) is marked and the next goes on. The phone names every record, stamp and plan (a 24-hex ID); the server returns what it already has for an ID it has seen, so sending twice never saves twice. With no signal the form checks only what the phone can (an activity from the list, a start date); the server checks the rest when it is sent — a refused entry stays red under ‘Waiting to send’ and reopens with its reasons (/entry/new?outbox=<id>)"),
  bullet("Slice 3 — Today’s buttons offline: Start now, Started as planned, Done now, End now and Ended as planned are queued with the time of the press. A plan started offline gets its record ID from the phone (confirm { recordId }), so End now can follow before anything is sent; the server skips the version check for these and treats the same start or end sent again as done. Today shows the result at once, marked ‘On phone’; a long press takes it back"),
  bullet("Tested on production builds in a headless browser with the network cut (Playwright, a minted Auth.js cookie): opening, + New, Stamp, refusals, the four buttons; sent in order with matching IDs"),
);
C(h3("15.7.6 Today, the Form and the Calendar (11–12 Nov)"));
C(
  bullet("‘Entry’ renamed Today (Hyoje: the page is about today; entry is a small part): the first item in the menu on every screen. Denser rows; card borders 1.5 px with more contrast; section titles and sub-headings (Foods, Drinks, Alcohol …) bolder"),
  bullet("Title long press: Copy to new entry, Started as planned (plans), Delete (a plan with Undo; a record to the trash with Undo — a sheet record also waits on Record changes). After a save Back does not reopen the form. A new cost starts in HOME_CURRENCY (GBP; '' = KRW after returning to Korea) until an amount is typed — (v4.51) on the edit form too, while the cost has no amount and no currency (a record ended with details to come showed KRW). Whole meal amount starts ticked (unit 인분) when nothing typed would be lost"),
  bullet("Choices: pills when a list is short (Choice: up to 6 values of up to 6 characters — Food type, carbs, fat, spiciness, Cross activity, People how / type, Journey purpose / method / return type); otherwise a sheet of pills from the foot of the screen with a search box over 15 values (PickerSheet), never the phone’s own picker. Journey: From / To one row; Return type only for 귀가 to 집 — (v4.51) not also when a record already has one; a change to From, To, Purpose or Method that leaves another case clears it. The edit form’s heading shows the record (date, time, activity, title) without the sheet tab (v4.51)"),
  bullet("Copy recent: one row per activity + title + place (커피 음용 at home and at The Drift are two); the search matches the place too. Suggestions (people, places, items …) ranked by use in the last 12 months, then ever"),
  bullet("Back closes pop-ups (src/app/_components/useBackToClose.ts): a menu, the record pane or the day list adds a history entry; every close goes through Back; a calendar view change is a step Back undoes, the arrows and Today are not"),
  bullet("Calendar looks: records a light tint of the category colour with a coloured left edge; plans the solid colour; a record still going tinted to now and dashed to its planned end; an open plan whose start has passed ringed red with ‘!’. Overlapping events layered by start time (indented a step, to the right edge); a covered title moves below what covers it; side by side only when there is no room for a line. A 3-day view (today and the next two; arrows move one day). ▲ / ▼ markers for events above or below what is shown. Plans open read-only in the record pane (Edit goes to the plan)"),
  bullet("Insights: the default period ends today; Sleep, Bowel, Drinking, Diet and Journeys still stop at yesterday (an unfinished day would lower their per-day figures). Spending: from the 1st of the month six back, through today"),
);
C(h3("15.7.7 Fixes and Infrastructure (11–12 Nov)"));
C(
  bullet("Speed: Atlas is in Ireland (eu-west-1) but Vercel ran the functions in Washington (iad1); vercel.json regions [dub1] puts both projects next to the database — every query several times faster"),
  bullet("The HTTP 500s on /api/entry/home: ‘Cannot create DocumentArrayElement schematype without a parent’ — LogPlan cloned Log’s schema at import, and Mongoose 9 cannot clone a schema with document arrays once it has been used (a warm instance had used Log). Log.ts now makes the copy (LogPlanBaseSchema) before the model is compiled. src/lib/mongodb.ts also forgets a failed connect, uses a pool of 5 and gives up in 8 s"),
  bullet("Battery: the outbox check runs only while the app is on screen; refreshes are throttled"),
);
C(h3("15.7.8 Running Before Cutover (10–13 Nov)"));
C(
  bullet("Hyoje used Today in production from 10 Nov; with no signal the outbox holds the work. Each app record was repeated by hand in the 2026 tab (never in Staging: a duplicate would follow). No npm run migrate on the 2026 tab — it would replace app records with sheet rows"),
  bullet("(v4.33) Settled 12 Nov: npm run migrate is blocked (only -- --check runs); there is no January rollover — the database is the truth and the sheet a backup until the export. Ended 14 Nov with the freeze (§15.8.5)"),
);
C(h3("15.7.9 Order of Work"));
C(table(["Step","What","Status"],[
  ["1","Rules on activity_master, the entry API, plans, repeats, presets","Done 8 Nov"],
  ["2","Home, New, Copy recent, plans, drafts, Stamp, planned end, long-press menus, Calendar plans","Done 9–10 Nov (tested by Hyoje). Left: Required / Shown columns on /admin/activity; the Repeats page after cutover"],
  ["3","Offline PWA: service worker, lists on the phone, a queue with phone-made IDs","Done 11–12 Nov (§15.7.5); on in production 12 Nov"],
  ["4","Trial on test.log.fargaze.co entering the same data as Staging; comparison script test vs production","Replaced by the pilot: real use in production since 10 Nov"],
  ["5","History / Future import, #72 export, cutover (#74)","Done: History and Future already in the system (12 Nov); export done 13 Nov (§15.8); the sheet frozen 14 Nov"],
],[700,4300,4360]));
C(spacer());

C(h3("15.7.10 Today, the Form and the Calendar (13–14 Nov, v4.33)"));
C(
  bullet("In progress: a long press on End now adds “Ended at start (9:30)” — the record ends at its own start, with no duration, for a moment’s activity recorded afterwards; it queues offline like End now. The form’s End row has “= Start” beside Now"),
  bullet("Done is ordered by start time, newest first, like the other lists (it was by end time). Card and section borders: 1.5 px on a phone, 1 px from 640 px (Hyoje: too heavy on a computer)"),
  bullet("The record pane (Calendar, Search, Today) has Copy beside Edit: a new entry copied from it, today at its time; on a plan it copies the plan"),
  bullet("Copy recent lists open plans first (soonest first, tagged Plan, copied from log_plan), then the latest record of each activity + title + place; a search covers plans too. GET /api/entry/recent with no text gives the same default list"),
  bullet("Fixes: Remove on a card the activity shows by default (its Shown groups) now hides it until it is added again; after a name is picked in People (or any chip box) the suggestions stay open for the next one"),
  bullet("Calendar: “+ New ▾” in the toolbar (compact “+” on a phone; calendar/_components/NewMenu.tsx). + New opens the New form; ▾ opens Copy recent straight away (no Stamp: stamps belong to Today). Whatever is opened from the Calendar — New, Copy recent, and Copy or a plan’s Edit in the Calendar’s record pane — returns to the same view and date after Save, Cancel or Delete (?back= on the form). (v4.48) A record’s Edit carries it too: its Saved / Deleted page’s Calendar button goes back to that view and date; a record moved back to Coming up returns to the Calendar. The menu stays on screen and follows the page when a phone’s keyboard opens"),
  bullet("Food & drink (14 Nov): each food, drink and alcohol is one row even on a narrow phone — the name takes the room, Amt and Unit are 48 px (alcohol’s Unit drop-down 56 px), the portion 48 px; the Ingredients heading is gone and “+ Note” sits after the ingredient box (IngredientsNote in fields.tsx). Portions show whole numbers; the exact share is kept underneath, so amounts don’t drift"),
  bullet("Activity suggestions: most used in the last 30 days first, then most used ever, then the rest (formOptions.ts, used.activities). A finished word still suggests itself (계란 shows 계란), so a tap adds it"),
  bullet("End follows Start: a new start date moves End’s and Planned end’s dates by the same days; a time typed into an End with no date takes the start’s date, or the next day when it would end before the start (23:00 → 1:00)"),
);

C(h3("15.7.11 Improving While Running (17–22 Nov, v4.34)"));
C(p("Requests from daily use after the freeze, built and pushed in four rounds (17 Nov ×2, 22 Nov ×2)."));
C(
  bullet("Required / Shown on /admin/activity (17 Nov): two columns of field groups (§15.7.2) per activity, edited as chips; Shown lights the Required ones too (a required group is always open). An activity with none of its own shows its category’s in grey, marked (category). The activities the code looks for by name (수면, 대변 …) can be edited, but only their groups. A name change and a groups change are saved in two steps (the rename preview handles name and category only). Column type 'groups' in lists.ts / write.ts, stored in activity_master.groups"),
  bullet("Plans: editing a plan no longer reports “Another plan has the same activity, title, start and end” — the form’s check now names the plan being edited. Done now on an overdue plan drops the planned end (it was refused as “Planned end is before start”); Start now keeps the planned length from now (confirmPlan)"),
  bullet("Back to Coming up (17 Nov): on the edit form of a record still going, a start moved into the future shows Planned end instead of End, hides End now, and saves as a plan (“Save plan”): the record leaves log; the plan it was started from opens again, or a new plan is made. No change-list entry, like the other plan steps"),
  bullet("The form: Place + Detail on the edit form too; what is typed in them is kept as it is (spaces included — a space could not be typed) and saving tidies each part (tidyPlace in places/details.ts). Sleep quality as pills (나쁨 · 보통 · 좋음). Notes folded (▸ NOTES, its first line shown grey)"),
  bullet("Calendar Rows (17 Nov): two more switches beside Reading & study — 평일 업무, and 음료 at 집 / 회사 / 사이트 / 2단지 (a detail counts: 회사 - 3층) — that leave such records out of every view, the Year counts included, but only when done alone (Relationship 혼자). Search is not affected. Saved with the Calendar settings (hiddenRows). src/lib/calendar/quietRows.ts"),
  bullet("Calendar (22 Nov): it opens in 3 days on a touch screen (a computer keeps Month); in Day, 3 days and Week the title opens a date navigator — a month of days, the days on screen shaded (a whole week row), today blue, ‹ › by month, the month name for the year and its months (DayPicker.tsx). It and the month picker keep themselves on screen (the Fold’s outer screen). The ▲ / ▼ markers and the now line stay inside the time grid, under pop-ups (isolate)"),
  bullet("Side calendar on Today (22 Nov): “Calendar” beside the title opens the Day view on the right — ‹ ›, the date navigator, Today, ×; a record opens the usual pane; it loads again whenever Today does and follows the Calendar’s filters and colours. 360 px beside Today on the Fold’s inner screen and a computer (reopens by itself), over Today on the outer screen (only when tapped). Needs a signal. entry/_components/SideCalendar.tsx"),
  bullet("Instant status changes (22 Nov): Start now, Started as planned, Done now and End now show at once (a grey “Sending” tag) and are sent in the background; Today reloads quietly after. No answer within 6 s → the phone’s queue, under the same record ID (sending twice cannot make two records). End pressed while its start is still being sent waits for it. A refusal stays in Waiting to send with the time it was pressed and why; a long press gives Try again or Discard (keepRefused, retryOutbox in outbox.ts)"),
  bullet("Faster offline fallback (22 Nov): the worker waits 2.5 s for a page and 3.5 s for data before the saved copy (were 5 s and 8 s); Today asks again 12 s after showing a saved copy"),
  bullet("Record pane: “Map” beside the place — and (v4.49) beside Someone else’s place — when it has a point (Google Maps at it), “+” when not (Place points with the name filled in, ?add=); 집 / 회사 … resolved at the record’s start. GET /api/places/point"),
  bullet("Places map (Journeys): every end of a line drawn has a dot — a place only left from (a restaurant before the hotel) had a line but no dot; one never arrived at is the smallest dot"),
  bullet("Checked, not a bug: a journey missing from a 31 Oct record (its sheet row had none). Open: a copied place detail once lost its first word (“Blue > Yellow” → “> Yellow”); not reproduced, Hyoje will report it if seen again"),
);

C(h3("15.7.12 Repeats (24–25 Nov, v4.35–4.36)"));
C(p("Hyoje, 24 Nov: “copy Google Calendar’s repeated events”. The separate Repeats page planned for after cutover is dropped: a repeat is set on the form, and changed or deleted from any of its plans."));
C(
  bullet("The field: ‘↻ Does not repeat ▼’ in the Time section of the New form and a plan’s form. Its sheet lists, for the start date: Does not repeat · Daily · Weekly on Friday · Monthly on day 20 · Monthly on the third Friday (and ‘the last Friday’ in a month’s last seven days) · Annually on 20 November · Annually on 음력 10월 12일 · Every weekday (Monday to Friday) · Custom…. Under a chosen repeat, a tick: Count as done (mode auto)"),
  bullet("Custom…: Repeat every N day / week / month / year; for weeks, weekday chips; for months, ‘on day N’ (N typed) with ‘At a weekend: keep the day / the Friday before / the Monday after’ (the weekend of the rule’s own zone, §15.16.7), or the Nth / last weekday; for years, ‘On 20 November’ or ‘On 음력 M월 D일’ (M and D typed); Ends never / on a date / after N times"),
  bullet("Lunar (25 Nov; parents’ birthdays, 제사, 설, 추석): the Korean lunar calendar built into Intl (calendar ‘dangi’, ICU) on the server and in the browser — no table of our own. Checked against KASI’s table: 설 2025–2028 (2028: 27 Jan in Korea, 26 Jan in China) and 추석 2025–2028, and the leap months of 2020 and 2023. A leap month (윤달) never counts; lunar day 30 falls on the 29th in a 29-day month (그믐). Every N lunar years. A start date in a leap month offers no lunar preset (type the month and day in Custom). src/lib/entry/lunar.ts"),
  bullet("Weekend shift (25 Nov; salary on the 21st, paid the Friday before; a phone bill on the 21st, taken the Monday after): monthly on day N, and when it falls on a Saturday or Sunday, the Friday before or the Monday after (which may be in the next month). UK bank holidays are not counted. A month without day N is skipped, as for plain ‘day N’"),
  bullet("Repeats two weeks or more apart (every 2+ weeks, monthly, yearly; daily every 14+ days) are made about 13 months ahead (400 days; topped up when fewer than 370 are left) — Hyoje: 60 days held only two of a monthly repeat, an every-4-weeks one looked as if it stopped after two or three, and the next birthday or 설 should always be on the Calendar; closer repeats stay 60 days ahead (topped up below 45). Single plans can be any date"),
  bullet("Saving a repeating plan with changes, or deleting it, asks as Google does: This event (only when the repeat itself is unchanged) / This and following events / All events. This event: the plan alone. This and following: the old repeat ends the day before (stopped if nothing is left), its open plans from that date go, and a new repeat starts on the plan’s date with the plan as its first occurrence (a count left as it was keeps only the occurrences still owed). All events: the plan’s edits, then the rule; untouched plans still to come are made again. An end date removes every open plan after it, touched or not (24 Nov: ‘Ends on 29 Nov’ had left later 수면 plans). Records already made stay"),
  bullet("Set to ‘Does not repeat’ on a repeating plan: the plan stays as a single plan and the repeat’s other plans go from that date (deleteScoped with keepId). A plan without a repeat set to repeat becomes the first occurrence (adopt). A new entry saved as a record (started now or earlier) with a repeat: the record, then the rule, whose occurrence that day counts as done by it (doneAs)"),
  bullet("Fixed 24 Nov: from the Calendar (side panel or pane) every repeat action went straight back without sending anything — leaveTo(backTo() ?? await fn()) skipped fn when there was a way back. Repeats need a signal (the form says so offline)"),
  bullet("Data: log_repeat gained freq ‘yearly’, monthWeek (1–4, −1 = last) + monthWeekday, monthShift (‘before’ | ‘after’), lunar + lunarMonth + lunarDay. Routes: GET / PUT (All events) / DELETE (with scope) /api/entry/repeats/<id>; POST /api/entry/repeats/<id>/split (This and following). repeats.ts: occurrences, fillRule (horizonFor), createRule (adopt, doneAs), splitRule, updateAll, updateRule, deleteScoped, dropFrom, endBefore. RepeatPicker.tsx: presets, describe, RepeatField, RepeatSheet, ScopeDialog"),
  bullet("A record (25 Nov, v4.36): its edit form has the field too. Choosing a repeat saves the record (if changed), then makes the repeat from the record’s date with the record as that day’s occurrence (doneAs); with nothing else changed, Save makes the repeat alone (‘The record is unchanged’, no Undo). ‘Saved’ then says ‘↻ Repeats … — N plans made. Change or stop it from any of its plans.’ A record that came from a repeat (a done plan with plan.recordId = it) shows that repeat greyed: change or stop it from one of its plans (GET /api/entry/repeats?record=<id>, ruleOfRecord). Hidden while the edit moves the record back to Coming up"),
  bullet("Today (25 Nov, v4.36): a long press on a repeating plan in Coming up offers Delete this event (Undo on the toast) / Delete this and following events / Delete all events (DELETE /api/entry/repeats/<id> with scope, at = the occurrence, planId; no Undo; needs a signal). /api/entry/home items carry repeatId and occurrence"),
);

C(h3("15.7.13 Calendar Drawing, Back and Search (24–25 Nov, v4.35)"));
C(
  bullet("Day / 3 days / Week overlaps (24 Nov, after several rounds of rules that each broke another case; Hyoje: ‘copy Google Calendar’). Three steps in layoutDay (time-layout.ts): (1) Columns — pieces that overlap form a group with columns; a piece takes the leftmost column free when it starts, and pieces whose titles would clash never share one. (2) Layering — with no free column, a piece sits on top in a column whose running pieces have already shown their titles, indented one step (depth). (3) Widening — a piece widens right over columns empty for its whole time (colLeft, colWidth). The indent step shrinks when many layers would leave a piece under 40 % of its column (stepFor). Examples: two lessons at the same time share the width; 대변 · 체중 · 팔굽혀펴기 side by side at 06:00 and 아침 준비 under 대변 once its title had room; 수면 shares the width with the short records inside it. Trade-off: a long record stays in its column for its whole length"),
  bullet("Back (24 Nov): after saving or deleting on an edit form, Back skips the form (history.state.fgDone; the form goes back again if reached). Pop-ups closed by their own buttons remove their history entry. 25 Nov (Back still showed the New form): an entry a pop-up left behind is stepped over (useBackToClose keeps the keys of pop-ups open; on Back or on load, an fgModal entry not among them goes back again), and a form leaving while a pop-up is open closes it first (leaveTo → closeModalThen), so the form’s own entry is the one replaced; Cancel on the New / plan form replaces it too (it opened Today on top: New › Cancel › Back showed the form)"),
  bullet("Signal (24 Nov): ‘No signal’ only when a fresh fetch also fails (a slow answer first shows ‘Updating…’); a Wi-Fi that sends the page to a sign-in elsewhere counts as no signal, and the app then waits 2.5 s at most for a minute (fetchWithin, seemsOffline)"),
  bullet("Typing an End clears the planned end (24 Nov)"),
  bullet("Calendar search as Schedule or Month (25 Nov): beside ‘Search’, Schedule | Month. Month shows the matches on a month grid with ‹ › and the month picker, opening on the month of the latest match (and again for each new search); above it ‘3 in November 2026 · 5 in all’. A day opens its matches; Back leaves the search in one step. In the address: &as=month, the month is &date. Only the latest matches are loaded (up to the search’s limit), so older months may look empty — add a date range for them"),
  bullet("Plans in Calendar search (25 Nov): open plans matching the same search (same filter on log_plan, plan.state open; done plans are left out, as their record is found) come apart from records — the API returns plans (soonest first, overdue first, up to 200) and planTotal. Schedule shows them first under COMING UP, then RECORDS; the count reads ‘5 records · 3 plans’; they never use up the records’ 200. Month draws them as plans (solid; overdue ringed red), and the line reads ‘3 records · 2 plans in November 2026 — 5 records in all · 3 plans’. The Search page in the menu (Atlas Search) stays records only"),
);

C(h3("15.7.14 Speed and a Weak Signal (25 Nov, v4.37)"));
C(p("Hyoje, 25 Nov: in a weak-signal area Copy recent searched but a tap on a result did nothing; Today took over 3 s on ‘Loading…’ most times; New and Edit were slow too. Not measured on the real server from the cloud: the causes below come from the code."));
C(
  bullet("The tap: a link inside the app (Next’s client navigation) asks for an RSC payload with no time limit, and the service worker left those alone. sw.js rscWithin: for /entry pages, no answer within PAGE_WAIT (2.5 s), or WEAK_WAIT (0.4 s) while the signal is known to be weak, → an error, so Next loads the page itself and the page rule serves the saved copy (checked in a browser: a failed RSC request becomes a full page load)"),
  bullet("Copy recent’s search results: their forms (/api/records/<id>, /api/entry/plans/<id>) are saved by the service worker while the list is read (warm message with only: true — just those, not the usual pages)"),
  bullet("The form’s suggestion lists (‘values already used’) were 19 passes over every record, kept only in a server’s memory, so a server that had just woken made the form wait for all 19. Now kept in a new collection entry_cache (key formUsed): answered at once, worked out again after the answer when older than 10 minutes (next/server after()). The phone also keeps the pickers’ lists and the field rules (localStorage fg-kept-form-options, fg-kept-entry-rules): the form opens with them and swaps in the fresh ones; only a first visit waits"),
  bullet("Today (/api/entry/home): the repeats first, then the seven reads at once (they ran one after another). Two new indexes on log, built by Mongoose when the app starts: {userId, end.year, end.month, end.day} (ended today; also end.year null) and {userId, end.hour} (a start time without an end time) — both looked through every record before"),
  bullet("Timings in the server log: ‘[timing] home N ms: repeats …, reads …, planned ends …’ and ‘[timing] form values worked out in N ms’. A slow first open after a quiet spell can still be the server waking"),
);

C(h3("15.7.15 Fixes from Daily Use (26 Nov, v4.38)"));
C(
  bullet("Repeat → Custom (Hyoje, 27 Nov): ‘Repeat every’, ‘After … times’, the day of the month and the 음력 month / day could not be emptied — every key put 1 back, so 1 → 2 meant typing 12 and deleting the 1. Each is now a NumField (RepeatPicker.tsx): it holds what is typed, even empty, passes on each valid number, and on leaving puts back the nearest allowed number (empty → the last valid one)"),
  bullet("Copy recent’s Now (Hyoje, 27 Nov): a copy keeps the source’s start time, and he often changes it to Now. On a copied record Start’s Now button is red (solid border) while the start has passed — a plan would need a later date — blue while it is still to come, and plain in the current minute or once pressed. Checked every 20 s; an all-day copy compares the date (RecordEditor startVsNow)"),
  bullet("Waiting to send (Hyoje, 26 Nov): End now on 식사 was refused (Foods missing) and kept in Waiting to send; he then filled the record in and ended it on its form, but the refused press stayed. Now, when Today loads fresh (not the saved copy), a REFUSED press that something else has settled is dropped: an End for a record no longer open (not In progress or Ongoing), a Start for a plan no longer in Coming up. A press still waiting to be sent is never touched (entry/page.tsx dropSettled)"),
);

C(h2("15.8 Export (WBS #72) and the Freeze (#74), v4.33"));
C(p("Designed 12 Nov, built and proven 13 Nov, the sheet frozen 14 Nov. With it Hyoje stopped repeating his records in the sheet: the app is fully running and the database is the only place records are entered."));
C(h3("15.8.1 Decisions (Hyoje, 12–13 Nov)"));
C(
  bullet("A separate spreadsheet, FarGaze Export (safer than writing into the Archive file); a second, FarGaze Export (test), for the test database. Both are shared with the service account as Editor"),
  bullet("The export file holds the WHOLE history, one tab per year (2010, 2018 … 2026, then 2027 …). The Archive file’s ~2025 and frozen 2026 tabs are retired — kept for memories, never updated. A record goes in the tab of its local START year; a long open record (독서(기간) since March) stays there, End empty until it ends"),
  bullet("Not a nightly rewrite of all 46k records: each night rewrites only the year tabs that changed; --all rewrites everything, by hand, after big edits to old records"),
  bullet("Columns as the migration reads them (A–CI), so the export file could be read back; CJ = record id, CK = planned end, (v4.48) CL = overlap choice (‘interrupt’ / ‘share’ / ‘background’, ‘… (inferred)’ when not chosen) and CM = the top layer it met (‘아침 준비 • 공부 봐주기’) — §15.17; the migration never reads them. ROW_FORMAT 4 (the first run after rewrites every tab). E / CG / CH (Google Calendar sync) stay empty. V–Z are calculated: days, hours, minutes, seconds and a ‘1h 30m’ text (empty for zero)"),
  bullet("Plans are not exported (they are not records)"),
);
C(h3("15.8.2 How It Works"));
C(table(["Part","What it does"],[
  ["src/lib/export/rows.ts","recordRow: a record as a row A–CM (v4.48: CL / CM overlaps) from sheetCells(doc, EXPORT_SEPS), weekdays and V–Z added, plain numbers written as numbers in numeric columns (body fat % stays text: the tab format would show 15.3 as 1530%). compareRecords: start date, start time (all day first), end, id. roundTripDiffs: where a row read back differs from its record. ROW_FORMAT: bumped when the layout changes, so every tab is rewritten on the next run"],
  ["src/lib/export/sheets.ts","Writes a year tab: a new tab is a copy of the Template tab (rows 1–3 copied from the 2026 tab, with its widths and formats), placed in year order; enough rows and columns are added; the rows are written over the old ones in 2000-row chunks; then the old rows left below are deleted, so a run that fails half way never leaves an empty tab. Only tabs named as a year are ever written. Every Sheets call is named; busy answers (429, 5xx, FAILED_PRECONDITION) are tried again up to four times"],
  ["scripts/export.ts","npm run export: reads every record, builds every row, fingerprints each year’s rows and compares with the fingerprint kept in the tab’s CK1; writes the changed years. --all, --year 2026, --check (reads every row back through prepareSheet / rowToDocument and compares; writes nothing), --verify (reads the tabs back from Google and compares), --compare 2026 --until 2026-11-13 (the Archive file’s tab against the database: missing, extra, different; filled-ingredient-only differences counted, not listed), --test (the test database and file). CJ1 shows ‘Exported …’, CJ3 / CK3 the labels"],
  [".github/workflows/export.yml","Nightly at 02:53 UTC, half an hour after the backup, and Run workflow (changed years / all years / check only). Secrets: BACKUP_MONGODB_URI (the backup’s read-only user; the database is named by MONGODB_DB=fargaze-log, as the address names none), GOOGLE_SERVICE_ACCOUNT_JSON, SPREADSHEET_ID_EXPORT. The report goes to the run’s summary; a problem fails the run, which emails Hyoje. A keep-alive job on the 1st of each month switches export.yml and backup.yml back on (GitHub stops scheduled workflows after 60 days without repository activity)"],
],[2600,6760]));
C(spacer());
C(h3("15.8.3 Separators in the Export File (13 Nov)"));
C(p("Hyoje had removed commas from titles by hand for years (Amazon product names, for example) because the sheet split cells on them. The export file uses separators that are rare in text, so the app accepts commas, + and | from the freeze on."));
C(table(["Where","The sheet (Archive, Staging)","The export file"],[
  ["Between items, amounts, units, notes, names in a group, bowel values",", (and + joined items sharing one amount; + between bowel values)"," • "],
  ["Between people groups (method, type, people)","|"," ‖ "],
  ["Ingredients","item(a|b)","item(a|b) — the ingredient list never holds |"],
],[3400,3000,2960]));
C(spacer());
C(
  bullet("sheetCells(doc, seps) writes either style; the migration’s reader switches with useCellSeparators('export' | 'sheet') (transform.ts). In the export style an empty value in the middle of a list keeps its place (a food with no note before one with a note), which the sheet never could"),
  bullet("The app (form.ts) now refuses only • and ‖ in a value, and brackets in a food or drink name (its ingredients go there); purchases may hold brackets"),
  bullet("The reader also reads accounting brackets, (81,000) = −81000, since the Template’s cost column shows negatives that way"),
);
C(h3("15.8.4 Proof"));
C(
  bullet("--check on production: all 46,469 records read back as themselves (13 Nov)"),
  bullet("Test file: two problems found and fixed — body fat % (format) and negative costs (brackets); then every tab read back exactly"),
  bullet("Production --all --verify: 46,470 rows read back exactly (13 Nov); after the new separators, 46,484 (14 Nov). The nightly Action ran: ‘Nothing changed since the last export’"),
  bullet("--compare 2026 before the freeze: only app records missing from the sheet (expected), 554 records differing only by ingredients the fill scripts added, 6 by food amounts set as portions in the app — all expected"),
);
C(h3("15.8.5 The Freeze and After (14 Nov)"));
C(
  bullet("The line: midnight between Fri 13 and Sat 14 Nov 2026. Records starting before it are in the Archive file’s 2026 tab, renamed ~2026.11.13 and frozen; from 14 Nov records live only in the app, and the export file is the sheet copy"),
  bullet("SHEET_IS_TRUTH = false (edit.ts): the sheet’s separators are no longer refused"),
  bullet("Nothing is repeated in the sheet. Every change — record edits, deletes, Find & replace, every /admin change and every Undo — is saved as done with no steps (a pre-validate hook on MasterChange). Gone: Mark repeated / untick, the ‘Then in the sheet’ steps in previews, the ‘to repeat’ counts on /admin, the gear’s dot and count (one request fewer on every page change), PATCH /api/admin/changes/<id>, and the migrations’ stop on unticked changes. A merge can always be undone now"),
  bullet("Kept: the change list as history with Undo. Record changes (gear menu) lists the last 30 days, newest first, with the plain change lines"),
  bullet("Staging stays for an outage (npm run staging, add only), though Hyoje expects to re-enter such records in the app instead. npm run migrate stays blocked. No January rollover"),
  bullet("Hyoje deletes the combined People values (영상|대면, 웹콜|대면, 가족|친구 …; no records) on /admin himself"),
);

C(new Paragraph({ children: [new TextRun({ text: "Appendices", bold: true, size: 28 })], spacing: { before: 280, after: 140 } }));

// ===== APPENDICES =====
C(h2("15.9 Google Calendar Sync from the App (WBS #75, v4.38)"));
C(p("Designed with Hyoje and built on 26 Nov 2026, tested by him on production the same day (a plan made, edited, started and unticked). It replaces the Apps Script of §13, which he stopped when the sheet was frozen. Not mission critical, so tried on production rather than the test site."));
C(h3("15.9.1 Decisions (Hyoje, 26 Nov)"));
C(
  bullet("One way only: the app → Google. The app never reads Google back; an event changed in Google is put back by the app’s next save. Only events the app made or took over are touched — other family events never"),
  bullet("A tick on the form: ‘Google Calendar · Family’ (New, plan and edit forms; Time section). Family only for now; the calendar is chosen per record (sync.calendar), so more can be added later (calendars.ts) without a data change. Copy keeps the tick"),
  bullet("The event: title = the title, else the activity name; Location = the place, or Someone else’s place when the place is empty or ‘na’; Description = ‘People: 윤희, 윤지 (대면) · 철수 (웹콜)’ (names with the same method together, the relationship type dropped; not guests — Google needs email addresses) then the notes"),
  bullet("Time zones (the trouble with the Apps Script): each point is the record’s own wall-clock time written with its own offset (2026-07-01T09:30:00+01:00), so the moment is exact; timeZone is the zone code’s IANA zone, which only decides how Google shows it. Start and end carry their own zones (a London → Seoul flight). All day → an all-day event, Google’s end date the day after the last day. Still going with no planned end, a moment (end = start) or a broken old end: 30 minutes (Google refuses an empty range). A plan’s end is its planned end"),
  bullet("Repeats: the tick belongs to the repeat; changing it asks This / Following / All like any change. Each plan is its own Google event (not a Google series: 음력 and the weekend shift can’t be one), so repeats are changed in the app. ‘All events’ leaves plans changed by hand alone, as for every field"),
  bullet("Old events (232 records and 31 open plans held Apps Script event IDs on 26 Nov): taken over the first time their record changes, never before; then they get the new title and description. An unticked record holding an old event ID loses that event when it is next edited"),
  bullet("Access: the service account the export uses, with ‘Make changes to events’ on the shared calendar; no Google sign-in"),
);
C(h3("15.9.2 How It Works"));
C(table(["Part","What it does"],[
  ["src/lib/gcal/event.ts","eventOf(doc, zones) — pure: the event (summary, location, description, start, end) or why not (no start date, no offset for the zone). calendarOf(doc): the calendar key when sync.export is ‘Y’. peopleText, offsetText (+5.5 → +05:30)"],
  ["src/lib/gcal/google.ts","The Calendar API (googleapis’ Calendar part only, §15.9.6): insertEvent, patchEvent (old events too; a gone one → 404 / 410, then a new one), removeEvent (gone already is fine), canReach. Busy answers tried twice more. Settings: GCAL_FAMILY_ID; the key from GOOGLE_SERVICE_ACCOUNT_JSON (Vercel) or GOOGLE_SERVICE_ACCOUNT_FILE (scripts). A calendar with no ID is not synced (test.log)"],
  ["src/lib/gcal/sync.ts","syncCalendar(userId): a lock (gcal_state, 2 minutes; a second run asks the first to go round again); looks at records and plans changed since the cursor (updatedAt, new index), the trash, failed rows and every plan with an event; for each: wanted (ticked; a record, or an open plan) → insert, take over or patch (skipped when the sha1 of what was sent is the same); not wanted → remove. Wanted ones go first, so an event a document is leaving is taken over, not removed. At most 30 Google calls or 20 s a run; the rest waits for the next run. syncAfter (after each write route, next/server after()), syncSoon (Today / Calendar loads, every 30 s at most)"],
  ["gcal_events, gcal_state","One row per document with an event: docId, kind, calendar, eventId, hash, repeatId / occurrence, error / tries (retried until 8). The record’s sync.eventId is only a hint written beside it — the sync never rewrites a record, so it can’t race an edit"],
  ["/api/cron/gcal","Nightly at 03:17 UTC (vercel.json crons; Vercel sends CRON_SECRET; not behind the sign-in): the last 3 days again and every event’s document, so a record gone for good loses its event. Not in the export Action: that uses the read-only database user"],
  ["scripts/gcal.ts","npm run gcal: set up?, can the service account reach the calendar, how many records / plans are ticked or hold an event ID, the last run and failures; writes nothing. --run (one run now), --run --days 3 (as the nightly)"],
  ["Form","RecordForm.calendar ('family' | ''); fromRecord ticks it from sync.export ‘Y’; buildRecord writes sync.export / sync.calendar and keeps status and eventId; a form without the field (old presets, repeats) leaves the record as it was; an edit that only changes the tick is a change (calendarChanged). Undo of a delete puts the record back with updatedAt now, so the sync sees it"],
],[2400,6960]));
C(spacer());
C(h3("15.9.3 How an Event Follows Its Record"));
C(table(["What happens","The event"],[
  ["A plan starts or is done","Its record takes the plan’s event (the copied sync.eventId, or plan.recordId); patched, not made again"],
  ["A record goes back to Coming up","The plan takes the record’s event"],
  ["A repeat’s plan dropped and made again for the same day","The new plan takes the old one’s event (repeatId + occurrence)"],
  ["Unticked, deleted, a plan deleted","Removed. Undo or restore makes a new one"],
  ["A copy","Its own event"],
  ["A Google failure","Kept on the row and tried again on the next runs"],
],[3400,5960]));
C(spacer());
C(h3("15.9.4 Setting Up (done 26 Nov)"));
C(
  num("Google Cloud: the Google Calendar API turned on in the service account’s project"),
  num("Google Calendar (on a computer): Family → Settings and sharing → Share with specific people → the service account’s client_email, ‘Make changes to events’; the Calendar ID from Integrate calendar"),
  num("Vercel, the log.fargaze.co project only: GCAL_FAMILY_ID, GOOGLE_SERVICE_ACCOUNT_JSON (the whole key file), CRON_SECRET. Settings take effect at the next deployment"),
  num(".env.local: GCAL_FAMILY_ID; npm run gcal → ‘reach the calendar: ok (Family …)’"),
);
C(h3("15.9.5 Tested"));
C(
  bullet("event.ts: 35 checks through the real form builder — BST, GMT, KST, IST +5:30, a London → Seoul flight, both summer-time change days, all-day over the new year and on 29 Feb, still going, planned ends, place / someone else’s place, people, untick, old records"),
  bullet("sync.ts on a copy against in-memory stand-ins for the database and Google: 38 checks — every row of §15.9.3, old events, 40 at once (30 then 10, no duplicates), the lock, not set up, the nightly clean-up"),
  bullet("By Hyoje on production (26 Nov): a plan made with the tick, edited, started, unticked. Not tried: editing an old Apps Script record"),
);
C(h3("15.9.6 The Build’s Memory (26 Nov)"));
C(p("npm run build stopped with ‘JavaScript heap out of memory’ on Hyoje’s WSL machine: the type check had used about 1.6 GB, and importing the whole googleapis library for the Calendar types took it to about 2.0 GB, Node’s limit there. google.ts imports googleapis/build/src/apis/calendar only (back to 1.6 GB), and the build script gives Node 4 GB (NODE_OPTIONS=--max-old-space-size=4096 in package.json). Even the code before 26 Nov failed a build held to 2 GB, so the margin was already thin."));

C(h3("15.9.7 Vercel’s CPU and the Pro Plan (26 Nov, v4.39)"));
C(p("Vercel warned that the free plan’s 4 hours of Fluid Active CPU (30 days) were 90 % used. Daily use since 10–12 Nov ran at 10–18 minutes a day, so the free plan could not carry it (5–9 hours a month); about a quarter was the middleware. Hyoje took Pro the same day ($20 a month with $20 of usage credit; billed on the 26th; a spend limit set). Observability (12 hours) showed the background work as the largest part, and it was cut:"));
C(
  bullet("Today’s links (plans → /entry/plan/<id>, records → /records/<id>, + New, presets) have prefetch={false}: Next.js had been asking the server for every plan’s page in the background (352 times in 12 hours)"),
  bullet("Offline warm-ups: Today’s item warm-up every 2 hours (was 20 minutes), records still going + 8 recent (no Done list); the page-change refresh every 30 minutes (was 5) and no longer fetches again what the page has just loaded; Copy recent saves its top 6 results (was 12); sw.js skips a copy saved within 6 hours (one record, plan or stamp; pages) or 30 minutes (lists) — x-offline-saved"),
  bullet("The middleware’s matcher leaves out /api/: every API handler checks the session itself (requireUser / auth(); checked one by one); the old debug routes db-stats, data-check, test-sheets and health got their own check (db-stats returned a sample record). Pages still redirect to the sign-in"),
  bullet("The Google Calendar sync: src/lib/gcal/config.ts holds the settings; googleapis is imported only when an event is sent; syncSoon at most every 2 minutes"),
  bullet("Tested: a production build run without a sign-in — every API route 403, /entry redirected; the sync’s 38 checks again. Building itself does not count: Active CPU is the functions’ CPU only"),
);

C(h2("15.10 The Calendar’s Hide List (v4.38)"));
C(p("Asked for by Hyoje on 26 Nov: the category list was long and rarely used, and he wanted to hide at the activity level, records and plans apart (아침 준비 means something as a record, not as a repeated plan)."));
C(
  bullet("The filter panel: Time zone, Activity type, then Hide — the fixed switches first (Reading & study, 평일 업무, 음료 @ 집, 회사, 사이트, 2단지; the old ‘Rows’), then his own entries ‘category – activity’ or ‘category – All’, each for Records, Plans or Both. In Hide a tick means hidden (the Rows ticks meant shown before). An entry keeps its tick (switched off for a while) and a × to remove it. Add: category → activity or All → Both / Records / Plans → Hide; adding one already there ticks it again"),
  bullet("Where it applies: every Calendar view, the Year counts, Calendar search (records and plans each by their own entries) and the side calendar. Today’s Coming up never uses it — a hidden plan still shows there"),
  bullet("Carried over: categories ticked off before became ‘<category> – All · Both’ entries (until the list is first saved, the API makes them from hiddenCategories, which is kept for that only)"),
  bullet("Moved to /admin/calendar-settings (linked under ‘Calendar’ at the bottom of /admin): Hidden activities (exact names, records and plans, every view and search; Today not affected) and Category colours. The Calendar now saves only the fields changed in its panel, so an open Calendar can’t put back old colours or names"),
  bullet("Code: src/lib/calendar/hides.ts (HideEntry { category, name | null, scope, on }; isHiddenBy, hidesFrom, parseHides, hidesParam); calendar_settings.hides; EventFilters.hides / plans (buildPlanEvents sets plans); applyFilters(events, hides, …); /api/calendar and /api/calendar/search take hides=[[category, name, scope], …]; /api/calendar/options adds activities (the Activities list) for the picker"),
  bullet("Tested: 14 checks of the rules on the page and server paths; rendered at 344 px and 1280 px; saving sends only the Hide list"),
);

C(h3("15.10.2 Swipe and the Side Calendar (27 Nov, v4.39)"));
C(
  bullet("Swipe (Hyoje, 27 Nov: ‘A for now’ — a simple swipe, not Google’s follow-the-finger): on a phone, a mostly sideways slide of at least 60 px within 0.8 s moves Day, 3 days, Week, Month and search’s Month mode to the next period (finger to the left) or the previous one (to the right), and the new period slides in. Not Year, Schedule or the search list; not while a pop-up is open. Up-and-down scrolling and short slides are left alone; a tap on an event still opens it (a moved finger makes no click; one just after a swipe is swallowed)"),
  bullet("How: src/app/calendar/_lib/useSwipe.ts on a wrapper around the view — touch events, not pointer events (the browser cancels pointer events once it scrolls the hours). The area and everything inside it is touch-action: pan-y pinch-zoom: without it a slide to the right was taken by the browser as its own gesture and its end never arrived. Tested with simulated touches in every view, both ways"),
  bullet("Today’s side calendar swipes by day the same way (not while the day picker or the filters are open)"),
  bullet("Side calendar height (bug, 27 Nov): TimeGridView measured its room from the top of the page; in the side calendar, which stays put while Today scrolls, a change on the page while scrolled cut it short. pinned (SideCalendar) measures from the top of the screen and again on scroll"),
  bullet("☰ on the side calendar (Hyoje, 27 Nov): the Calendar’s Activity type and Hide list in a small panel, with a count of what is hidden; changes show at once and are saved for the Calendar too (only the fields changed). No Time zone there: the side calendar uses the phone’s (CalendarFilters onTz optional)"),
);

C(h2("15.11 Widget Improvements after Phase 5 (v4.40)"));
C(p("Hyoje’s list of 27 Nov for the old widgets — Drinking, Exercise, Interactions — done 27 Nov and pushed. Shared changes at the end."));
C(h3("15.11.1 Drinking"));
C(
  bullet("Summary: the left column holds Drink type, Occasion and Relation; People fills the right column alone, with as many names as the left column has rows (at least 10; the server sends up to 20). A person’s % is the share of the names shown"),
  bullet("Trend: the old Freq tab (drinking days) is gone — the rest bands carry it; Rest moved to the first place, is called Freq and opens by default; Amt(all) → Amt(sum), Amt(day) → Amt(ave)"),
);
C(h3("15.11.2 Exercise Trend"));
C(
  bullet("The item name opens the item’s pop-up for the whole window (as before); a tap on a filled timeline cell opens that cell’s own pop-up: the day total and the biggest set by day over that week / month (the line joins across days off, which have no dot — Hyoje), then each day’s sets (e.g. “11/07 Sat · 80 · 30 · 30 · 20”). At Day grain only the day’s sets. Empty cells do nothing"),
  bullet("API: exercise.itemTrend with cellFrom / cellTo (YYYY-MM-DD) → computeExerciseItemTrend(…, whole = true): every day kept (no leading trim) and `days` (each day’s sets)"),
);
C(h3("15.11.3 Interactions — the record is the unit"));
C(
  bullet("The rule (Hyoje, 27 Nov, his two-dinner example): a dinner with 윤지, 윤희 (가족) and three 친구 for 2 hours, and another with 윤지 for 2 hours → total 2 records, 4 h; 가족 2 (100%), 4 h; 친구 1 (50%), 2 h; 윤지 2, 4 h; each of the others 1, 2 h. Before, each person in each record counted (the old 236 records vs 507 in the bars)"),
  bullet("Mixed slices (Hyoje’s choice of three): a record sits in ONE slice — the mix of its relation types (“가족 + 친구”), likewise for Method (“대면 + 웹콜”) — so each pie adds up to the total. Unique people: each person once, under their most frequent relation type / method"),
  bullet("Summary layout: two columns whose rows line up across (the totals with time, Relation type pies, Method pies, By activity); Count / Time on the left, Relation and Method filters on the right — both apply to the whole Summary; a record counts when at least one of its people groups passes both. The filter lists are the single values of the period, whatever is filtered"),
  bullet("By activity (between Method and People): records (count or time) on the left, unique people on the right; tap a category for its activities in both columns; the first 6 lines show, ▾ by either title unfolds the rest. % only where the card is wide"),
  bullet("People: 15 names by Count or Time; 3 columns of 5 when wide, 2 (8 + 7) on the outer screen; number only (no %); a short fixed grey track so names get the room (Hyoje: the short bars of columns 2–3 left most of the row grey)"),
  bullet("Trend: the same rule — records per mixed band for Relation and Method, each person once per record for People; a record with no people group does not count; the filter lists from the single values (`allMethods`, `allRelations` per bucket); the longer bar palette (five person colours repeated once mixes arrived). Count only (Hyoje)"),
  bullet("Code: src/lib/insights/interactions.ts — computeInteractionsSummary(docs, method, relation, topN 15) → options, interactions {total, byCategory, byMethod: {count, seconds}}, people, activities, topPeople (top N by count ∪ top N by time); computeInteractionsTrendBucket; MIX_SEPARATOR ' + '. route: `relation` param"),
);
C(h3("15.11.4 Shared changes"));
C(
  bullet("MetricPieBlock (Sleep, Bowel, Journeys, Interactions): legend to the RIGHT of the pie, wrapping below it in a narrow cell; legend 10 px (was 9; 11 tried and found a little big); pie 76 px (was 56)"),
  bullet("One duration format (Hyoje, 28 Nov: minimise variations and hard-coding): src/lib/format/duration.ts formatDuration(seconds, empty = '—') — under a day “13h 5m”, “3h”, “45m”, “0m”; a day or more “2d 03h 05m”. The Insights helper, the record pane (Search, Today) and Spending (empty = '') all use it"),
  bullet("CssStackedAreaChart: two optional props, off by default — totalLabel (the line’s name; default “Total”) and onPointClick (a tap on a point calls it instead of only toggling the tooltip)"),
);

C(h2("15.12 Time Use (new widget, v4.40)"));
C(p("Hyoje, 27–28 Nov: “how I spend my day, week, month or year” — how many hours of the period were recorded, and what the recorded hours went on. A new “Time Use” group at the bottom of Insights. Summary and Trend."));
C(h3("15.12.1 The rules"));
C(
  bullet("Left out: every activity whose name ends in “(기간)”; 음료 done 혼자 at 집 / 회사 / 사이트 / 2단지 (the Calendar’s quiet-row rule, always applied — not tied to the Calendar switch); records whose Relationship is 타인 (someone else’s doing; Hyoje, 28 Nov — a long 타인 trip record had been halving his activities); the Hidden activities of /admin → Calendar settings (exact names; the Calendar’s default when unset); records with no end; zero-length records"),
  bullet("Recorded = time covered by at least one record; overlaps are not counted twice. Unrecorded = the rest (it also holds untitled things, e.g. scrolling social media). The current period stops at the viewer’s now (sent by the page as local wall clock)"),
  bullet("Overlaps split evenly, moment by moment: 저녁 준비 18:00–19:00 with 공부 봐주기 18:30–19:15 → 45 min and 30 min. Zero-length records add nothing. (v4.42: a record wholly inside another took its time in full. v4.48: replaced by Hyoje’s own choice per overlap — interrupt, share or in the background — §15.17; this even split is now the ‘share’ choice, and the Sum view counts every record whole)"),
  bullet("평일 업무 and 휴일 근무 are background: whenever anything else runs, the others take that time in full (sharing evenly among themselves) and the work record gets none; what is left is “일상 업무” (e.g. 09–18 with 점심 1 h and two overlapping meetings 15:00–16:30 → 일상 업무 6 h 30 m)"),
  bullet("식사, 음료 and 음주 are split by EVERY cross activity, no exceptions: “식사 · 업무”, “식사 · 평시”, “식사 · 여행” … (Hyoje, 28 Nov: no special rules; a trip is looked at through the global Activity type filter)"),
  bullet("Times: each record is cut to the period by its own wall clock, then laid on real time (datetime − offset), so records logged in different zones overlap only when they really did"),
  bullet("Switches (remembered per device): 수면 — off takes the time any 수면 record covers out of the period too (waking hours); 일상 업무 — off takes out the time when only work was running (what was done during work still counts); Category | Activity — the list grouped, or every activity on its own (a meal keeps its cross activity, “점심 · 업무”; the same name in two categories joins into one row). The header says what is out: “recorded of 408h 58m (without 수면, 일상 업무)”"),
);
C(h3("15.12.2 Summary"));
C(
  bullet("(v4.48) Split | Sum switch next to Category | Activity (remembered per device; API mode=sum on timeUse.summary / .records / .trend): Split = the rules above, adding up to the clock; Sum = every record’s whole length in the period, overlaps counted in each, background work under its own name (평일 업무, not 일상 업무), the switches leaving out the 수면 / work records themselves. In Sum the header shows the summed time and the recorded clock time; the bar is the share of the summed time, with no Unrecorded, so the bar and the list’s % agree; the Records pop-up shows each record’s whole time and ‘45m in Split’ when less; the Trend has no Unrecorded band and its line is ‘Sum’ (it may pass 24 h)"),
);
C(
  bullet("Header: recorded hours of the period, coverage %, recorded hours per day, the dates"),
  bullet("A 100% stacked bar of the whole period (Hyoje doubted a pie with this many entries): categories in colour — or, with the switch on Activity, every activity (v4.46) — unrecorded grey at the end; hover / tap a segment for its time and share"),
  bullet("Recorded time list (the bar’s legend, same colours): hours, % of recorded (wide only), per day (per calendar day); tap a category for its activities; (v4.42) 80% | 90% | 100% by the title shows the top lines making up that share of the recorded time, “+N more” for the rest — 90% first (v4.46; was 80%; before 29 Nov the first 6 lines + ▾)"),
  bullet("Colours (v4.42, v4.46): ranked as if 수면 and 일상 업무 were both on, so a switch doesn’t move them — categories by colourSeconds.categories; on Activity, each activity by colourSeconds.activities (as the Trend), in the bar and the list (before 4 Dec an activity row took its category’s colour). The palette has 14 colours, so with more activities colours repeat"),
);
C(h3("15.12.3 Trend"));
C(
  bullet("The shared grain × count window (Day / Week / Month; 26 weeks by default), anchored at min(period end, today); the newest bucket stops at now. Each bucket is a Summary over its own dates — same rules and switches. Per day is per calendar day: a day still running counts as one whole day, so the newest Day point shows what was recorded so far (v4.77; it had been stretched to 24 h)"),
  bullet("A stacked AREA in hours per day (a full stack is 24 h, less with the switches off) — stacked bars first, changed the same day to match the other Trend views and read better over many buckets: the top 7 categories (or activities) of the window, Others, Unrecorded on top; the line is recorded hours per day (“Recorded”); the tooltip lists every band and the recorded %"),
  bullet("Others in detail (Hyoje chose of four): a tap on a point opens that bucket’s own Summary in a pop-up (no extra loading — the Trend data holds each bucket’s breakdown); ‹ › step between buckets; the content scrolls inside the pop-up. A per-day vs absolute switch was considered and dropped (the shape is the same)"),
);
C(h3("15.12.4 Code"));
C(
  bullet("src/lib/insights/time-use.ts: isExcluded(doc, hiddenNames), categoryLabel, toRecord, computeTimeUse(records, fromWall, toWall, withSleep, withWork) (pure; the sweep), loadRecords, computeTimeUseSummary, computeTimeUseTrend; BACKGROUND_NAMES, ROUTINE_WORK"),
  bullet("Route metrics timeUse.summary and timeUse.trend (params now, sleep=0, work=0; grain, buckets)"),
  bullet("Pages: src/app/insights/_widgets/TimeUseWidget.tsx (Summary, switches, the bucket pop-up), TimeUseTrendView.tsx; registered in insights/page.tsx (group “time-use”)"),
  bullet("Tested on the computation alone (Hyoje’s examples, the work background, exclusions, zones, the cut at the period, the switches) and rendered with generated data at 344 / 884 px; not run against the real database by Claude"),
);

C(h2("15.13 How Often (new widget, v4.41)"));
C(p("Hyoje, 27 Nov (asked for as “Frequencies”; named How Often on 28 Nov): how often something regular is done — 목욕, 손톱 깎기, 라운드, 조윤석 통화 — and how long it has been since the last time, against the averages. In the “Time & Habits” group (the Time Use group renamed), next to Time Use."));
C(h3("15.13.1 Items and the Add pop-up (shared with Since Then)"));
C(
  bullet("Three kinds of item (Hyoje, 28 Nov): an ACTIVITY (category + activity); a TITLE — the third level, category › activity › title: the whole title must match (spaces at the ends ignored), under its own activity only; CONTAINS — the records of one activity whose title contains a keyword, any case (여행(기간) + BeatOffice → BeatOffice 속리산 등산 여행 …; 구매 › 생활 + 장보기 → Morrisons에서 장보기, Lidl에서 장보기 …), for titles that can’t be made the same the way 턱걸이 21개 became 턱걸이"),
  bullet("One search box over the whole tree (finding an activity in the category list was hard): activities whose name or category contains the text; then, for each activity whose titles contain it, a Contains line — only when that means two or more different titles, otherwise it would equal the title; then the titles, each under its category › activity, most used first, with record counts. With the box empty, a category → activity pick still works. Already-added items show as added"),
  bullet("Cards are kept in insight_settings (§6.15) until × removes them: an ad hoc card that can stay as long as he is interested"),
  bullet("Counted up to today (the viewer’s local date); the global period and cross filters are not used (Hyoje: today matters here; a note under the cards says so). Records whose Relationship is 타인 COUNT — unlike Time Use, the question can be about someone else’s doing (윤희’s playdates)"),
);
C(h3("15.13.2 The numbers"));
C(
  bullet("Counted by days: two 목욕 on one day = one day done. A record counts on its END day (its start day when it has no end) — Hyoje, 28 Nov, for the (기간) records: a 독서(기간) from 3 to 20 Nov is done on 20 Nov. It applies to every record, not only (기간) names, so no name is hard-coded; a record crossing midnight counts on its second day"),
  bullet("Windows ending today: 5y, 3y, 1y, 6m, 3m, 1m (5y was dropped for 3y, then both kept; seven bars still fit the Fold’s outer screen, so no 5y/3y toggle). A window of N months = the days after “today N months back” up to today (1y on 28 Nov 2026 = 29 Nov 2025 … 28 Nov 2026, 365 days). Every N days = the window’s days ÷ the days done; none done → “–”. Windows reaching back before the ITEM’s first day (v4.59, Hyoje 9 Dec; was: the user’s first record): the shortest of them is cut at that day and marked *, the longer ones show n/a and no bar (windowPlan in how-often.ts, shared with How Long) — a 정수기 filter first changed in March showed ‘every 913 days’ on 5y. Under each number: the days done in the window, small (1,000 and more as ‘1.2k’, countText)"),
  bullet("Days since = today − the last day done (0 = today)"),
);
C(h3("15.13.3 The card"));
C(
  bullet("Like Exercise’s item blocks, two per row: the name (a Contains card shows the keyword in quotes), the category or category › activity, × to remove, “last 25 Nov 2026 · 3d ago”"),
  bullet("A bar chart: the six window bars in a pale tint of the accent, then “Since” solid, set apart by a thin rule; slim bars with rounded tops; the numbers on a card-coloured chip (10 px; Since 11 px bold). Each window bar draws a thin dashed line from its top to the right edge, over the bars, so it is easy to see where “Since” reached (Hyoje’s idea). No overdue colours and no outer-screen variant (Hyoje). A tooltip per bar: “1y: 52 of 365 days → every 7.0 days”"),
);
C(h3("15.13.4 Code"));
C(
  bullet("src/lib/insights/how-often.ts (pure; the widget imports it): HowOftenItem, WINDOWS, computeCard(item, days, today, firstRecord), monthsBack, daysBetween, sameItem, itemLabel, itemPath, kindLabel, parseItems, readItems"),
  bullet("src/lib/insights/how-often-db.ts (server): matchOf(userId, item), loadCards (one aggregate per item grouping by the end-or-start day; the user’s first record), searchItems (the picker’s search)"),
  bullet("GET /api/insights/how-often ?today= → { items, cards }; ?q= → { hits }; ?options=1 → { activities } (the Activities list); PUT { items }"),
  bullet("src/app/insights/_widgets/HowOftenWidget.tsx (Bars, ItemCard); src/app/insights/_components/ItemPicker.tsx (the shared Add pop-up; `top` holds extra controls); registered in insights/page.tsx (group id “time-use”, title “Time & Habits”)"),
  bullet("Tested on the computation (month arithmetic, windows, the cut, dedupe, parsing) and rendered with generated data at 344 / 884 px, light and dark; not run against the real database by Claude"),
);

C(h2("15.14 Since Then (new widget, v4.41)"));
C(p("Hyoje, 27 Nov: days since he started something (“8 years and x months and xx days since I started taking avodart”, since he started journaling) and days since he last did something (금주 = since the last 음주, 조윤석 통화, SENA OB 모임, 스크린, 라운드, 정원 물주기). No frequency — that is How Often; the same item can be in both."));
C(
  bullet("Items as How Often’s (§15.13.1: the shared Add pop-up, the three kinds, insight_settings, today-based, 타인 counted), plus First or Last, chosen at the top of the pop-up (Since last by default). First = the START day of the earliest record; Last = the day the latest record counts on — its end day, or its start day when it has no end. A day after today is skipped. The same item may be added twice, once each way. No own names for cards (Hyoje: keep it simple)"),
  bullet("A card: the name, FIRST / LAST with the category › activity, the time since in calendar years, months and days (“8y 8m 25d”; zero parts left out; “Today” for 0), then “3,192 days · first 3 Mar 2018”. Whole months first, then the days left (31 Jan → 1 Mar = 1m 1d); 29 Feb + 1 year = 28 Feb"),
  bullet("A quiet note (accent colour) when a round number is within 7 days, today included: every 100 days below 1,000, every 1,000 above; and each whole year (“1,000 days in 3 days”, “1 year in 3 days”, “9 years today”); the nearest one shows"),
  bullet("Cards in the order added, two per row, three when the widget is wide (@container); “Descriptive” badge (was “Facts” until v4.72, Hyoje 11 Dec: like the other widgets)"),
  bullet("Code: src/lib/insights/since-then.ts (pure: SinceItem, ymdBetween, noteFor, computeSinceCard, parseSinceItems, readSinceItems); since-then-db.ts (loadSinceCards, using how-often-db’s matchOf); GET / PUT /api/insights/since-then (the picker’s search comes from /api/insights/how-often); src/app/insights/_widgets/SinceThenWidget.tsx"),
  bullet("Tested on the computation (16 checks: borrowing across months, leap days, round-number notes, parsing) and rendered with generated data at 344 / 884 / 1280 px; not run against the real database by Claude"),
);

C(h2("15.15 29 Nov improvements (v4.42)"));
C(p("Hyoje’s list of 29 Nov, all built the same day and confirmed working (“I’ve tested all four items and everything worked well”). Each change keeps the rest of its section as it was."));
C(h3("15.15.1 Time Use (§15.12)"));
C(
  bullet("NESTED RECORDS: a record lying wholly inside another running one takes that time in full and the outer one gets none of it — the 일상 업무 way (대변 13:30–13:45 during fargaze-log 개발 13:00–15:00 → 대변 15m, 개발 1h 45m). Partly overlapping records still split evenly (저녁 준비 18–19 + 공부 봐주기 18:30–19:15 → 45 / 30 min). Judged on the records’ whole real times; equal spans split; nested deeper, the innermost wins and what is left among the inner ones splits evenly (A 10–16 holding B 11–13 and C 12–14 → A 3h, B 1h 30m, C 1h 30m). Code: holds(outer, inner) in time-use.ts; in the sweep, takers = the running records not holding another running one"),
  bullet("LEFT OUT: every record in the categories 기록 and 기념 (notes and anniversaries, not time spent). Hyoje keeps doings out of 기록 from now on and corrects old ones by hand (일식 관찰 is now an activity of 야외에서 놀기; the old 기록 renamed 일식 발생, which drops out by itself). NOT_TIME_CATEGORIES"),
  bullet("간식 (식음) is split by every cross activity like 식사 / 음료 / 음주 (MEAL_WORDS). 기록, 기념 and 간식 join the list of Korean names to move into per-user settings"),
  bullet("RECORDS POP-UP: a tap on an activity (Category view: inside an opened category; Activity view: any line; also inside a Trend bucket’s pop-up, for its dates) opens its records — title, day, times, place, newest first, and what each gave that line in the period (“of 1d 00h 00m” when less than its length: overlaps, nesting or the period’s edges). A tap on a record opens the Search detail pane. Metric timeUse.records (name, category?) → computeTimeUseRecords, using computeTimeUse’s onGive callback, so its totals match the Summary; at most 500 rows"),
  bullet("FIXED COLOURS (Hyoje: stay regardless of the 수면 switch): the colours are ranked by colourSeconds — each category’s and each Activity-view line’s seconds AS IF 수면 and 일상 업무 were both on, worked out in the same sweep — so turning a switch off no longer moves them. The Trend sums it over its window. _lib/time-use-colours.ts colourOrder"),
);
C(h3("15.15.2 Insights layout"));
C(
  bullet("Slim “Planned” cards (a dashed line with the name, about 40 px tall) so no widget is forgotten: Place and Travel & Business Trip in Places & Travel; Golf, Reading, Study, Movie in a new group Hobbies & Interests; a new empty group Financial Status (“No widgets planned yet”). A folded group lists them after its widgets as “planned: …”, not counted. page.tsx soon(id, label) entries"),
  bullet("Interactions moved to the end of Time & Habits; the empty Work & Social group removed"),
);
C(h3("15.15.3 Today and the form"));
C(
  bullet("END NOW ON A SLOW SIGNAL: it went Done → In progress → Done because, after a successful send, the reload took longer than 3.5 s and the service worker answered with the copy saved before the End. Now a sent change stays shown (sentWait) until a fresh Today arrives. The data was always right"),
  bullet("NEEDS DETAILS (Hyoje picked “save the end time but don’t make it done”, made automatic): when only details that can wait are missing (foods, required groups, cost, ingredients — CAN_WAIT), ending saves the record with its real end and marks it log.needsDetails; Today keeps it in In progress as “ended … · needs details” with an amber Fill in; a save with everything clears the mark and it goes to Done. Only from Today’s ways in — a new entry, an open record or plan being ended, or a record already marked; an ordinary edit of an older record still refuses. Everything else treats it as ended. drafts.ts allowUnfinished, TO_FINISH; index { userId, needsDetails } (partial)"),
  bullet("ALL-DAY PLANS: the Coming up button is Done (an all-day record on the plan’s own day, or up to its planned end); a long press still offers Start now / Done now; queued offline as op ‘done’. (v4.50, Hyoje 6 Dec; wording v4.53) An all-day plan means either ALL DAY (휴가, 여행) or SOMETIME THAT DAY, time not decided — the plan doesn’t say which; the button does: Done (all day) makes an all-day record, Done now a record at that moment. Either way it stays a plan on its day, after it, and when its form changes its date; only Done (all day), Done now (that moment) or Start now make it a record. A NEW all-day entry is a plan for today or later and a record for a past day (kindOf: plan while its day, in its own zone, is not over). An all-day record moved to a later day goes back to Coming up, as a record still going does. Until v4.49 an all-day entry for today was a record at once (from 00:00) — superseded"),
  bullet("NOW COLOUR: also on a plan opened in its form, and checked every 5 s (was 20 s). A start is kept to the minute: 10:30 is “now” until 10:31:00, then red"),
  bullet("KEYBOARD DATES: a date box hands over a date at every key (0002, 0020, 0202 on the way to 2027), and End / Planned end jumped by each; now they follow only a start that looks real (1900–2199), measured from the last real start"),
  bullet("COPY OF A FUTURE PLAN keeps the plan’s own start date (its planned end moves with it); a plan for today or overdue, and Copy recent of a record, still copy to today. forms.ts copyForm"),
);
C(h3("15.15.4 Calendar and Repeat"));
C(
  bullet("The Calendar’s time zone is kept in calendar_settings.timeZone until changed (same on phone and computer); null = follow this device; choosing the device’s zone again goes back to following it; the amber “Shown in …” tag still shows when it isn’t the device’s"),
  bullet("Repeat, monthly on day 29–31: “In a shorter month: skip it / the last day / the 1st of the next month” under “At a weekend” (log_repeat.monthShort null | last | next). The weekend move applies after it (day 29, last day, Friday before: Feb 2027’s 28th is a Sunday → 26 Feb). repeats.ts shiftedDay"),
  bullet("Tests (cloud, scripts gone with the container): nesting 9 cases; record shares = Summary; colour order the same under all four switch settings; short months 10 cases; needs-details 6 cases; the models keep timeZone, monthShort and needsDetails (new Model(…).toObject()); copy of a future plan. Rendered: the Insights layout and the records pop-up. Full build passed. Not run against the real database by Claude; Hyoje tested on the site"),
);

C(h2("15.16 Korean names as settings, and the 2–4 Dec fixes (v4.43)"));
C(p("Built 2–4 Dec 2026 in steps (names-1 … names-4c, each tested by Hyoje on test.log and pushed), with production fixes between them. Decided by Hyoje: the defaults are his own names; a rename moves the setting, so the locks go; the Korean screen text becomes English; labels made from his words become English too — except 기타, which became a “Not given” word setting, because 기타 is also a real value."));
C(h3("15.16.1 The names the code looks for (name_settings, §6.16)"));
C(
  bullet("35 settings in six groups on /admin/names (Settings on /admin): Activities (Sleep activity 생리 › 수면, Bowel activity, Exercise and Transport categories, Background work 평일 업무 / 휴일 근무, Meals and drinks 식사 / 음료 / 음주 / 간식, Categories that aren’t time 기록 / 기념, Reading rows, Long-period ending (기간), Default cross activity 평시); Calendar & Time Use (quiet work and drink rows and places, Routine work label 일상 업무, Starting hidden activities 정식 운동 / 약식 운동); Places (Home 집, “No place” words na / n/a); Fixed values (Relationship 혼자 / 함께 / 타인, People method for someone else’s, Meal types, Journey purposes, Transport methods, Return types, Golf cross activity, Spiciness levels H / M / L, Home currency GBP); Sleep & Bowel (Sleep quality, Bowel quality and How it went in order, values kept folded); Words (Serving unit 인분, Exercise day-total mark 총, Stand-in person, Caffeine ingredients, “Not given” word 기타)"),
  bullet("Each row says what uses it and shows the default; a changed one can be reset. A value is chosen from the list it belongs to (activities, categories, places, people, currencies, ingredients, a reference list …). A value missing from a master list is refused; one missing from the records’ own values (places, people, set styles, units, sleep quality) is only a warning, as an old value may not be in the recent list"),
  bullet("Every page reads them: server code through loadNames(userId), client pages through useNames() (NamesProvider). Moved in steps: Insights modules (names-1); Calendar, Today and the form (names-2); the widgets (names-3a); the remaining Korean screen text into English (names-3b); the page and the rename link (names-4). Before each step, the old and new code were run side by side over the same generated records and gave the same results; a run with every Korean word changed proved the settings are really used"),
  bullet("Deleting an admin row a setting names is refused, saying which setting"),
);
C(h3("15.16.2 Renames move the names, plans, repeats and the Hide list"));
C(
  bullet("A rename or move of an activity or category, or a rename or merge of a reference-list value, on the admin pages now also changes every setting holding the old name (수면 → 잠 changes Sleep activity), and the preview says so. The change-list entry keeps each changed setting’s before and after; Undo puts back only settings still equal to the after (a hand edit since is kept). followRename / restoreNames"),
  bullet("Open plans (log_plan) and repeat rules (log_repeat) follow the same renames, with Google Calendar synced after; Undo restores the plans from saved snapshots. planFollow.ts"),
  bullet("(names-4c) The Calendar’s Hide list (§15.10) follows too: a renamed or moved activity’s entries change with it; a merged-away activity’s entries are dropped; a renamed category’s entries change; a merged category’s activity entries move and its “All” entry is dropped; duplicates are joined. Undo restores the list if it hasn’t been changed by hand since. rename.ts hidesAfter; extra.calendarHides"),
  bullet("The locks on code names (IN_CODE, lockedNames) are removed from rename.ts, renameRef.ts and renameItem.ts"),
  bullet("The sheet-era “N in ~2025 / N in 2026” counts are gone from the rename preview and Find & Replace: “2,735 records (2019–2026) will change.”"),
  bullet("Known limits: Find & Replace and currency renames do not move name settings; an alcohol rename does not change repeat rules"),
  bullet("Renaming a place that has no point: Place points › Missing points › Rename (since v4.28, §15.5.10) — exactly that name in Place, From and To and favourite-place periods, e.g. “ACS Middle School Drama Class” → “ACS - Middle School Drama Class”, which then uses ACS’s point. Someone else’s place (location.other) is not covered: it has no point; rename it with Find & Replace, field Other location"),
);
C(h3("15.16.3 Repeats"));
C(
  bullet("A repeat that ends (On a date, or After N times) is made in full at once, whatever its frequency (it used to stop at 60 days, or 400 for far-apart ones), up to ten years ahead and 1,000 plans; it is topped up when fewer than 370 days are left, and marked filled for good when it reaches its end. Rules made before 4 Dec grow on their next refresh. Ends never keeps the old horizon. repeats.ts horizonFor, fillDue, MAX_PLANS"),
  bullet("The record detail pane (Search, Calendar) shows a Repeats row (“Weekly on Tuesday”) for a record or plan that belongs to a repeat (GET /api/entry/repeats?record=)"),
);
C(h3("15.16.4 Insights"));
C(
  bullet("(29 Nov, after v4.42) Time Use’s list: 80% | 90% | 100% by its title shows the top lines making up that share of the recorded time (default 80%; 90% from v4.46), with “+N more (10% or less)” — replacing the first 6 lines + ▾. linesFor"),
  bullet("(4 Dec, v4.46) Time Use’s bar follows the Category | Activity switch; on Activity, activities have their own colours in the bar and the list"),
  bullet("(4 Dec) The global filter is compact: two lines on the Fold’s outer screen, one on the inner. Two small buttons bottom right after the page is scrolled 400 px: ↑ Top, and Fold — folds the group across the top of the screen and brings its heading back into view"),
);
C(h3("15.16.5 Production fixes 2–3 Dec"));
C(
  bullet("END DATE JUMPED TO TOMORROW: Chrome hands a typed time over at every key (15:02 on the way to 15:22), and against a 15:20 start an End date the app filled in became the next day and stayed. Now an End / Planned end date the app filled in is worked out again at every change of the time; a date picked by hand, or a loaded record’s, is never touched"),
  bullet("SUMMER TIME: a zone code that can’t be right on its date and time (BST on 2 December in London) — in the form, a changed date or time swaps it for its partner (GMT ↔ BST) when only that fits (fitZone); on saving, a code still wrong is a WARNING, not a refusal (Hyoje), naming the right code. time.ts zoneFits (in the hour the clocks go back both fit)"),
  bullet("STAMPS ON A WEAK SIGNAL: the phone now makes a stamp’s id before the first try, and the server returns the stamp it already has for an id it has seen — a try that reached the server but timed out on the phone had made a second stamp. A note or End on a stamp is checked against the phone’s queue when saved, and waits as its own PUT in the outbox if the server can’t be reached (shown on the stamp meanwhile) — a note written into a copy already sent was lost"),
  bullet("“ON PHONE” AFTER END NOW ON GOOD WIFI: the service worker’s 3.5 s timer was never cleared, so it fired after every answer and marked the signal weak for a minute; the next reload then got 0.4 s and showed the saved copy briefly. sw.js within() clears it"),
);
C(h3("15.16.6 The form’s suggestions (written down 4 Dec, v4.44)"));
C(
  bullet("SOURCE: the values already used in records, worked out per user by computeUsed in src/lib/records/formOptions.ts (used.*). Place, From, To and Someone else’s place share ONE list, used.places = the values in location.activity, location.other, transport.from and transport.to, plus every place point’s name (even one no record uses). So a name in Someone else’s place is offered in Place too, and a point row’s name is offered until the row is renamed or deleted. Every name ranks by use alone (v4.47, Hyoje 5 Dec): place labels (집, 회사 …) are values records hold, so they rank like any name — before 5 Dec, Place, From and To put every label first, sorted by name, and a label never used was offered too. Other lists: online, people, purchase / drink / food / exercise items and units, set styles, sleep quality, cities, themes, activities"),
  bullet("ORDER: uses in the last 12 months first (activities: the last 30 days), then uses ever, then by name (merge). FILTER as you type (fields.tsx filterSuggestions, at most 8): the exact value first, then names that start with the text, then names that contain it, any case. The Place box filters on the Place part (before “ - ”), so typing acs shows ACS, ACS - Theatre, ACS Cobham …"),
  bullet("ONE LIST for Place, From, To and Someone else’s place is Hyoje’s choice (4 Dec): not to be split"),
  bullet("KEPT: in entry_cache (key formUsed) and in each server’s memory for 10 minutes (CACHE_MS). A saved copy older than that is still answered once while a fresh one is worked out after the answer; the phone also keeps the last lists (localStorage fg-kept-form-options) and swaps in the fresh ones. A name typed into a new record therefore appears in suggestions within about 10 minutes"),
  bullet("CLEARED (4 Dec): every rename or merge on the admin pages (activities, categories, reference lists, items, place points), a Missing-points rename, Find & Replace, and the Undo of any of them call forgetFormUsed(userId): the memory copy and the saved copy go, and the next form works the lists out again (a second or two). A server’s memory copy is used only while its time matches the saved copy’s, so another server’s old copy is not used after a clear (one small read per form). Before 4 Dec only ingredient / alcohol / bowel renames cleared the saved copy, and no rename cleared the memory: a renamed place stayed offered for up to about 10 minutes"),
);
C(h3("15.16.7 Repeats and Coming up across time zones (4 Dec, v4.45)"));
C(
  bullet("A REPEAT LIVES IN ITS OWN ZONE: the rule keeps the IANA zone of the start’s zone row (ruleBody: KST → Asia/Seoul; a row with no IANA name falls back to the device’s zone). Its dates are days in that zone; “the Friday before / the Monday after” looks at that day’s weekday there; each plan gets that zone’s code for its date and time (occurrenceForm, zoneCodeFor). Example, Hyoje’s bill “매월 5일 (주말이면 다음 월요일) 06:00 KST”: Sat 5 Dec 2026 → Mon 7 Dec 06:00 KST (Sun 6 Dec 21:00 GMT); 5 Jan, 5 Feb, 5 Mar 2027 are weekdays and stay"),
  bullet("THE FIRST PLAN (fixed): a plan made to repeat (New form or a plan’s form; also “This and following”) becomes the rule’s first occurrence only when its date is one of the rule’s dates. Otherwise it is removed and the fill makes the first real one (before: the 5 Dec plan was kept and 7 Dec was made too). createRule / splitRule, occurrences(rule, from)[0] === from"),
  bullet("COMING UP (fixed): “today’s plans” = plans whose moment falls on today where the viewer is (time.ts dayHere(point, iana) in home.ts), not on the plan’s own date — 06:00 KST on 5 Dec is in Coming up on 4 Dec in London from 00:00. All-day plans use their own date. (v4.79) Done today, In progress and Ongoing take their day where the viewer is too; Now’s times are the viewer’s clock with the record’s own time and zone beside them when they differ (“9:00 (18:00 KST)”), and every list is ordered by the real moment — the Calendar’s way (Hyoje, 14 Dec)"),
);
C(h3("15.16.8 Tests"));
C(
  bullet("Permanent tests in tests/ run by npm test (node:test through tsx; MONGODB_URI defaults to a dummy, no database used): time and zones, the form, repeats, dates, Time Use, the service worker’s timer, names, the names logic, Insights labels, the Names page and renames (incl. the Hide list), plans and repeats following, the form’s suggestions being cleared (form-suggestions), a repeat’s first plan and a plan’s day where the viewer is — 48 tests (75 with §15.17, 5 Dec). Run before every build. Pages are still checked by rendering in the cloud (Appendix of the handover); nothing is run against the real database by Claude"),
);

C(h2("15.17 Overlaps: interrupt, share or in the background (v4.48)"));
C(p("Built 5 Dec 2026 with Hyoje and tested by him on test.log. Time Use answers two questions. SUM: what did I do, and for how long? Every record counts its whole length (reading on the commute: both whole), so the total can pass 24 hours. SPLIT: where did my hours go? Every minute counts once, so each overlap needs an owner — and that depends on which activity mattered more, which only Hyoje knows: the same pair can go either way on different days. No rule on shape, length or activity names could decide it (an ‘interruptions’ list and a ‘parallel activities’ list were both tried on 5 Dec and dropped: most activities can be either)."));
C(table(["Choice","Meaning","Example (Hyoje, 5 Dec)"],[
  ["Interrupt","The later record matters more: it takes the time; what was running pauses","Reading during the commute; 대변 during 개발"],
  ["Share","Both matter and both were really done: the time is split evenly","개발 with 공부 봐주기; eating while working"],
  ["In the background","It only runs alongside: it takes no time while the other runs","Coffee while watching 윤희’s swim gala"],
],[1800,4000,3560]));
C(h3("15.17.1 Layers"));
C(
  bullet("Two records overlap only if one started while the other was running, so every overlap is decided once, by the record that started later (log.overlap, §5.2)"),
  bullet("Running records form a stack of layers. At each moment only the TOP layer’s records take the time, split evenly among them; lower layers are paused. Interrupt pushes a new layer; share joins the top layer — only the top layer is offered, so a record can’t share with one layer and interrupt another"),
  bullet("A record that ends leaves its layer; a layer left empty goes and the layer below takes the time again"),
  bullet("In the background: in no layer. It takes no time while any layer runs; with none running (it outlasted what it ran behind) it takes the time — before background work (평일 업무 / 휴일 근무), which stays below everything as before (일상 업무). Nothing is asked of a record that starts while only background records run (it starts a new layer)"),
  bullet("Records Time Use leaves out (타인, 기록 / 기념, (기간), Hidden activities, quiet drink rows) and background work are never in a layer and never asked about"),
  bullet("Order: by real start time; at equal times ends before starts; equal starts in the order saved. A layer keeps a record’s whole real span, so a record begun before the period still stands in it"),
  bullet("Not chosen (older records, offline ones): the 29 Nov rule — wholly inside a running record → interrupt, otherwise → share; never background. This gives the 29 Nov results except in chains where a record shares into an interrupting layer (the record below stays paused longer): 0.7 % of minutes over 2,000 crowded generated days"),
);
C(p("Example: 개발 08:00; 아침 준비 08:10 interrupts; 공부 봐주기 08:20 shares → 08:00–08:10 개발; 08:10–08:20 아침 준비; 08:20–08:40 아침 준비 and 공부 봐주기 half each; after 08:40 개발 again."));
C(h3("15.17.2 Asking"));
C(
  bullet("THE FORM (New and Edit; OverlapBlock in the Time section) shows Overlaps whenever the record’s span meets others: (a) its own start — ‘At 08:10 개발 was running: Interrupt it / Share the time / In the background’ (the whole top layer named); (b) each record that started while it ran — ‘대변 started at 08:30 during this: It interrupted / It shared / In the background’, preset to that record’s stored or inferred choice. A lighter button is the suggestion. Recalculated whenever the times change (POST /api/entry/overlaps/check); on Save checked again and, if the questions changed while the form was open, shown first. The form’s own choice is stored as shown; (b) answers are saved onto those records after the save (PUT /api/entry/overlaps); an edit with only (b) changed saves on its own"),
  bullet("The same two questions cover every shape — inside another (a), holding others (b), starting first and ending inside another (b) — and a record entered live or later: no time threshold (a 운동 form open 07:30–07:41 gets only (a))"),
  bullet("ONE-TAP STARTS (Start now, Started / Done as planned) interrupt what runs; the toast says ‘… — interrupting 개발’ with Share instead"),
  bullet("No signal: the form says so and the record is read by the 29 Nov rule until changed"),
);
C(h3("15.17.3 Where it shows"));
C(
  bullet("TODAY: In progress tags paused / shared / background (who in the long-press title); End now’s long press on a paused record offers ‘End when paused (08:10)’ — the start of the record that paused it (Split doesn’t change: paused time is never counted; Sum and the Calendar become true). The form offers the same for a record still going. Worked out by the server (standingOf); offline Today shows its saved copy’s tags"),
  bullet("THE DETAIL PANE’S SPLIT ROW (Time section; Search, Calendar): the record’s Split time against its length (switches on, its whole span), how it met others at its start, and what took time from it while it took the time — ‘1h 20m of 2h · interrupted by 아침 준비 (08:10) · shared by 통화 (09:20)’; ‘0m of 15m · in the background behind 윤희 Swim Gala 참관’; ‘(inferred)’ when not chosen; ‘Not in Time Use’ for a left-out record"),
  bullet("(v4.52, Hyoje 6 Dec: the Split row came ~0.5 s after the rest and pushed the rows below) The pane’s Repeats and Split rows come in ONE answer, GET /api/entry/details?record=<id>[&plan=1] → { rule, split } (ruleOfRecord and splitOf side by side; splitOf reads the record and the settings side by side), and the pane waits for it — up to 0.8 s (DETAILS_WAIT) — before it is drawn, so it appears whole. Answers are kept 20 s per record (src/app/_components/detailsCache.ts), cleared whenever the record form opens (any save may change a Split). No answer within the wait (no signal): the pane opens without the two rows and they fill in if the answer comes."),
  bullet("THE EXPORT: CL / CM (§15.8). THE SCRIPT: npm run overlaps (-- --days 30, -- --activity 개발, -- --from … --to …) lists, per day, each record that started while others ran (choice, what it met) and each whose Split is less than its length, with its id — for reviewing recent days; read-only"),
);
C(h3("15.17.4 Limits and tests"));
C(
  bullet("A stored choice is about the top layer at that moment; if an earlier record is edited so the layers differ, the choice applies to the new layers (every record starting inside an edited span is shown in (b), so it is visible when saving)"),
  bullet("Offline: (b) is not asked and Today’s tags are the saved copy’s; the Save re-check is the form’s, not enforced by the server"),
  bullet("Tests (npm test, 75 with the rest): the layers (interrupt, share, chains, a record begun before the period, background rules 1–3), the stored-over-shape choice, Sum, the form’s questions (a)/(b) for every shape, one-tap default, Today’s standing, the export columns, the pane’s figures and words, the form saving any of the three choices (a 5 Dec bug: Save knew only two). The old vs new comparison was run once in the cloud. Rendered at 344 px: the Overlaps block, Today’s tags and menu, the pane"),
);

C(h2("15.18 Form and Now page improvements (v4.54)"));
C(p("Asked for by Hyoje on 8 Dec from daily use; the form layout was proposed first and approved by him."));
C(h3("15.18.1 The Now page"));
C(bullet("The menu item and page heading Today are renamed Now (Hyoje: Today was confusing beside the Calendar's own Today button). The route stays /entry. The day label 'Today' in rows and the Calendar's Today button are unchanged"));
C(bullet("Stamps, Coming up, In progress and Done show their counts, as Ongoing did: 'DONE (3)'. Stamps, Coming up and Done fold like Ongoing (v4.56 added Stamps and Coming up); open until folded, each list's choice kept on the device (fg-stamps-open, fg-coming-open, fg-done-open). A new stamp unfolds Stamps, so its note box shows. In progress doesn't fold"));
C(bullet("The name Stamp stays (Hyoje, 8 Dec, after Quick note, Scratch, Memo and Mark were weighed): its main use is catching the time with a short note when a full entry isn't possible; a memo or to-do written as a stamp's note is an extra use"));
C(h3("15.18.2 The record form"));
C(bullet("WHOLE MEAL: the tick is saved on the record as food.wholeMeal (two or more foods only). An edit reopens with it on when the record was saved that way and nothing typed would be lost (the same test as the entry app's start); records saved before 8 Dec have no flag and open with it off. A tick-only edit is a change (wholeMealChanged). The saved flag follows the tick on screen; the tick alone is not content, so a new form does not open Food & drink for it (v4.55 — v4.54 opened it). The heading line: Foods (and, with the tick off, the total) on the left; the tick, labelled 'Whole meal', and '+ Add' at the right, always in the same place (v4.55). Ticked, the whole-meal box has three columns: amount, unit and Portions — the foods' shares added up, red unless 100% (v4.55; was a note under the amount). With the tick off, the foods' total shows beside Foods: 'Total 1.5 인분'; mixed units each summed, 'Total 1 인분 + 200 g'; nothing when an amount is missing (mealTotalText, src/lib/records/meal.ts)"));
C(bullet("FOOD & DRINK: Type on the left, its pills as wide as their words (two rows: 아침 점심 저녁 / 음료/간식 음주); on the right Carbs, Fat and Spicy as three short rows with the levels as columns, filling Type's height so the bottoms line up (v4.55) — lower than the old five columns. The level order is the Nutrient level list's (L M H; Hyoje: fine)"));
C(bullet("CLEAR: an × inside Title, Additional info, Place, Detail, Online, Someone else's place, From, To, the cost category and purchase items empties the box (Text clearable). Not in Activity: its box is narrow and the names short"));
C(bullet("NAMES AND INGREDIENTS: the boxes ask the phone's keyboard for Done (enterKeyHint), and a word typed there is added when the box is left — Samsung's keyboard showed Next, which moved on without adding the name. A tap on a suggestion does not leave the box"));
C(bullet("PEOPLE: a group's Remove group is a × at its top right, as the other cards"));
C(bullet("LAYOUT (Hyoje: too many different things on the left edge; boxes taller than the pills): every '+ Add …' (Additional info, Planned end, a group, an item, an exercise; '+ Add' under Foods, Drinks and Alcohol) is a small grey link at the right end of its heading line, not a dashed box on the left; an empty list shows only its heading line. Repeat and the Google Calendar tick share a row. The Time section's help line sits behind a '?' beside TIME. Inputs and read-only boxes are about 30 px tall (were 34; inputCls py-1, shownCls); the ingredient and name box is as tall as the chips beside it. On the Fold's outer screen (344 px) the sample breakfast form went from 2,428 to 2,159 px"));
C(h3("15.18.3 Other"));
C(bullet("Admin: the Activities and Cost lists keep a category on one line (column noWrap)"));
C(bullet("HOW OFTEN AND SINCE THEN CARDS FOLLOW (v4.57, 9 Dec; a bug: a card is saved with its category and activity, and a move left it looking under the old category, so it showed –). On /admin/activity: a category rename or merge moves every card under it; an activity rename or move gives its cards the new name and category; an activity merge sends them to the activity merged into (its records are there now); a card that becomes a copy of another is kept once; a title card saved before 28 Nov with no category follows by name. The preview adds 'How Often and Since Then cards follow.'; the cards change in the same transaction as the records and the Calendar settings (the change keeps extra.insightCards {before, after}); Undo puts a widget's cards back only if they are still as the change left them. Code: src/lib/admin/cardFollow.ts (cardsAfter, pure), rename.ts cardsChange / cardsUndo; tests/card-follow.test.ts. Cards already broken by a move made before 9 Dec are re-added by hand (Hyoje: cards are meant to be a bit temporary)"));
C(bullet("Insights: the subtitle 'Data-driven life analytics' removed"));
C(bullet("BASE CURRENCY (v4.62, 10 Dec; Hyoje agreed, before the demo site): a name setting baseCurrency (Fixed values, default KRW, source currency; the settings page also offers the base itself, since the Exchange rates list holds only the others). Costs are stored and added up in it — cost.amountKRW keeps its old name, as code names do after a rename — and the Exchange rates are base currency per unit. Changing it converts nothing (for a new user or the demo, set once). Shown from it, not written in: the form ('— (GBP)', 'Amount (GBP)', 'Rate (£ per 1 EUR)', income boxes' symbol), the detail pane ('Amount (GBP)'), Spending (single amounts in full; the table in thousands for a currency without decimals — ₩1,000, ¥1,000 — else in ones, 'Unit: £1'), Search's totals. A foreign cost's base amount is rounded to the base currency's own decimals (whole won, pence). The change list writes the base amount without a code ('85,000', '20 GBP (36,400)'); the Exchange rates column is 'Base currency per unit'. Code: src/lib/format/money.ts (currencySymbol, currencyDecimals via Intl, formatMoney, tableUnit, formatInUnit, unitNote); src/app/_components/useBaseCurrency.ts (pages outside Insights: one /api/names fetch per page load, the last answer kept on the device, KRW until known); tests/money.test.ts"));
C(bullet("NEW ROWS ON TOP (v4.62, Hyoje 10 Dec: the '+ Add' links sit in the heading, so the new block belongs at the top): a new food, drink, alcohol, purchase item, exercise and people group goes in first, pushing the others down. ItemList gives rows stable keys (alignKeys: a row is the same row while it is the same object; an edit keeps its place's key), so an open note box or a word being typed stays with its own row. With Whole meal ticked, a new food's share is taken from the others (v4.63, next bullet)"));
C(bullet("WHOLE MEAL PORTIONS WITH PINS (v4.63, 11 Dec; Hyoje: 'sometimes I need to anchor one item's portion, and sometimes I need to evenly reduce the portions of existing items'). (1) Typing a % pins that food: a small pin at the top-left of its % box, filled when pinned; tap it to release (the portion stays). (2) After a change the UNPINNED foods share 100% minus the pinned (and the one just typed), keeping their ratios to each other; all zero → equal. (3) A new food joins the unpinned ones and they share what the pinned leave, the new one an equal part (v4.64, Hyoje 11 Dec): no pins → 100 ÷ foods (57 / 43 + new → 33 / 38 / 29); A pinned 50% + B, add C → B 25%, C 25%; A pinned 70% → 15 / 15; pinned at 100% → the new food 0. (4) Even, under Portions: the unpinned get equal shares of what the pinned leave. (5) A removed food: the unpinned fill the gap. (6) Pinned (with the typed one) over 100% → nothing moves; Portions shows red. A pinned box shows what was typed (33.5), an unpinned one rounded. Pins, like portions, are page-only (formJson leaves both out): on reopening, portions come from the saved amounts and nothing is pinned. Code: src/lib/records/portions.ts (rebalance, typed, added, removed, even, togglePin; pure); tests/portions.test.ts"));
C(bullet("NOW PAGE SPEED (v4.60, 9 Dec; Hyoje: 0.5–3 s to load). overlaps.ts around() — used by the Now page's paused / shared / background tags (standingOf) on every load and by the form's overlap check — asked for records with start before T AND (end after F OR no end). The only index on start was { userId, start.datetime }, so 'start before T' matched every record ever and each one's end was checked. Now a top-level $or of two parts — { end after F, start before T } and { no end, start before T } — each served by a new index Log { userId, end.datetime } (built by Mongoose on the app's next start; log_plan gets it too as the clone of the schema). The same records as before. home.ts's '[timing] home … ms' line now has laps for repeats, reads, planned ends and overlaps, to see where the rest of the time goes (Vercel → Logs). Not measured against the real database before delivery. The page itself waits for the server's answer up to DATA_WAIT 3.5 s before the saved copy (sw.js, by design since 25 Nov–3 Dec), so a slow answer is a slow page"));
C(bullet("Debug routes (before the demo site): /api/test-sheets removed (it read the sheet; unused); /api/data-check reads the signed-in user (was 'hyoje'); /api/db-stats counts and samples the signed-in user's records only"));

C(h2("15.19 How Long (new widget, v4.58)"));
C(p("Hyoje, 9 Dec: the average duration of things he does regularly — 정원 물주기, 손톱 깎기, 목욕, 부모님 영상 통화. How Often's sister widget; a separate widget (Hyoje), not a line on How Often's cards."));
C(h3("15.19.1 Decisions (Hyoje, 9 Dec)"));
C(bullet("Name How Long; in Time & Habits after How Often (order: Time Use, How Often, How Long, Since Then)"));
C(bullet("Items as How Often (§15.13.1): an activity, a title, or Contains; the one shared Add pop-up (its search and options are How Often's route); kept in insight_settings.howLong until ×; they follow activity renames, moves and merges (§15.18.3). Today-based; the global filters are not used; records whose Relationship is 타인 count"));
C(bullet("Counted PER RECORD: a 1-hour and a 2-hour 목욕 on one day average 1.5 hours, not 3"));
C(bullet("Only records with a start time and an end time that ends after it starts: all-day records and records still going are left out. Each record counts its WHOLE real length (each point's own offset: a flight 10:00 BST → 13:00 KST next day = 19 h); Time Use's split of overlaps does not apply — (v4.94) that is the Sum view; Split applies it (§15.30)"));
C(bullet("A record falls in a window by its END day. Windows as How Often: 5y · 3y · 1y · 6m · 3m · 1m, each = the days after 'today N months back' up to today, with How Often's cut (v4.59): windows reaching back before the item's first record are n/a except the shortest, which is cut there (*). Records ending after today are left out"));
C(bullet("Per window: the AVERAGE (the bar's height and its number) and the number of records (small, under it; '1.2k' from 1,000). A median was shown on 9 Dec and taken away the same day (Hyoje)"));
C(h3("15.19.2 The card"));
C(bullet("Name, path (category, or category › activity for a title / Contains), ×; 'last 25 Nov 2026 · 18m' (the latest record by its real end: its end day and its length, formatDuration)"));
C(bullet("Bars as How Often's (§15.13): six pale window bars, then LAST — the latest record's own length — solid, set apart by a thin rule; each window bar's dashed line runs across to the right edge, so Last can be read against it. Numbers on a card-coloured chip in a short form, in tight tabular type: minutes under 100 ('22m'), then hours ('1.7h', '12h'), then days ('2.1d'); the count under it. A hover / tap gives the full lengths. A window with no records shows '–'"));
C(bullet("Two cards per row, as How Often and Since Then (v4.59; the first build had one per row below 34rem). The footnote explains the bars, *, n/a and the small number"));
C(h3("15.19.3 Code"));
C(bullet("src/lib/insights/how-long.ts (pure): LengthRow, LengthWindow, HowLongCard, computeHowLong(item, rows, today), rowOf(doc) (real length from datetime − offset; null when none), shortLength, countText; windows from how-often.ts windowPlan"));
C(bullet("src/lib/insights/how-long-db.ts: loadHowLong(userId, items, today) — Log.find with How Often's matchOf + start.hour and end.hour set + end.year > 0, fetching only start / end; lengths worked out in rowOf"));
C(bullet("Route GET / PUT /api/insights/how-long (?today=; { items }); widget src/app/insights/_widgets/HowLongWidget.tsx, registered in insights/page.tsx (id how-long). insight_settings.howLong added to the model; rename.ts cardsChange / cardsUndo carry it. tests/how-long.test.ts"));

C(h2("15.20 Editing what Now shows with no signal (v4.65)"));
C(p("Asked by Hyoje on 11 Dec 2026 after a golf round: a copied 라운드 was started with Start now at the club house; with a weak signal a tap on its title did nothing, End now worked (the outbox), and an edit made on the record's page was lost. Approved design: everything Now shows — In progress, Done today, Ongoing, Coming up — can be opened and edited offline, whether the phone knows it is offline or the signal is only weak, without slowing Now."));
C(h3("15.20.1 Decisions (Hyoje, 11 Dec)"));
C(bullet("Saved on the phone as soon as it appears on Now: an item new to Now or changed since (its updatedAt) is fetched once, in the background, after the page is drawn (requestIdleCallback); unchanged items are not fetched again. Records: their form and their pane (?view=1); plans: their form."));
C(bullet("A weak signal is treated like none: Save waits about 5 s (the overlap check before it also 5 s), then the edit goes into the outbox. With no signal known (offline, or a request failed in the last minute) it goes there at once."));
C(bullet("Back on Now the row shows the change with On phone (a typed end moves a running record to Done); the form's check line says 'No signal · saves on the phone, checked when sent'; a refusal shows in Waiting to send (Edit · …) with its reason, and Open reopens the edit."));
C(bullet("A late edit is merged field by field: only what was changed on the phone is applied to the record as it is then (an End now sent first stays); the same field changed elsewhere meanwhile → the phone wins. It is an ordinary edit in Record changes, so it can be undone there."));
C(bullet("Still need a signal: repeats (a repeating plan, or a repeat being added) and the overlap answers for other records. A record started on the phone and not yet sent can't be opened until it is (no copy exists)."));
C(h3("15.20.2 How it works"));
C(bullet("Route /entry/edit?id=<record> · ?plan=<plan>: the same RecordEditor as /records/<id> and /entry/plan/<id>, under /entry so the service worker keeps it (entry pages are keyed by path: one copy for every ID). Now's titles, Fill in, and the pane's Edit button open it. sw.js: '/entry/edit' in WARM_PAGES; a warmed page also saves the /_next/static files its HTML names (keepStatics), so it opens offline before its first visit; a warm message's fresh list is fetched whatever the copy's age."));
C(bullet("Outbox kind 'edit', ID edit:<id> (one per record or plan: a second edit replaces it, keeping the first base), PUT with body { form, base } — base is the form as opened. Reopening an item with a waiting edit shows mergeEdit(the record as the phone has it, base, edit), so saving again never undoes a change made since."));
C(bullet("Server: PUT /api/records/<id> with { form, base } → saveQueuedEdit (src/lib/records/edit.ts): mergeEdit onto the record as it is now, then saveEdit with its current updatedAt (once more on a 409). PUT /api/entry/plans/<id> with { form, base } → adjustQueuedPlan (src/lib/entry/save.ts); a plan that became a record meanwhile (Start now sent first) → the edit goes to that record. Nothing changed → nothing saved."));
C(bullet("mergeEdit (src/lib/records/mergeEdit.ts, pure; tests/merge-edit.test.ts): per top-level part; a part that is an object on all three sides is merged one level down (start.hour without start.date); lists and values are taken whole."));
C(h3("15.20.3 First field test (11 Dec) and fixes (v4.66)"));
C(bullet("Seen: Coming up items opened with a weak signal, the In progress round didn't; some Done items showed their pane, others said 'No signal: the record opens once there is one'."));
C(bullet("Cause 1 (In progress, from the code): the edit form of a record also reads its repeat (/api/entry/repeats?record=…), which nothing saved. With a weak signal and no saved copy the service worker waits for the network for good (networkFirst: 'nothing saved → wait for the network'), so the form never opened. Plans don't read a repeat, which is why Coming up worked."));
C(bullet("Cause 2 (Done panes): Now marked an item as saved when it asked the worker, not when the worker had saved it. The first Now after the update ran on the old worker, which ignores the new list, and any Now with a weak signal failed the fetches, yet both marked the items as saved, so they were never tried again until they changed. Panes opened once with a signal were saved anyway, hence some yes, some no."));
C(bullet("Fixes: Now also saves each record's repeat; the worker replies 'warmed' with what it really saved and only those are marked (per URL), so failures are tried again on the next Now with a signal; reads that may have no copy give up (readWithin in outbox.ts, never shortened below 4 s so the worker's 3.5 s copy still wins): the repeat after 4.5 s (the form opens without it), the record or plan and the Done pane after 8 s ('No signal, and this one isn't saved on the phone yet. Open Now once with a signal first.')."));
C(bullet("Tested here (11 Dec) with the real service worker and mocked server: a first Now saved all 17 URLs and the second fetched none; with the item fetches failing nothing was marked, and the next Now saved all 17; a repeat that never answers → the form opens; a record that never answers either → the message above. On the phone: open Now once with a signal after the update so the new worker saves everything."));
C(bullet("Testing here (11 Dec): click-through at 344 px with a hung PUT (queued after 5.1 s), no signal (0.1 s), reopening a waiting edit, and Now with a waiting and a refused edit. A real weak signal can only be simulated here: test on fargaze-log-test with the phone."));

C(h2("15.21 The 11 Dec connection incident and how the app sends requests (v4.70; built v4.71)"));
C(p("Status: proposed in v4.70 and approved by Hyoje on 11 Dec 2026; built the same day (v4.71, see 15.21.7), except item 7 (the second cluster), which is Hyoje’s step in Atlas. The demo waits until this is deployed and checked. Below, PROVEN means seen in the Atlas chart, the Vercel logs, the code or the vendor’s documentation; REASONED means a conclusion from those, not checked."));
C(h3("15.21.1 What happened"));
C(bullet("PROVEN (Atlas alerts and chart; the chart shows Korean time, UK = KST − 9 h): alerts at 14:36, 14:45 and 15:30 UK. 14:35–14:45: primary ~400 connections. 15:30–15:35: ~520 (over the 500 limit); 15:35–15:40: ~250; 15:40–15:48: ~70; then ~30 (the normal level, seen at 15:53). Before: ~10–60."));
C(bullet("PROVEN (Vercel logs, errors and [timing] lines only): 15:29:29–33 four /api/entry/home took 18–21 s, almost all in the repeats lap; 15:29:51.95 and 15:29:54.42 two waves, 82 requests in all, each wave starting within ~11 ms: /api/records/<id>, /api/entry/repeats?record=…, /api/entry/plans/<id> (the warm-up URLs). All failed: MongoNetworkError … SSL alert number 80 / MongooseServerSelectionError. [gcal] sync failed from home and /api/calendar; the Calendar page’s routes failed too. Successful requests print nothing, so the warm-ups that worked are invisible."));
C(bullet("PROVEN (Hyoje): he opened the app on the PC around 15:29. Devices: the phone and the PC, each with log AND test.log installed as Chrome apps (four service workers); test.log not used for a long time, not on 11 Dec. Fluid compute is ON for both Vercel projects."));
C(bullet("PROVEN (code history of public/sw.js): up to 85652a2 (15:00) the worker fetched a warm-up message’s URLs all at once (Promise.all); 0958c6a (15:10) one at a time within a message; 0cae956 (15:27) one queue for all messages, keys already queued skipped. The 7ddf3b8 worker (before 11 Dec) ignores the fresh list, so the 15:29 waves came from a worker installed between 12:34 and 15:10."));
C(bullet("PROVEN (MongoDB docs): a free cluster allows 500 connections, counted per node, and 100 read and write operations a second; above that Atlas slows the network, adds a one-second cooldown on the connection, and queues operations (they may wait more than a second). PROVEN (Vercel docs): with Fluid compute an instance keeps its database pool between requests; Vercel’s helper attachDatabasePool (@vercel/functions, MongoDB supported) keeps the instance alive just long enough to close idle connections; without it they stay open while the instance is suspended."));
C(h3("15.21.2 Why (reasoned, not proven)"));
C(bullet("The first page load after an update is controlled by the OLD worker. Now sends it two messages per load: warmItems (at once, every 2 h: ingredients, plans, stamps, in progress, 8 recent, plus 3 pages and 3 data URLs) and warmChanged (when the browser is idle, ≤ 3 s later: 3 URLs per new or changed record, 1 per plan; on a device with nothing saved, everything). An old worker ran each message all at once: two waves ~2.5 s apart, as seen."));
C(bullet("Vercel answered the bursts with many instances; each opens its own pool (maxPoolSize 5, on the primary) plus the driver’s monitoring connections to the three nodes. The bursts also went far over 100 operations a second, so Atlas queued them: the best explanation for the 18–21 s homes (the repeats lap runs many small queries one after another; ~1 s each in the queue gives ~20 s). Slow answers keep connections busy longer, so Vercel starts still more instances."));
C(bullet("After the burst, the connections stayed open 5–20 min (the stepped fall on the chart): they belonged to idle instances, not to requests. This is the problem attachDatabasePool exists for."));
C(bullet("Not explained: ~400–520 on the primary needs more connections per instance than 5 pool + monitoring if ~48 instances served the waves (the request-ID prefixes; that a prefix is one instance is itself a guess). Measure (15.21.6) rather than guess."));
C(bullet("Corrections to earlier reasoning: v4.68 and §15.20.3 named only the connection limit and treated one-at-a-time warm-ups as the fix. The fault is the per-item fan-out (N items → 2–3N function calls) together with no plan for the old-worker moment; spacing the calls out only made it slower."));
C(h3("15.21.3 Requests per action today (from the code, 0cae956)"));
C(table(["Action","Requests"],[
  ["Now load","home (1); rules (first time on the page); a second home with X-FG-Fresh when a saved copy was shown first"],
  ["warmChanged (every Now)","3 per new or changed record + 1 per plan; first visit on a device: every item (e.g. 30 records + 8 plans = 98)"],
  ["warmItems (every 2 h)","ingredients + each plan + each stamp + in progress + 8 recent, plus 3 pages and 3 data URLs; copies under 6 h (items, pages) / 30 min (data) skipped"],
  ["OfflineSupport (page change, ≤ every 30 min)","the same 3 pages and 3 data URLs (it sends no only flag), plus static files (no function)"],
  ["Outbox flush (every 30 s while visible)","only when something waits: 1 per waiting item"],
  ["Copy recent (typing)","1 search per pause + up to 6 forms warmed"],
  ["Opening the edit form","5–6: record or plan, repeat, options, rules, check / preview"],
  ["Calendar page","3: options, settings, calendar (+ search)"],
], [3200, 6160]));
C(h3("15.21.4 Design"));
C(bullet("1. ONE OFFLINE PACK. Route POST /api/entry/offline { records, plans, stamps } → { ok, copies }: every saved copy Now’s items need offline, keyed by the URL the worker already serves offline: /api/records/<id> (the form), /api/records/<id>?view=1 (the pane), /api/entry/repeats?record=<id>, /api/entry/plans/<id>, /api/entry/stamps/<id>. POST, so no worker caches or replays it. Items: Now’s In progress, Ongoing, Done and Coming up, the stamps, and the 8 latest records of Copy recent (as before; at most 150 of each). Built with the same functions as the single routes (editView, planView, ruleView, stampItem), read in batches: 6 database calls whatever the number of items. An item that no longer exists gets no copy."));
C(bullet("2. THE PAGE SAVES IT (src/lib/offline/save-pack.ts). After a Now load answered by the network, the page works out a stamp from what home returned (item IDs + updatedAt, packStamp); if it differs from the stamp of the pack saved on this device (localStorage fg-pack), or the pack is over 2 h old, it fetches the pack once the page is drawn (one request, 20 s limit, never two at once) and writes each copy into the worker’s data cache itself (fg-data-v2; a test checks it matches sw.js), marked x-offline-saved. Offline the worker serves these copies exactly as before. A failed fetch keeps the old copies and is tried on the next Now. Copy recent’s search results: a small pack of up to 6 items (one request), the stamp left alone."));
C(bullet("3. THE WORKER DOES NO DATA WARM-UPS. warmChanged, warmItems and warmFound are removed. The worker’s warm message (sent by OfflineSupport at most every 30 min) fetches only the 3 pages (with their static files) and 4 data lists: rules, options, recent (each kept 30 min) and the ingredient fill /api/entry/ingredients?all=1 (kept 2 h; moved here from Now’s 2-hourly warm-up), one at a time, each skipped while its copy is young. A message’s data or fresh list is ignored."));
C(bullet("4. attachDatabasePool (@vercel/functions 4.0.0) in src/lib/mongodb.ts, on the client Mongoose uses (mongoose.connection.getClient()), with maxIdleTimeMS 5000: an idle pool connection closes after 5 s and the helper keeps the instance awake that long after its last request so it really closes. The helper needs mongodb 6.18 or later (we have 7.2), maxIdleTimeMS > 0 and minPoolSize 0 (the default). Not affected: the driver’s monitoring connections (not in the pool). Cost: each instance stays awake ~5 s after its last request; a request after 5 s idle opens a new connection."));
C(bullet("5. LOG LINES: [db] connect <instance> <ms> when an instance connects; [db] +conn <instance> made N closed M and [db] -conn … (reason) for every pool connection opened and closed after that. Vercel → Logs, search [db]. The pool stays at 5 until these numbers exist (Hyoje asked about 5 → 2: with Fluid one instance serves several requests at once, so a smaller pool can make them queue). To be removed or quietened once the numbers are known."));
C(bullet("6. syncSoon ONCE PER USER: gcal_state.soonAt, claimed with one conditional findOneAndUpdate (upsert; a duplicate key = taken): only the instance that moves it runs the catch-up, at most every 2 min per user. The per-instance map stays in front of it, so an instance that asked recently doesn’t even try the claim. claimSoon in src/lib/gcal/sync.ts; tests/gcal-soon.test.ts."));
C(bullet("7. A SECOND FREE CLUSTER for test.log and, later, the demo (Atlas allows one free cluster per project, so a second Atlas project; no cost): test and demo traffic can no longer use up production’s 500 connections or 100 operations a second. Changes: MONGODB_URI of the test project and .env.development.local; the script that copies production into the test database reads one cluster and writes the other. Before the demo is built."));
C(h3("15.21.5 The questions the design must answer"));
C(bullet("Requests per action: a Now load = home (+ rules the first time on the page) + at most one pack, only when something changed or the pack is over 2 h old. A device with nothing saved: home, rules, one pack, and once the worker’s 7 (3 pages + 4 lists), not ~100. Everything else as in 15.21.3, minus the per-item warm-ups."));
C(bullet("Connections: one pack = one request on one instance, 6 database calls. A burst can no longer come from Now; if one comes from elsewhere, attachDatabasePool closes the pool connections when the instances go idle."));
C(bullet("The old-worker → new-code moment: new pages send the worker no data jobs, so an old worker (any version) receives only OfflineSupport’s message: at most 3 pages + 3 data URLs (its own lists), at most once per 30 min. Checked by running the old workers’ code with that message: 7ddf3b8 5 at once, 85652a2 6 at once, 0cae956 6 one at a time. An old page left open (old code) talking to the new worker: its item lists are ignored, 0 item requests."));
C(bullet("Two devices (and two sites each): each Now load sends at most one pack per device per site. test.log: its workers are old (not opened for weeks); once the new code is deployed there, opening it is as safe as log. Until then, don’t open test.log."));
C(h3("15.21.6 Checks before and after"));
C(bullet("Tests (no database here): the pack’s item list and stamp from a home answer (pure); the pack builder with fake models, asserting the number of database calls stays fixed as items grow; a run of the real worker (Playwright, mocked server) showing a Now with 30 items sends 3 requests in all, and an old-worker message with data lists sends none."));
C(bullet("After deploy (Hyoje): open Now on the PC and the phone; Atlas primary should rise by no more than ~15 and fall back within a minute or two; Vercel logs: [db] connect lines per instance; offline: opening Now’s items with no signal works as in §15.20."));
C(bullet("Until this is deployed: don’t open test.log (its workers are weeks old); once the new code is deployed there, it is as safe as log."));

C(h3("15.21.7 Built (v4.71, 11 Dec) and checked"));
C(bullet("Files: src/app/api/entry/offline/route.ts, src/lib/entry/offline-pack.ts, src/lib/offline/pack.ts (pure: packIds, packStamp, cleanIds, the URL keys), src/lib/offline/save-pack.ts (savePack, packAfterNow, packFound), public/sw.js (warm message), src/app/entry/page.tsx (warm-ups removed; pack after Now), src/lib/mongodb.ts, src/lib/gcal/sync.ts + models/GcalState.ts (soonAt), small exports in records/edit.ts (editView), entry/save.ts (planView), entry/repeats.ts (ruleView); package @vercel/functions."));
C(bullet("Found while counting: every Now load sent home TWICE. The page’s load depended on the zones list; the first answer set it, which made a new load and ran it again. Now the zones are read through a ref: one home per load. This halves the database work of the most common request (it may also explain part of the four 18–21 s homes at 15:29)."));
C(bullet("Tests (npm test, 130): the pack makes 6 database calls for 3 records and for 120; each copy deep-equals its own route’s answer (form, plan, stamp, repeat; pane without userId / __v / sync.eventId); packIds / packStamp; the real sw.js given a 40-item old-style message fetches only its 7 lists, then nothing while they are young, and nothing at all with only: true; the page’s cache name matches the worker’s; claimSoon gives one slot per user per 2 min."));
C(bullet("Run with the production build, the real service worker and a mock server (30 Done, 3 In progress, 5 Coming up, 1 stamp, 20 recent): first visit: home ×1, rules, one pack, the worker’s 4 lists; reload with nothing changed: home ×1 and rules, no pack; one item changed: one pack; 134 copies saved (41 forms, 41 panes, 41 repeats, 5 plans, 1 stamp); offline, a Done item’s pane came from the saved copy. (Page warm-ups and link prefetches were redirected to sign-in, because the mock had no session: not counted.)"));
C(bullet("Not tested here (needs the real site): attachDatabasePool on Vercel and its effect on the Atlas count; the [db] lines; the claim against the real unique index. After deploy: open Now on the PC and the phone; the Atlas primary should rise only a little and fall back within a minute or two; Vercel → Logs → [db]."));

C(h2("15.22 The demo site and its data (v4.72; approved 13 Dec)"));
C(p("Status: proposed on 11 Dec 2026; approved by Hyoje on 13 Dec with one change — the data starts 5 years back and is never dropped (below) — and Google Calendar as a later step (15.22.5). WBS 84. Builds on what was agreed 2–10 Dec (own site and database, user demo, visitors may change anything, reset every night, GBP, English names, Vercel Cron not GitHub) and on the living doc ‘FarGaze — Concept, Values and Demo Scenario’ (the person, places and stories). The sign-in flow is left for later (Hyoje). New since 11 Dec: the demo’s database sits on the same free cluster as production (Hyoje: no second cluster for now), so every step below is sized against production’s limits (§15.21)."));
C(h3("15.22.1 Decisions to approve"));
C(bullet("1. GENERATED THROUGH THE APP’S OWN RULES. The generator writes each record as a form and passes it through buildRecord (the same check the form and the edit page use), with the demo’s own master lists. Any record it can’t pass is a bug in the generator and fails the tests. So the demo can never show data the real app would refuse."));
C(bullet("2a. FIVE YEARS, NEVER DROPPED (Hyoje, 13 Dec). The data starts on a fixed date, 1 Jan 2022 (5 years before the demo opens), and grows forward a day at a time; old days are kept. Why 5: the app’s longest windows are 5 years (How Often, How Long, Time Use), so every window is full. Growth ~7,000 records a year."));
C(bullet("2. EACH DAY FROM ITS OWN SEED. A day’s records come from a random number generator seeded by its date (and a generator version). The same date always gives the same records, with the same IDs (made from the date and a counter), so a day can be rewritten at any time and comes out identical. Weekday routines follow real weekdays and UK school holidays."));
C(bullet("3. BUILT ONCE, THEN KEPT, NOT REBUILT EVERY NIGHT. Rewriting the whole demo every night would put tens of thousands of writes on the shared cluster each night (whether Atlas counts a 1,000-record insert as one operation or 1,000 is not verified, so assume 1,000). Instead: the history is written once, slowly (§15.22.3); each night the job rewrites only (a) the days visitors changed and (b) yesterday, finished — usually 2–5 days, ~100 writes. A new generator version is the only full rebuild, run the same slow way."));
C(bullet("4. VISITOR CHANGES UNDONE BY DATE. The nightly job finds what visitors touched: records and plans with updatedAt after the last build, the trash (deleted records come back), and stamps, presets and repeat rules made by visitors. Their days are rewritten from the seed. Master lists and settings (activities, places, people, foods, names, insight cards, calendar settings) are small (a few hundred documents): replaced whole every night, so a visitor’s rename or merge is undone too. A rename moves many records; their days are rewritten (if that is ever over ~60 days, the job spreads it over the next nights and says so in its log)."));
C(bullet("5. TODAY FILLED WHEN THE DEMO IS OPENED. The Now page’s home call on the demo site adds today’s records up to the current time (and the open one, In progress), at most every 10 minutes per site, claimed like syncSoon (one conditional update; §15.21): ~5–15 writes. Coming up comes from the demo’s repeat rules and a few one-off plans, through the app’s own repeat fill."));
C(bullet("6. HARD SAFETY CHECKS. The generator and the nightly job run only when the site says it is the demo (DEMO_SITE=1), the database name ends in -demo, and the user is demo; anything else stops before the first write. The real site’s code path never calls them. Google Calendar is off (no calendar ID on that project)."));
C(h3("15.22.2 What gets made"));
C(table(["Part","Contents","Size (estimate)"],[
  ["Records (log)","~15–20 a day from 1 Jan 2022 to today: sleep, meals with foods and drinks, commute and journeys, work (office Tue–Thu, home Mon/Fri), family, chores, exercise with items, calls, leisure, costs; overlaps (work in the background, a call interrupting, cooking with a podcast)","~30,000–37,000 at the start, +~7,000 a year"],
  ["Plans and repeats","Bins (weekly), swimming lessons (weekly, term time), rent (monthly), birthdays (yearly), boiler service (yearly); a few one-off plans, some overdue","~10 rules, ~60 open plans"],
  ["Stamps and presets","2–3 stamps waiting to be filled in; a handful of presets","< 10"],
  ["Master lists","Activities and categories, places (public places in Reading, Lisbon, New York with points; home, office and school as made-up points), people, foods and ingredients, alcohol conversions, cost categories, bowel scores, time zones (GMT/BST, WET/WEST, EST/EDT), exchange rates (EUR, USD → GBP)","a few hundred"],
  ["Settings","Name settings in English (sleep, meals, the names the code looks for), base currency GBP, insight cards (How Often: haircut, nail trim, car wash, boiler; Since Then: first run; How Long: runs, calls to parents), calendar settings","one each"],
], [1800, 5560, 2000]));
C(p("The stories in the living doc are rules on top of the routines, by date: the 2 pm coffee rule from year 2 (earlier bedtime, better sleep quality), nights out (later, shorter, worse sleep that night), 5 km to a half marathon with an injury gap, the gym phase and Christmas weight, school holidays and the Lisbon week, a New York work trip across time zones, monthly money with Christmas and holiday peaks. Each story gets a test that checks the widget shows it (e.g. average bedtime before vs after the coffee rule)."));
C(h3("15.22.3 Load on the shared cluster (the §15.21 questions)"));
C(table(["Action","Requests","Database work","When"],[
  ["First build (once; again only for a new generator version)","none from browsers","~30,000–37,000 record writes + a few hundred others, in batches of 200 with a pause, capped at ~50 writes a second → ~10–12 min","run by Hyoje, a quiet hour"],
  ["Nightly job (Vercel Cron, demo project only)","1 cron call","finds touched days (~5 reads), rewrites 2–5 days (~100 writes), replaces the master lists and settings (~300 writes, batched)","night, not at 02:23 / 02:53 / 03:17 UTC (backup, export, Google Calendar)"],
  ["Today’s top-up","inside the demo’s home call","1 claim + ~5–15 writes","at most every 10 min per site"],
  ["A visitor using the demo","the same as the real app (§15.21.3)","the same as the real app","—"],
], [2400, 1800, 3360, 1800]));
C(bullet("Connections: the demo is a third Vercel project with the same mongodb.ts (pool 5, idle connections closed after 5 s, attachDatabasePool). One visitor adds about what Hyoje’s own phone adds. Many visitors at once could add connections to the shared cluster: until the sign-in list exists the demo is not public, and before it is opened to visitors the second cluster comes back as a question (Hyoje, 11 Dec)."));
C(bullet("The old-worker → new-code moment: the demo runs the same code as log, with its own service worker per device; nothing new."));
C(bullet("Two visitors at once share the user demo: they see each other’s changes until the night; a clash on the same record gets the normal 409 (‘changed since you opened it’). Acceptable for a demo."));
C(bullet("Storage: the free cluster holds 512 MB; 155 MB used on 13 Dec (Hyoje). The demo’s 5 years are estimated at 50–85 MB, then ~10–17 MB a year (not measured): the generated documents’ real size is measured before the first build."));
C(h3("15.22.4 How it is built (code)"));
C(bullet("src/lib/demo/ (pure, no database): seed.ts (the date-seeded random numbers and IDs), cast.ts (Alex, Sam, Lily, Ben, friends, colleagues, places, foods), routines.ts (a day’s plan from the weekday, holidays and stories), day.ts (a date → its forms), masters.ts (the master lists and settings), stories.ts (the rules by date)."));
C(bullet("src/lib/demo/write.ts (server): buildRecord on each form, then replace-by-ID writes in batches with the rate cap; the safety checks of 15.22.1 (6) first."));
C(bullet("Routes on the demo project only: /api/cron/demo (nightly, Vercel Cron in the demo project’s vercel.json — the same file serves all projects, so the route itself returns at once unless DEMO_SITE=1), the top-up inside /api/entry/home when DEMO_SITE=1. Script npm run demo:build (first build, from Hyoje’s machine with the demo’s connection string)."));
C(bullet("Tests (no database): a year of days passes buildRecord with no problems; the same date gives the same records and IDs; weekday and holiday routines; each story is visible in its widget’s own calculation (Sleep, Drinking, Exercise, Weight, Time Use, How Often); the safety checks refuse a non-demo database name or user."));
C(bullet("Order: 1) the pure generator and its tests, with a sample of days to look at; 2) Hyoje reviews a sample of generated days (a readable list, sent before anything is written to a database); 3) write.ts, the script, the first build; 4) the nightly job and the top-up; 5) the Vercel project and the domain (Hyoje); 6) the sign-in flow (to be discussed)."));
C(h3("15.22.5 Open"));
C(bullet("The sign-in flow (Hyoje to think it through; after the mock data)."));
C(bullet("Google Calendar (Hyoje, 13 Dec: good to have): visitors can’t connect their own calendars (one service account and one calendar ID per site, GCAL_FAMILY_ID). A later step: a calendar of the demo’s own on the demo project, shown to visitors as a view-only embed; visitors’ ticks would appear there until the night’s reset."));
C(bullet("A second cluster before the demo is opened to visitors (Hyoje, 11 Dec: not now)."));

C(h3("15.22.6 Step 1 built (v4.73, 13 Dec)"));
C(bullet("src/lib/demo/: seed.ts (date-seeded random numbers, fixed IDs, zone offsets through Intl), cast.ts (people, places with points, activities, reference lists, costs, foods and ingredients, alcohol, bowel scores, time zones, exchange rates, the English name settings), stories.ts (the stories as rules by date; UK school holidays; the trips), day.ts (a date → its records as forms), masters.ts (the master lists as documents)."));
C(bullet("Measured, 1 Jan 2022 – 12 Dec 2026: 25,927 records (14.3 a day), 29.6 MB of documents (indexes not counted; the estimate was 50–85 MB), 206 master rows. Busiest: meals, sleep, bowel, shower, cooking, journeys."));
C(bullet("A day: wake (weekday ~6:45, weekend ~7:50; ~55 min earlier on a weekday run), a run first thing, bowel, shower, breakfast with the family; office Tue–Thu (walk or cycle; the first Wednesday by train to London) or home Mon/Fri with the school run; lunch (bought 40% of office days), afternoon coffee or tea, snacks; cooking (often with a podcast), dinner, homework, bedtime, washing up, bins on Tuesdays, TV or reading; Friday pub nights; Saturday swimming lessons, groceries, outings; Sunday video calls to the parents; haircut ~6 weeks, nail trim ~12 days, car wash ~5 weeks, boiler each September, rent and bills, birthdays."));
C(bullet("Overlaps are deliberate: a phone call, the lunchtime gym, lunch and coffee interrupt work; a podcast shares cooking; nail trim and laundry share the evening. A scan for unmarked overlaps (someone in two places at once) finds 1 in 25,927."));
C(bullet("Tests (tests/demo.test.ts): every record from 1 Jan 2022 to 31 Dec 2026 passes buildRecord and the master-list check with no problems or warnings (bar ‘no end time’); 12–22 records a day; the same date gives identical records; IDs never repeat; the stories show (bedtime, runs, the injury gap, the half marathon, Lisbon’s zone, the flight across zones)."));
C(bullet("After Hyoje’s review (v4.74): Alex’s part in the children’s day is named as such (Putting the kids to bed, Helping with homework, Taking the kids swimming); the school run is two journeys (there with the children, back alone: After the school run); Christmas is a Normal day off (no Christmas cross activity). 26,306 records, 14.6 a day, 30.0 MB."));
C(bullet("Not yet: plans, repeat rules, stamps, presets and the insight cards (written with the writer, step 3); the writer itself; today’s top-up; the nightly job."));

C(h3("15.22.7 Step 3 built: the writer (v4.75, 13 Dec)"));
C(bullet("src/lib/demo/write.ts. assertDemo (first line of every entry point): DEMO_SITE=1 and the connected database’s name ends in -demo, or it stops. dayDocs(date, until?): the day’s forms through buildRecord, with _id from the generator and userId demo; with until (today) only what has started, the one running now without its end (In progress). writeDays: per day, delete the day’s _id range (‘de’ + the day number), insert again; batches of 200 with a pause so ≤ 50 writes a second."));
C(bullet("writeSmall (every night, a few hundred documents): the master lists through the list definitions (the same models and filters as the admin pages), name settings (English, GBP), insight cards (How Often: haircut, nail trim, car wash, drinks out, run, video call; Since Then: first run, last haircut, last boiler service, last drinks out; How Long: run, video call, groceries), calendar settings (London), repeat rules (bins Tue 20:30, taking the kids swimming Sat 11:00, rent on the 1st (auto), Sunday video call, boiler service 14 Sep, three birthdays (auto)) written with filledUntil null so the app’s own repeat fill makes their plans, five one-off plans around today (two overdue), two stamps, three presets."));
C(bullet("buildAll (npm run demo:build, from Hyoje’s machine with .env.demo): deletes the demo’s records, writes the small lists, every day from 1 Jan 2022 to yesterday, today up to now; ~26,000 records at ≤ 50 a second ≈ 9 min. nightly (/api/cron/demo, 04:41 UTC): records visitors changed (updatedAt after the last build) → their days rewritten; records visitors made (no ‘de’ day) deleted; deleted ones (the trash) → their days rewritten, trash emptied; missed days and yesterday written; today up to now; the small lists replaced. At most 60 touched days a night, the rest wait (logged). topUp (inside the demo’s home call): at most every 10 min per site (one conditional update on demo_state), today up to now, plus up to 7 missed days."));
C(bullet("demo_state (one document, collection demo_state): version, builtUntil, lastBuild, topUpAt."));
C(bullet("Repeat plans vs generated records (v4.76): the generator writes the events the rules plan (bins, swimming, the Sunday call, rent, birthdays). topUp runs the app’s repeat fill (refresh), writes today up to now, then settlePlans marks each of today’s open rule plans that a generated record of the same activity covers as done, linked to that record (doneBy confirmed). All demo rules are ‘ask’: with ‘auto’ the app would write a second record when the plan’s end passed. A plan whose event hasn’t happened yet stays in Coming up."));
C(bullet("Hooks in shared code, all behind DEMO_SITE=1: /api/entry/home calls topUp (a failure is logged, Now still answers); auth.ts maps the owner’s email to demo instead of hyoje (until the visitors’ sign-in flow); /api/cron/demo answers ‘not the demo site’ on log and test.log (vercel.json serves every project)."));
C(bullet("Tests (tests/demo-write.test.ts, fake models): assertDemo refuses without DEMO_SITE, on fargaze-log and on fargaze-log-test; today cut at noon has nothing later and at most two open records; every day’s records sit in its _id range and give the day back; writes in batches ≤ ~200 with no per-day deletes on a fresh build; the small lists pass buildRecord (8 rules, 5 plans, 2 stamps). Not tested here (no database): nightly against real data, the top-up claim, the first build’s timing."));
C(bullet("Hyoje’s steps: (1) push; (2) .env.demo with MONGODB_URI ending /fargaze-log-demo, then npm run demo:build (~9 min, a quiet hour); (3) a third Vercel project (same repo) with MONGODB_URI (demo database), DEMO_SITE=1, CRON_SECRET, AUTH_SECRET, GOOGLE_CLIENT_ID / SECRET, GOOGLE_OWNER_EMAIL, no Google Calendar settings; domain demo.fargaze.co (YesNIC CNAME) and its sign-in redirect added in Google Cloud; (4) sign in, open Now (the repeat fill makes the plans), check Insights."));

C(h2("15.23 Plan notifications (v4.80; approved and built 14 Dec)"));
C(p("Hyoje, 14 Dec: a push notification when a plan comes — at its start and a reminder 10 minutes earlier, both set per plan, no Sleep notifications, and the form kept as tidy as possible. Decisions: Off by default on every plan; the control on the Repeat / Google Calendar row; the server looks only at near-future alerts."));
C(h3("15.23.1 The form"));
C(bullet("A small chip beside the Google Calendar tick: “🔔 Off”, “🔔 Start”, “🔔 10 min” or “🔔 Start · 10 min”. A tap opens two ticks, At the start and 10 minutes before. No new row or section."));
C(bullet("Shown only for a plan with a time of day (a start still to come); not on records, not on all-day plans. Off unless ticked, so Sleep and anything else left Off never notifies."));
C(bullet("Stored on the plan (plan.notify: '' | 'start' | 'before' | 'both'), never on a record. In the form it is RecordForm.notify; a form without it (from before, or the outbox) keeps the plan’s own. A repeat carries it in its form to every plan it makes; to change it for a repeat, edit with This and following."));
C(h3("15.23.2 What is sent"));
C(bullet("Title: the plan’s name (title, else activity). Body: “In 10 min · 07:00” (the real minutes if the plan was made later than that) or “Now · 07:00”. A tap opens Now (an open app window is brought forward)."));
C(bullet("Each once. plan.sent holds before@<start ms> / start@<start ms>; a plan moved to a new time has a new start, so it notifies again for that time."));
C(bullet("Never late: a reminder once the start has passed is dropped, and a start alert more than 15 minutes late is skipped. Push services hold a message 15 minutes at most (TTL)."));
C(h3("15.23.3 Load (the §15.21 questions)"));
C(bullet("Near-future only: each ticked plan holds plan.alertAt, the moment its next notification is due; null once nothing is left, and set to null when the plan is done or deleted. A partial index holds only plans with a date there."));
C(bullet("Vercel Cron every minute (Pro: once a minute) → GET /api/cron/notify: one indexed read “plan.alertAt ≤ now” (at most 50), which finds nothing most minutes — about 1,440 reads a day against Atlas’s 100 operations a second. Per alert: one conditional update (the claim: alertAt and sent move on; updatedAt, the plan’s version, untouched), one read of the devices, one push per device. Saving a plan sets alertAt in the write it already makes: no extra request."));
C(bullet("Connections: the route opens the database as every route does; the 5-second idle close (§15.21) releases it. Two overlapping runs cannot both send: the claim is conditional on alertAt."));
C(bullet("Where: only where VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY are set (log.fargaze.co). test.log and the demo answer at once without touching the database (vercel.json serves every project)."));
C(h3("15.23.4 Devices"));
C(bullet("/admin/notifications (linked under Settings on /admin): Notify me on this device — the browser asks for permission, the service worker’s push subscription is saved in push_subscription (userId, endpoint, keys, device); Off removes it. Send a test sends to this device only. A device the push service says is gone (404 / 410) is removed."));
C(bullet("The service worker (public/sw.js) shows the notification on push and opens Now on a tap. Needs the service worker, so it works where offline support runs (log, test.log)."));
C(h3("15.23.5 Built (14 Dec)"));
C(bullet("src/lib/notify/alerts.ts (pure: values, alertAt, what is due, the words), src/lib/notify/send.ts (web-push; the check), src/models/PushSubscription.ts, LogPlan plan.notify / alertAt / sent + partial index, save.ts notifyFields (create, adjust, outbox merge, restore; done and delete clear alertAt), repeats.ts fillRule, /api/cron/notify, /api/push (GET key, POST, DELETE), /api/push/test, /admin/notifications, the chip in RecordEditor, vercel.json (* * * * *). Package web-push. tests/notify.test.ts (7 tests)."));
C(bullet("Setup (Hyoje): VAPID keys made once with npx web-push generate-vapid-keys; VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY (Sensitive) on the log project only; redeploy; turn it on on each device."));
C(h2("15.24 Kept pages — the menu like tabs (v4.81; approved and built 16 Dec)"));
C(p("Hyoje, 16 Dec: while reading Insights he checks Search or Calendar often, and the page he was reading should stay. Until now every menu page was thrown away when left: back on Insights meant the filter, every widget’s tab and drill-down, the scroll and about a dozen requests all over again. Decisions (Hyoje): all five menu pages are kept; a kept page reloads its data only after a save. Next.js 16’s built-in way (hidden routes with React Activity) was weighed and not taken: a major upgrade, at most 3 routes kept, and effects re-run on every return (the widgets would reload each time)."));
C(h3("15.24.1 What it does"));
C(bullet("Now, Calendar, Insights, Search and Spending stay mounted once visited; going elsewhere only hides the page (display: none). Coming back shows it as left: filters, tabs, drill-downs, open panels, search text and results, and the scroll."));
C(bullet("Other routes (forms, /records, /admin) render as before, with the kept pages waiting hidden behind them. Back / Forward work as before."));
C(bullet("A menu item goes back to where its page was left (path + query: Calendar’s view and day). The item of the page you are on goes to its plain address."));
C(bullet("Fresh data: any write to the API (not GET; not the read-only POSTs — offline pack, entry and overlap checks, previews, the missing-list scan, push, auth, cron) marks every kept page but the one on screen as stale. A stale page reloads its data once when next shown, keeping its own choices. Now reloads on every return."));
C(h3("15.24.2 Load (the §15.21 questions)"));
C(bullet("Back to a kept page with nothing saved since: 0 requests (measured: Insights 0, was 21 on its first load with the mock data; Search 0; Calendar 0). After a save: the page’s normal load, once (Insights 12 widget requests). First visit: unchanged. Now: its home request on every return, as before."));
C(bullet("Nothing new is sent to the server; no change to the service worker or to other devices. /entry’s HTML still names Now’s code chunk, so the worker keeps it for offline use (checked in the build)."));
C(bullet("Memory: the visited pages stay in memory (Insights the largest, estimated a few tens of MB — not measured). Hidden pages are not drawn; the only timers in them (the Calendar’s now line) pause; the plan form’s clock is on a route that isn’t kept."));
C(h3("15.24.3 How (for the code)"));
C(bullet("src/app/_components/KeptPages.tsx in the root layout: for the five paths it draws its own copy of each page (next/dynamic, so each page’s code still loads only when visited) and ignores Next’s children; one div per visited page, hidden unless on screen. Wraps window.fetch once to notice writes. Scroll is noted on every click (capture) and on Back / Forward — not from scroll events: on a navigation the browser is already at 0 before the new page is drawn (measured)."));
C(bullet("src/lib/kept/store.ts (pure, tested): KEPT_PATHS, changesData, the store (lastUrl, scroll, stale, rev), menuHref. src/lib/kept/hooks.ts: useShown, useKeptRev (in the loading effects’ dependencies), useKeptSearchParams (the query held while hidden — the address then belongs to another page)."));
C(bullet("Pages: Insights reloads by giving the widgets the same filter as a new object (How Long, How Often and Since Then also take rev); Calendar’s loads take rev, its Escape / arrow keys and the now-line tick pause while hidden; Search repeats its last search; Spending repeats the table with the current inputs and the open month; Now reloads on rev and, hidden, leaves the outbox reload to its return. NavBar links use menuHref and scroll={false}."));
C(bullet("The menu stays at the top (Hyoje, 16 Dec), so a menu item can be tapped from anywhere on a page and the page comes back at the same place. The bar and the offline banner sit in one sticky box (layout.tsx); its height is the CSS variable --top-bar (NavBar measures it), used by what else sticks to the top of the page (Now’s side calendar, the form’s check panel on wide screens) and by html scroll-padding-top, so things scrolled into view land below it. Pop-ups (z-40 / z-50) still cover it; the bar is z-30."));
C(h3("15.24.4 Small changes the same day (v4.82)"));
C(bullet("Spending’s filter area (Hyoje: Show fell to a second row on the inner screen): one line from 640 px (Period, Activity type, Leave out items, Show), two below it (Period; then the rest, the text box taking the room left). Label “Leave out items”, the full wording on hover. Rendered at 344, 884 and 1000 px."));
C(bullet("Calendar’s first view (when the address names none): a touch screen 640 px wide or more (the Fold’s inner screen) opens in Month like a computer — Hyoje kept switching to it there; narrower (the outer screen) still opens in 3 days (22 Nov). 640 px is also where the Calendar’s compact layout starts."));
C(bullet("Now from another device (Hyoje’s question, 16 Dec): Now reloads every time it comes back on screen, so a plan started on the PC shows when the phone returns to Now. The other kept pages reload only after a save on the same device; for a change made elsewhere, change their view or reload the page."));
C(bullet("Repeat fix (Hyoje, 16 Dec): the 11:30 drum lesson, edited at 11:35 (“count as done” unticked) with This and following, showed in In progress and again in Coming up. Saved after its start, the plan became a record (adjustPlan → happen, the plan done under the OLD repeat); splitRule adopted only a plan still open, so the new repeat had no occurrence on that date and fillRule made it again. Now, when the edited plan became a record and its date is the new repeat’s first date, the done plan is moved to the new repeat as that occurrence (repeatId + occurrence; the unique index then keeps the fill from making it). The duplicate already made is deleted by hand (This event only)."));
C(bullet("Now’s Copy recent list (v4.84, Hyoje 16 Dec): closed and its search cleared when Now is left. Kept pages had left it open, with the old search, after a copy — a side effect, not intended. Other open lists and menus on the kept pages stay as they were left."));
C(bullet("Pop-ups of a hidden page (v4.85, Hyoje 16 Dec: the Calendar’s day pop-up stayed on top of the edit form opened from its detail pane). A pop-up drawn on the page body (createPortal) is outside its page’s box, so hiding the page didn’t hide it. src/app/_components/keptPortal.tsx: keptPortal(node, target) draws it only while its page is on screen (useShown); every createPortal in the app now goes through it. Coming back to the page shows the pop-up again, as it was left. Checked in the production build: day pop-up open → Search → gone; → Calendar → back."));
C(bullet("One-off notes (v4.88, Hyoje 17 Dec: the “Saved · Undo” toast popped up every time he came back to Now). The form sends Now its toast in the address (?saved=record&id=…); Now tidies the address with history.replaceState (not the router: offline, #71 step 3), which Next’s own address state doesn’t see, so the kept store remembered /entry?saved=… as where Now was left and the menu went back there. store.ts withoutOneOff drops saved, id, deleted, queued, from and why from where a page was left; Now’s toast effect also runs once per address. Checked: after a save → Calendar → Now → Search → Now: no toast."));
C(h3("15.24.5 Tests"));
C(bullet("Tests: tests/kept.test.ts (4). Clicked through the production build at 1000 and 344 px with mocked data, tapping the fixed menu: Insights → Calendar → Insights (0 requests, scroll back to 1500), Search text and result kept, a save → Insights reloads once, Now reloads each return, Back keeps the scroll, Calendar’s week of 2 Nov kept and its keys idle while hidden."));
C(h2("15.25 Cross activity of a new record (v4.83; built 16 Dec)"));
C(p("Hyoje, 16 Dec: the cross activity is usually 평시, but can be 여행, 출장, 골프 or 업무, and he sometimes saved 평시 while travelling. A perfect rule is impossible without hard-coding (업무: from leaving for work until arriving home — or until arriving at the restaurant when he goes out with friends; golf has no period record), so he chose a loose one: a running 여행(기간) / 출장(기간) gives 여행 / 출장; otherwise the previous one carries over. 평시 can still be saved during a trip. And Now shows the cross activity beside the place, to check by eye."));
C(h3("15.25.1 The rule (src/lib/entry/cross.ts)"));
C(bullet("1. A period record running at the new record’s start whose name, without the period suffix (the “(기간)” setting), is one of the Cross activity list’s values: 여행(기간) → 여행, 출장(기간) → 출장. No names in the code: the activities ending in the suffix are matched against the reference list. Running = started by then, and not ended yet or ended later (an all-day end lasts its whole day). The latest-started wins."));
C(bullet("2. Otherwise the record just before (by the real moment, not a period record, not the record itself) gives its cross activity — 업무 carries on through the working day, 골프 through the golf day."));
C(bullet("3. Otherwise the user’s default cross activity (평시)."));
C(bullet("Not counted: a planned trip (a 여행(기간) still a plan). Hyoje, 16 Dec: if a planned trip were cancelled, every plan inside it would need its cross activity undone — not a simple design; he checks plans inside a planned trip by hand. Existing plans, repeat-made ones too, never change."));
C(bullet("A copy (Copy recent) keeps the copied record’s time on today, so the suggestion is for that time; tapping Now moves the start and the suggestion follows (checked by Hyoje, 16 Dec: 평시 at 10:23, 골프 after Now while a 골프 이동 was running)."));
C(h3("15.25.2 The form"));
C(bullet("A new record only (+ New, Copy recent, from a stamp, a new plan): the field is set to the suggestion and follows it as the start time changes, until the field is changed by hand — then it stays as chosen. A small grey line under the field says where it came from: “From 여행(기간)” or “As the record before”. Editing an existing record never changes it."));
C(bullet("The suggestion comes with the overlap check the form already sends whenever the times change (POST /api/entry/overlaps/check → cross). For a plan the check is now sent too (nothing shown for overlaps). No signal: no suggestion, the form’s default stays."));
C(bullet("Not changed: one-tap saves (Start now, Done, repeat plans, stamps) keep what they carry; Now shows it, so a wrong one can be spotted and fixed."));
C(h3("15.25.3 Now"));
C(bullet("Every item’s second line ends with its cross activity after the place: “Today · 21:00 · 집 · 평시”, “16:30–17:00 · 집 · 여행” (home.ts item cross)."));
C(bullet("Colours (v4.90, Hyoje 17 Dec: to spot a wrong one at a glance, without standing out too much): the cross activity sits on a soft tint — green 골프, amber 업무, blue 여행 and 출장; 평시 and any value in no list stay plain grey. Light theme: a pale tint with dark text; dark theme: a deep tint with light text. Which values get which colour is three lists in Names (/admin/names, Fixed values: Cross activities in green / amber / blue), so a rename or merge moves them and the demo has its own (Holiday, Business trip: blue). home.ts sends them with Now (crossColours; the names were already read there: no extra request or read); a Now saved on the phone before this shows them plain."));
C(bullet("(v5.02, Hyoje 19 Dec) Every other cross activity but the default (Names: Default cross activity, 평시) gets a soft violet tint (amber being 업무’s), so none passes unseen; the default stays plain. home.ts sends the default as crossColours.plain; a Now copy saved before this shows the others plain, as before."));
C(h3("15.25.4 Load (the §15.21 questions)"));
C(bullet("No new request. Inside the overlap check: three small reads at once — the Cross activity list (reference_lists, indexed), periods by name among records that are long (duration index) or not ended (end index), and the 12 records before the start (start index). Home: one more field per item."));
C(h3("15.25.5 Tests"));
C(bullet("tests/cross.test.ts (4): only periods named after a cross activity count; all-day / timed / not-ended periods; the record before carries over and periods are skipped; nothing before → 평시, and a record is never its own suggestion. Rendered the new form (the suggestion selected, “From 여행(기간)”) and Now at 344 and 1000 px with mocked data."));
C(h2("15.26 A kept draft — check something while a form waits (v4.86; built 16 Dec)"));
C(p("Hyoje, 16 Dec: while filling in a form he goes to Calendar or Search to check something, and the menu asked “Leave without saving?” — he expected the form to stay, like the kept pages (§15.24). The purpose is only that: keeping the draft alive while he looks something up, not keeping it any longer (no draft saved on the phone; a reload or closing the app loses it, with the browser’s warning as before)."));
C(h3("15.26.1 What it does"));
C(bullet("A form (new, edit, a record, a plan) with unsaved changes, left through the menu bar: no question; it waits hidden, as left (fields, open sections, scroll). An amber strip under the menu bar: “✎ Unsaved: <activity, else title> · Back to it · ×”. Back to it returns to the form; × asks “Discard the unsaved …?”."));
C(bullet("Any other way out (← Back, Cancel, another link) asks “Leave without saving?” as before. Saved, cancelled or with nothing unsaved, the form is let go as before."));
C(bullet("One draft at a time: opening another form while one waits asks “Discard the unsaved …?” — Yes opens the new form, No goes back to the draft. The same form’s address (e.g. + New again while a new record waits) simply returns to it."));
C(bullet("While hidden the form makes no requests and its clock for the Now button’s colour pauses."));
C(bullet("Back / Forward (v4.87, Hyoje 16 Dec: “new New / Edit forms appear when I go back”): arriving on a form’s address that isn’t the waiting draft — one saved, cancelled, discarded or left unchanged — steps back once more, so the history’s old form entries are passed over. Back onto the waiting draft shows it. (The page is already drawn when popstate arrives — measured — so FormSlot checks in its popstate listener.) Checked: untouched + New → Search → Back → Calendar; draft → Search → Back → the draft; discarded → Back → Calendar."));
C(bullet("Fixed (v4.90, Hyoje 17 Dec: changing the cross activity jumped to Now with the Unsaved strip). The form’s drop-downs, the repeat picker and its questions close through Back (Back closes a pop-up, 12 Nov), at the form’s own address. The rule above took any Back landing on a form with nothing unsaved for an arrival and stepped back once more; the pick landed just after, so the form became a waiting draft behind Now. It happened on the first pick (or Cancel) of any drop-down on a form still untouched; with something already changed it did not. Assumption broken: “a Back that lands on a form means you arrived there”. Now only a Back that changed the address counts (store.ts stepsOver; FormSlot compares when the address changed with the time of the Back event, as Next may or may not have drawn the page by then)."));
C(h3("15.26.2 How (for the code)"));
C(bullet("KeptPages.tsx FormSlot: the form routes (/entry/new, /entry/edit, /records/<id>, /entry/plan/<id>) are drawn by the shell in one slot (the same components) instead of Next’s children, keyed by the address; kept when left only while its draft is dirty. A different form’s address while the draft waits → the confirm (in an effect); No → router.replace back to the draft. Its scroll is noted as '#form' and put back only when returning to the waiting draft."));
C(bullet("store.ts: isFormPath, formHref, draft { url, label, dirty } with draftIs / dropDraft. hooks.ts: KeptDraftContext (the slot’s address). RecordEditor reports changed + label, skips the question for menu-bar links when kept, lets the draft go on save, cancel or a confirmed leave. NavBar: the strip (inside the fixed top box, so --top-bar includes it). /entry/new and /entry/edit read the address with useKeptSearchParams."));
C(h3("15.26.3 Load and tests"));
C(bullet("No requests while it waits; none added. tests/kept.test.ts (+1: form pages, one draft, let go). Clicked through the production build at 1000 and 344 px: type → Calendar (no question, strip) → Search → Back to it (text kept) → another form: No → back to the draft, Yes → the other form; × discards."));
C(bullet("v4.90: tests/kept.test.ts (+1: stepsOver). The bug reproduced on the old production build on all four form addresses (new, edit, edit from the Calendar, a record), then the same clicks on the new build at 1000 and 344 px: first pick, Cancel, Back closing the list, draft → Search → Back, untouched form → Search → Back → Now, two old forms in a row, save after a pick. Mocked data; not tried on the phone itself."));
C(h2("15.27 Sweep and efficiency review (v4.89; 17 Dec)"));
C(p("Hyoje, 17 Dec: the bugs found after the kept pages (pop-ups, the Copy recent list, the toast, old forms on Back) all came from one broken assumption — “a page left is thrown away”. He asked for a sweep of everything that relies on it, and a review of inefficient code after many patches. Standing rule from now on: a change that alters an app-wide assumption names it, and the code is searched for what relies on it before delivery."));
C(h3("15.27.1 Sweep: code that assumed a left page is thrown away"));
C(bullet("Checked in the five kept pages and the kept form: global listeners (34), timers (2 intervals, 7 one-shot), pop-ups on the page body, one-off open state, the address read once, browser-history entries."));
C(bullet("Fixed — measuring while hidden: Month, Week / Day (TimeGridView, incl. the side calendar), Schedule and Calendar search results watched the whole page’s size (ResizeObserver on body) and re-drew the hidden Calendar on every change elsewhere (Insights loading its widgets); a resize or a fold / unfold while hidden left them measured at zero. They now measure only while shown, and again when shown (useShown in the effect). Insights’ quick nav followed every scroll on every page: now only while shown."));
C(bullet("Fixed — one-off menus left open: Calendar’s Copy recent menu and day / month picker, the search box’s suggestions, Insights’ filter drop-downs and Spending’s three drop-downs close when their page is left (useWhenHidden), like Now’s Copy recent list. Pop-ups (the day pop-up, the detail pane, Insights’ modals) stay as left (§15.24.4)."));
C(bullet("Already fine: Calendar’s keys and now-line tick, Now’s outbox reload, the form’s clock (paused); timeouts are one-shot debounces; the address is held while hidden (useKeptSearchParams). Not changed (as before the kept pages): a pop-up’s Back entry stays in the history when its page is left with it open — one extra Back."));
C(h3("15.27.2 Efficiency: server"));
C(bullet("Database calls inside loops: only in admin renames, Google Calendar sync and the push check — bounded by the few items changed; left as they are."));
C(bullet("Fixed — no index for “by activity”: How Often, Since Then and How Long ran one query per card matching category + name with no index, so each looked through every record of the user, all years; with kept pages they also run after a save. Sleep and Bowel, and the cross activity’s period lookup (§15.25), match by name too. New index on log: { userId, activity.name, activity.category, start.datetime −1 }."));
C(bullet("Fixed — the ingredients fill (“latest record with this food”) walked back through records until one had the item, all the way for a rare one. New partial indexes { userId, food.foods.item, start.datetime −1 } and the same for drinks."));
C(bullet("Proven vs estimated: that these queries had no fitting index is read from the schema (the indexes are listed in Log.ts); the time each took is not measured (Atlas’s free tier has no profiler). Mongoose builds the three indexes on the app’s next start (seconds for this size)."));
C(h3("15.27.3 Efficiency: browser"));
C(bullet("The hidden-page work above was the main waste found. Not changed: the form fetches missing ingredients one item at a time (a few requests for a copied meal — kept sequential to avoid bursts, §15.21)."));
C(h3("15.27.4 Tests"));
C(bullet("160 tests; production build; every click-through re-run (kept pages, the draft, Back over forms, the toast, the pop-up, Calendar’s week) plus: Copy recent menu open → Search → resize to 700 px → Calendar: menu closed, month grid measured for 700 px."));
C(h2("15.28 Multi-day all-day plans and records (v4.91; 18 Dec)"));
C(p("Hyoje, 18 Dec: the girls’ winter break (an all-day plan, 18 Dec – 5 Jan) showed Done in Coming up. Pressed on its first day, Done made a record 18 Dec – 5 Jan, which then showed nowhere on Now: Done lists records ending today, and In progress / Ongoing never listed an all-day record. A multi-day all-day plan is a period, so it gets Start and End like a timed one, all-day at both ends. Agreed 18 Dec (Hyoje’s design, with names and limits from Claude)."));
C(h3("15.28.1 What a multi-day all-day plan is"));
C(bullet("An all-day plan (no start time) whose planned end is a later day than its start. A one-day all-day plan keeps v4.50: Done (all day), long press Done now / Start now."));
C(bullet("It stays in Coming up from its start day until it is started or done, however many days pass; the Calendar already marks it overdue (red ring and “!”) from the day after its start."));
C(h3("15.28.2 Buttons"));
C(bullet("Coming up, a multi-day all-day plan — main button Start (all day): an all-day record starting today (the viewer’s date), no End, keeping the plan’s planned end. Long press: Started as planned (all day) — from the day after its planned start (on its first day it is the same as Start (all day)): starts on its planned date; Start now — a timed start now, the planned end kept (for a period that isn’t really all day but has no start time); Done (all day) — only from its planned end day: a record with the plan’s own dates (18 Dec – 5 Jan)."));
C(bullet("In progress / Ongoing, a record started all day (no start time, no End) — main button End (all day): ends today (the viewer’s date), no time. Long press: Ended as planned — only from its planned end day. No End now and no Ended at start: a record stays all-day at both ends or timed at both ends. This also applies to the periods already in Ongoing (all-day starts from the sheet, e.g. 여행(기간)): their button becomes End (all day)."));
C(bullet("A record started with a time (Start now) keeps End now and the long press as before. Its Ended as planned shows only when the planned end has a time: a date-only planned end would give a timed start and a date-only end, which the app reads as still going."));
C(bullet("All other buttons stay: Started as planned (timed), Ended as planned, Ended at start, End when paused, Done now, Copy, Delete."));
C(bullet("The server refuses Done on a plan whose planned end hasn’t come yet (“It ends on …: use Start (all day) until then”), so the morning’s mistake can’t happen from an old page or the phone’s queue."));
C(h3("15.28.3 Where it shows"));
C(bullet("A record started all day with a planned end after its start day is running: In progress on its start day, Ongoing from the next day, until it is ended. It shows “since <start> · until <planned end>”."));
C(bullet("Assumption broken: “an all-day record with no End is a one-day record” (Now hid one on its own day, v4.50). Swept 18 Dec: Now (home.ts) changed; save rules (drafts / edit: an open record may wait for its required details, and ending it needs them) now count such a record as open (groups.ts isOpen); the Calendar already drew an all-day record with no End as going up to its planned end or today (isGoing); the cross-activity suggestion already treats no End as still going; How Long and Time Use leave all-day records out; Since Then / How Often count its start day, as for the old periods; the export writes an empty End, as for the old periods. An old all-day record with no End and no later planned end keeps the old rule (hidden on its day, Ongoing after)."));
C(bullet("Fix (v4.98, Hyoje 18 Dec: a 식사 plan at 17:00 refused for “Foods is required”). v4.91 told the save rules that no plan counts as still going, to keep a multi-day all-day plan from looking like a running record. But a timed plan with no end time had always counted as still going — that is what let a plan wait for its required details. Back to the rule before v4.91 for plans: a timed one with no end time may wait (relaxOpen uses groups.ts timedOpen for plans); an all-day plan, one day or many, may not, as before. The v4.91 test had fixed the wrong behaviour in place; corrected."));
C(bullet("Typing the same in the form (start today, End 5 Jan) is unchanged: a new all-day entry for today is a plan (v4.50)."));
C(h3("15.28.4 Load and offline (the §15.21 questions)"));
C(bullet("Each button is one POST, as Start / Done / End are now: Start (all day) and Started as planned use /api/entry/plans/<id>/confirm (how allDay / onTime), End (all day) and Ended as planned use /api/entry/records/<id>/end. No new reads; Now’s request is unchanged. With no signal they wait in the phone’s queue as Start / End do (ops start / onTime / end)."));
C(h3("15.28.5 On phone with a good signal (18 Dec)"));
C(bullet("Facts (Vercel log, 18 Dec): the second edit (05:16:39) sent no request — the page already counted the signal as weak and kept it; the queue sent it at 05:17:02 and the server took it. Not visible: what set the weak flag (a request in the minute before that ran out of time or failed; the log has no request times)."));
C(bullet("Change: the page notes what set the flag — the address and how long it waited — and the On phone line shows it in plain words (v4.92, Hyoje: the address was too technical) — “The server didn’t answer within 6 s (saving a plan)”, “Couldn’t reach the server (checking the form)”, “Your device said it was offline”, “A wifi sign-in page answered instead of the server”. The rule itself (5 s for an edit, 2.5 s for a minute after a miss) is unchanged until there are numbers."));
C(h3("15.28.6 Tests"));
C(bullet("tests/all-day.test.ts: which plans and records are multi-day, which buttons each gets on which day, the server’s Done refusal, Now’s lists (In progress on the start day, Ongoing after, old records as before). Clicked through on a production build with mock data at 1000 and 344 px."));
C(h2("15.29 Started at… / Done at… / Ended at… (v4.93; 18 Dec)"));
C(p("Hyoje, 18 Dec: a plan for 16:10 started at 16:15 and recorded at 17:00 (or a phone bill due at 11:00, paid at 11:10, recorded at 12:00) took Started as planned / End now / Done now and then an edit, or the form — not smooth. Agreed 18 Dec: a picked time from the long-press menu, with the day in the same box."));
C(h3("15.29.1 Where"));
C(bullet("A timed plan: Started at… (starts it then; End now later) and Done at… (starts and ends then — a moment, like Done now). A one-day plan with no start time: Done at…. A running record with a start time: Ended at…."));
C(bullet("Not on a multi-day plan with no start time (a moment doesn’t fit a period) or a record started all day (§15.28: all day at both ends)."));
C(h3("15.29.2 The box"));
C(bullet("Opened from the long-press menu, over Now: the item’s name, a Day field and a Time field, Cancel and Save. Back, Escape or a tap outside closes it, like the menu."));
C(bullet("Filled in for you (Hyoje): Started at… and Done at… — the planned start; Ended at… — the planned end if it has a time; otherwise, or when that time is still to come, now (Coming up also lists plans later today). The day goes with the time it fills in (a planned end of yesterday 23:00 → yesterday)."));
C(bullet("Day: up to today; for Ended at… from the record’s start day (ending yesterday’s record the next morning). Save is off, with the reason, for a time still to come or (Ended at…) before the start."));
C(bullet("All in the viewer’s clock, as everything on Now (§15.18 here points); saved with the viewer’s zone code for that day and time."));
C(h3("15.29.5 Done as planned on a timed plan (v4.97)"));
C(bullet("Hyoje, 18 Dec: for 윤지/윤희 12시 하교 (12:00–12:00) he meant Done as planned, but a timed plan had none — he tapped Started as planned (12:00), and it went to In progress (fixed with Ended at start). Claude had said Done at… with the planned time would cover it; it didn’t: a direct option is clearer."));
C(bullet("Now first in a timed plan’s long press, once its planned end (or its start, with none) has passed where the viewer is: “Done as planned (12:00)” or “(9:00–10:00)”. It saves the plan’s own times: the same Done (confirm how done) as an all-day plan’s; the server refuses it before the planned end (v4.91), now with a timed message (“It ends at …: use Start now or Started as planned until then”). Queued offline as Done is."));
C(bullet("(v4.99, audit) Offered only once its start has passed too, and not with a date-only planned end (a timed start with a date-only end reads as still going). The server’s early-Done guard is for all-day plans only: the form’s Done as planned on a timed plan does what it did before v4.91."));
C(h3("15.29.3 Requests and offline"));
C(bullet("No new server code: Started at… is Start now with the picked point (confirm how now), Done at… is Done now (how nowDone), Ended at… is End now (records/<id>/end). One POST per press, as before; with no signal it waits in the phone’s queue the same way. The server already refuses an End before the start."));
C(h3("15.29.4 Tests"));
C(bullet("tests/all-day.test.ts (+3): which items get which option, the time and day filled in, the limits. Clicked through on a production build at 1000 and 344 px (31 checks: the menus, the filled-in values, Back, the limits, the requests sent); the §15.28 and §15.26 click-throughs rerun."));
C(h2("15.30 How Long: Split | Sum (v4.94; 18 Dec)"));
C(p("Hyoje, 18 Dec: How Long counted each record’s whole length (§15.19.1: “Time Use’s split of overlaps does not apply”); he asked for Time Use’s Split | Sum switch there too, to see how long something really got after what ran alongside it took its share."));
C(h3("15.30.1 Decisions (Hyoje, 18 Dec)"));
C(bullet("One switch for the widget, Split | Sum as Time Use’s (same order), remembered on this device. It starts on Sum: How Long as before."));
C(bullet("Sum: each record’s whole length (§15.19, unchanged). Split: each record’s share of its own time by Time Use’s Split rules (§15.12, §15.17 — Interrupt / Share / In the background, a record wholly inside another counting as an interruption when no choice was saved), Time Use’s calculation itself (computeTimeUse), not a copy. The 수면 / 일상 업무 switches are Time Use’s, not used here (both on)."));
C(bullet("The card’s own records always count (How Long counts 타인 records, §15.19.1); the records around them follow Time Use’s leaving-out rules (기간, 타인, hidden activities, quiet drinks) and take no share."));
C(bullet("A record left with nothing in Split (interrupted the whole time) is not counted: not in the average, the count or Last — as Time Use counts zero-length records as nothing."));
C(bullet("Windows, the cut, n/a, Last and the card are as §15.19; the footnote says which mode is shown."));
C(h3("15.30.2 Load (the §15.21 questions)"));
C(bullet("Sum: unchanged — one GET per load, one read per card, times only."));
C(bullet("Split: the same one GET (?mode=split). Per card: the card’s read (with the fields Time Use needs), then the records around its records — every record touching a window of a day either side of each (Time Use’s own read rule, by wall clock), the windows joined where they touch, up to 100 windows per read ($or; v4.95: started or ended inside each). A card with records on 1,000 different days over 5 years makes about 5 reads, of records from those days only. One read of the names and hidden activities."));
C(bullet("Measured 18 Dec (Vercel → Logs, “[timing] how-long split”): 2.9–3.5 s a load — cards 0.05–0.1 s, the calculation 0.08–0.13 s, the records around them 2.7–3.3 s (5,402 records). Cause: each window asked for records starting before its end — no lower bound, so every window read all older records again. (v4.95) Each window now asks for records starting inside it or ending inside it: both ends bounded, through the start / end indexes; 100 windows (200 ranges) per read. To be measured again."));
C(bullet("Measured again 18 Dec after v4.95: 0.30–0.32 s a load (the records around them 0.19–0.21 s; 5,412 records); the first load after a deploy 1.5 s. Hyoje still felt 0.5–0.8 s switching Sum → Split (Split → Sum none). (v4.96) The page: the cards stay on screen, faded, while the other mode loads; each mode’s answer is kept while the page is open, so switching back and forth after the first time is at once with no request. Dropped after a save (here or elsewhere, kept-page rev), so old numbers are never shown. Split is not loaded unless asked for (it would add its read to every Insights visit)."));
C(bullet("Known limit (v4.95): a record that starts more than a day before a card’s record and ends more than a day after it (over two days long, wrapping round it) is not read, so it takes no share. Long periods are 기간 records, which Split leaves out anyway."));
C(h3("15.30.3 Code"));
C(bullet("src/lib/insights/how-long-split.ts (pure): splitLengths(own, others, names, hidden) → each card record’s Split seconds; aroundWindows(own). how-long-db.ts loadHowLong(…, mode); route GET mode=split; HowLongWidget: the Segmented switch (fg-how-long-view)."));
C(bullet("Tests: tests/how-long-split.test.ts (alone, shared, inside = interruption, an interruption, left-out records, the card’s own 타인 records, the windows). The widget clicked through on a production build with mock data (starts on Sum, Split asks mode=split, remembered)."));
C(h2("15.30A Now: Ongoing above Done, with what’s to fill in (v5.01; 19 Dec)"));
C(bullet("Hyoje, 19 Dec: records waiting for details (Fill in) seemed to turn into plain records after midnight. The code keeps them waiting until a save clears it, and lists them whatever their day; after midnight they move from In progress to Ongoing — which always starts folded (unlike Stamps, Coming up and Done, it doesn’t remember being opened) and sat under a long Done list. He had filled them in by the morning, so it couldn’t be checked further."));
C(bullet("Ongoing now comes right after In progress (above Done), and its heading counts the records still to fill in, in amber: “Ongoing (3 · 2 to fill in)”. It still starts folded, as before. Page only; no new requests."));
C(h2("15.31 Regression checks (v4.99; 18 Dec)"));
C(p("Hyoje, 18 Dec: a 식사 plan was refused for Foods after the morning’s all-day change (v4.91) — a feature that worked was broken, and npm test passed because the new test pinned Claude’s mistaken belief, not the old behaviour. “This type of regression destroys trust from the root.” What changed in how Claude works, and the audit of the day’s deliveries."));
C(h3("15.31.1 Rules for every delivery"));
C(bullet("1. New and changed tests are run against the last push first. A test that fails on the old code marks a behaviour change: each one must be asked for, and is listed in the delivery; any other is a bug, fixed before delivery."));
C(bullet("2. Before editing a shared function, list every caller and pin what it does today for each (tests that pass on the old code), then change it."));
C(bullet("3. The risk line names the behaviour that changes (“changes: X, Y; checked unchanged: …”), not only low / medium."));
C(h3("15.31.2 The save-rules table (tests/save-rules.test.ts)"));
C(bullet("Each kind of entry × situation → what saving does with an activity’s required details (refused / waits / fine), whether it is a plan or a record, and whether it stays open: timed records (ended, still going, end still to come), timed plans (no end, a planned end, tomorrow, start passed), all-day plans (today, tomorrow, several days), ending a record, and the two NEW rows from §15.28. Runs in npm test with a fake database (only what the check reads)."));
C(bullet("Checked 18 Dec: on 7417183 (before the day’s work) all rows pass except the NEW one; on 37e7030 (deployed, with the bug) the four timed-plan rows fail — it would have caught the bug; with the fix all pass. Not covered yet: confirmPlan / endRecord (Done, Start, End) — they write, and need a fuller fake database."));
C(h3("15.31.3 Audit of 18 Dec (7417183 → 37e7030)"));
C(bullet("Method: the same inputs through yesterday’s code and today’s — the save rules (isOpen, relaxOpen, tightenOnEnd, allowUnfinished: 330 cases), Now’s lists (64 cases), Now’s buttons (40 cases); the diffs of confirmPlan, the offline queue and How Long’s Sum read."));
C(bullet("Unchanged: plans’ save rules (after the v4.98 fix); How Long’s Sum read (same query, same fields); the offline queue’s timing and what it sends (only the reason text added)."));
C(bullet("Changed as agreed: records started all day with a later planned end (open, In progress / Ongoing, End (all day)); all-day-start records’ End now → End (all day); Ended as planned hidden for a timed start with a date-only planned end; the new options (Start (all day), Started / Done / Ended at…, Done as planned)."));
C(bullet("Changed, not asked for — fixed in v4.99: (a) the plan form’s Done as planned on a timed plan whose planned end was still ahead: refused since v4.91 (it used to make a record still going) — the guard is now for all-day plans only, as intended; (b) Now’s Done as planned was offered for a timed plan with a date-only planned end (it would save a record that never closes) and for one whose planned end was before its start — no longer."));
C(bullet("Found, not from today: the plan form’s Done as planned on a timed plan with a date-only planned end saved a timed start with a date-only end, which reads as still going. (v5.00, Hyoje: refuse it) The server refuses it — “Its planned end has no time: add one, or use Done at… / Done now.” (allday.ts doneAsPlannedProblem, used by confirmPlan); Now already hides it."));
C(h1("Appendix A — Conventions & Patterns"));
C(p("Durable engineering conventions distilled from across the project. New work should follow these."));

C(h3("A.1 Key Architecture Decisions"));
C(
  bullet("Auth: Google OAuth → EMAIL_TO_USER_ID map → userId in JWT cookie. Three-layer security: middleware + API 403 + MongoDB userId filter."),
  bullet("Schema: duration.totalSeconds only (no d/h/m/s). Computed from start/end UTC timestamps using timezoneOffset."),
  bullet("Migration: delete-all + re-insert strategy (no unique index). Daily run on the year tabs only ((v4.23) every year tab, §11.8); (v4.19) full re-migration with --full; every row checked before anything is deleted."),
  bullet("Ingredients: food.foods[].ingredients (v3.1) and food.drinks[].ingredients (v3.2) populated from level2 taxonomy. Source of truth is ingredient_master (seeded from the Ingredient sheet). parseFoodIngredients validates foods and drinks against the loaded vocabulary; the historical-fill scripts repair anything the parentheses do not cover. food.alcohols[] has no ingredients."),
  bullet("Search: Atlas Search primary, regex fallback when Atlas returns 0 results. searchMode field in response indicates which was used. Field conditions support scoped exact-phrase matching via parseQuery (v3.6); result-table sorting is client-side (v3.6)."),
  bullet("Spending page layout: category order, detail order, collapsed state persisted in localStorage under key \"fargaze-cost-layout\"."),
  bullet("Dark mode: Tailwind v4 with prefers-color-scheme media query. Light = stone palette, dark = zinc palette."),
  bullet("DnD: @dnd-kit/core + @dnd-kit/sortable. Category drag moves details with it. Detail drag scoped within category."),
  bullet("Spending dropdown: uses React createPortal to render into document.body, escaping table stacking context."),
  bullet("Insights API (v3.4): one compute module per widget under src/lib/insights/ (sleep, interactions, drinking, diet), each exporting its summary (and trend) function; route.ts is a thin GET dispatcher. Shared date/period helpers live in dates.ts, shared numerics in util.ts. Each widget keeps its own Log.find + aggregation (windows differ — drinking caps at yesterday, diet has a 6h lookback), so the fetch is deliberately not abstracted into one shared pass."),
  bullet("Summary bars (v3.6): the Diet, Drinking and Interactions summaries share bars.tsx (Title / BarRow / BarSection) with a dedicated barColors palette in chart-colors.ts, kept separate from categoryColors/rankFlowColors. The legacy SVG module _lib/chart-components.tsx and CssStackedBarChart were retired in the same pass; the Interactions and Drinking summaries were restructured to drop their Stats/Top 10 tabs."),
);

C(h3("A.2 Data & Query Conventions"));
C(
  bullet("MongoDB date-range queries filter on the local date fields (start.year/month/day) via $expr + $dateFromParts, never on start.datetime (UTC), to avoid timezone-shift errors."),
  bullet("Atlas aggregations always begin with userId as the first match condition."),
  bullet("(v4.11) The one exception to filtering on local date fields: the Calendar queries start.datetime with ±15 h of padding and makes the exact cut in memory by DISPLAY date, because it shows every record in one chosen zone (§14.2). Its counts can therefore differ from a widget’s for the same month; both are correct for their own rule."),
  bullet("Filtered aggregations that depend on uniqueness (e.g. unique-people counts) are recomputed server-side — they cannot be derived from marginal totals."),
  bullet("The 6am day boundary (assignDrinkingDate) is the canonical 'when did this day start' rule, shared by the drinking and diet widgets; 아침 (breakfast) records are exempt from the rollback."),
  bullet("(v4.9) A value that has only been recorded from some date onward is UNKNOWN before that date, never a default. Check per-field coverage by year before designing any widget — spiciness (v4.7) and bowel characteristics (v4.9) both had this shape."),
);
C(h3("A.3 Charting Conventions"));
C(
  bullet("CSS/HTML charts are the standard (bars, stacked bars, box plots, histograms, rank-flow). SVG is reserved for splines and overlays."),
  bullet("Summary bars share bars.tsx (Title / BarRow / BarSection) with the barColors palette; trend stacks use StackedBars; ranked flows use CssRankFlowChart."),
  bullet("Colour: useIsDark() + chartColors(isDark) for SVG; categoryColors, rankFlowColors and barColors are kept as separate palettes; spline tension is 0.2."),
  bullet("Each Insights widget follows the same template — Purpose · API / data shape · Summary view · Trend view · Filters · Notes — so new widgets slot in mechanically."),
  bullet("Shared components are extended with optional props, never duplicated. A second widget needing an existing control is a signal to extract that control, not to copy it — Segmented was lifted out of DietWidget into _components/Segmented.tsx on exactly that trigger (v4.2). Where a case really is different, the difference is stated in the code rather than left implicit."),
);
C(h3("A.4 Documentation & Delivery Conventions"));
C(
  bullet("Each regenerated doc is written out in full — every section present, never 'unchanged from vX.X'. The changelog keeps one line per version; the body is the source of truth."),
  bullet("This design doc holds durable spec only. Work status, open questions and the backlog live in the WBS."),
  bullet("Generators (gen-design.js, gen-wbs.js, docx-helpers.js) are patched with targeted edits; .docx outputs are validated before delivery."),
);

C(h1("Appendix B — Directory Map"));
C(table(["Path","Purpose"],[
  ["src/app/insights/page.tsx","Insights master page — (v4.13) GROUPS registry (group → sub-groups → widgets, each widget with id, label, size, component) replacing the flat WIDGETS array; fold state in localStorage fargaze.insights.foldedGroups, read before any widget mounts; Fold all · Unfold all. CSS columns grid per sub-group. Widgets registered: Exercise v4.4, Bowel v4.9, Journeys v4.12"],
  ["src/app/insights/_components/WidgetGroup.tsx","(v4.13) WidgetGroup (foldable section; children mounted only when open) and WidgetSubgroupLabel"],
  ["src/app/insights/_components/JourneyMap.tsx","(v4.13) Google Maps places map for Journeys: one-time script loader, quiet / night styles, Polyline routes, one OverlayView for dots and labels, click selection, 50 km start view. (v4.14) The key comes from GET /api/maps-key; without it the tab shows a one-line note (v4.20) The script loader moved to src/app/_components/google-maps.ts"],
  [".github/workflows/backup.yml","(v4.15) Nightly backup: mongodump → Google Drive (rclone), 30 days kept (§12.8)"],
  [".github/workflows/restore-test.yml","(v4.15) Restore a backup into fargaze-log-test and compare record counts with production (§12.8)"],
  ["src/app/privacy/page.tsx","(v4.15) Public privacy notice for the Google consent screen; excluded from the middleware matcher (§3.3)"],
  ["scripts/survey-sheets.ts","(v4.16) Read-only sheet survey (§15.4): writes myfiles/survey/survey-YYYY-MM-DD.md and .json"],
  ["src/lib/survey/sheetSurvey.ts","(v4.16) The survey's analysis: cell kinds, formula shapes, dropdown and master-tab checks, field-group usage by category and activity, master-list comparison. Pure"],
  ["src/lib/admin/lists.ts","(v4.17) The 18 admin list descriptions: columns and types, unique columns, usage specs (record fields per column), sheet place (tab, column, dropdown), recordsFollow, fixedOnEdit; toRow, rowKey, lockedColumns; REFERENCE_LIST_NAMES, RETIRED_REFERENCE_LISTS"],
  ["src/lib/admin/renamePlace.ts","(v4.20) Rename and merge for place points: plan (name only), counts per field and year, favourite places following, sheet steps for AA / BE / BF, transaction, Undo by IDs per field (v4.28) Everything under the name follows (child points, “A - …” records and periods), regex sheet steps; previewNameRename / applyNameRename for a name with no point (exact)"],
  ["src/lib/places/details.ts","(v4.28) Place details “A - B” (§15.5.9): namePrefixes, pointNameFor, splitHead, withFavorite, isUnder, swapHead, escapeRegex, underFilter. Pure"],
  ["src/app/records/replace/page.tsx","(v4.29) The Find & replace page (§15.6.3)"],
  ["src/app/api/records/replace/preview/route.ts","(v4.29) POST: what a Find & replace would do, writing nothing"],
  ["src/app/_components/SheetSteps.tsx","(v4.29) StepList / StepText / CopyText: sheet steps with bold counts and copyable Find / Replace text"],
  ["src/app/api/admin/lists/[list]/missing/route.ts","(v4.28) Place points > Missing points: GET ?months=3|6|12|all (names + excluded); POST { exclude | putBack } or { rename, expectRecords? } (§15.5.10)"],
  ["src/lib/admin/pins.ts","(v4.20) Gear-menu pins: STARTER_PINS, getPins, setPinned (kept in /admin order)"],
  ["src/app/api/admin/pins/route.ts","(v4.20) GET the shortcuts; PUT { slug, pinned } to pin or unpin one list"],
  ["src/models/AdminSettings.ts","(v4.20) admin_settings: { userId, pins } (§6.13)"],
  ["src/app/admin/_components/PointPicker.tsx","(v4.20) Map pop-up: draggable pin, tap to move, 📍 Here (locate), Map / Satellite, Apply this point"],
  ["src/app/_components/google-maps.ts","(v4.20) loadGoogleMaps and getMapsKey, shared by JourneyMap and PointPicker"],
  ["public/sw.js","(v4.32) The offline service worker (§15.7.5): static files cache first; /entry pages and the entry data network first with the saved copy as fallback; refresh on request (warm)"],
  ["src/lib/offline/config.ts","(v4.32) OFFLINE_HOSTS — where the worker runs (test.log and log.fargaze.co); elsewhere it is removed: the off switch"],
  ["src/lib/offline/outbox.ts","(v4.32) The outbox: entries, stamps and actions saved on the phone, sent in order (flushOutbox), refused ones kept"],
  ["src/app/_components/OfflineSupport.tsx","(v4.32) Registers the worker, asks it to refresh, sends the outbox, shows the No signal bar"],
  ["src/app/_components/useBackToClose.ts","(v4.32) Back closes a pop-up: dismiss(after) and closeModalThen"],
  ["src/app/manifest.ts","(v4.32) Add to Home screen: FarGaze, start_url /entry, icons in public/icons"],
  ["vercel.json","(v4.32) regions [dub1]: the functions run in Dublin, next to Atlas in Ireland"],
  ["scripts/export.ts","(v4.33) npm run export (§15.8.2): changed years by fingerprint; --all, --year, --check, --verify, --compare, --test"],
  ["src/lib/export/rows.ts","(v4.33) recordRow, compareRecords, roundTripDiffs, ROW_FORMAT — pure"],
  ["src/lib/export/sheets.ts","(v4.33) writeYearTab, readYearTab, listTabInfo; call() names each Sheets call and retries busy answers"],
  [".github/workflows/export.yml","(v4.33) Nightly export 02:53 UTC + Run workflow; monthly keep-alive for export.yml and backup.yml"],
  ["src/app/calendar/_components/NewMenu.tsx","(v4.33) The Calendar’s + New ▾: New, Copy recent; ?back= returns to the Calendar"],
  ["src/app/calendar/_components/DayPicker.tsx","(v4.34) The date navigator for Day / 3 days / Week and the side calendar; useKeepOnScreen keeps pop-ups on screen"],
  ["src/app/entry/_components/SideCalendar.tsx","(v4.34) The Day view beside Today (§15.7.11)"],
  ["src/lib/calendar/quietRows.ts","(v4.34) Calendar Rows 평일 업무 / 음료 at 집 …, done alone (QUIET_ROWS, isQuiet) — pure"],
  ["src/lib/entry/lunar.ts","(v4.35) Korean lunar dates from Intl ‘dangi’: lunarOf, isLunarDay (leap months skipped, 30 → 29), lunarText — pure, server and browser"],
  ["src/app/records/_components/RepeatPicker.tsx","(v4.35) The repeat field, its sheet (presets, Custom…) and the This / Following / All dialog (§15.7.12)"],
  ["src/app/api/entry/repeats/[id]/split/route.ts","(v4.35) POST: This and following events (splitRule)"],
  ["src/app/api/places/point/route.ts","(v4.34) GET ?name=&at= → the place’s point (or the name to give one) for the record pane"],
  ["src/app/NavBar.tsx","(v4.20) Gear button opens the menu (All master lists + pins); under 520 px the FARGAZE word is hidden and the links sit closer"],
  ["src/lib/admin/usage.ts","(v4.17) computeUsage: records per row (distinct records across specs) and values used in records but missing from the list (v4.20) Counts without record IDs where the specs open no arrays (one pass across Place / From / To and similar), breakdown per labelled spec, favourite-place labels resolved for viaFavorites lists, no orphans when refuseUnknown is false (v4.28) placeDetails: each record once under the point it uses, details and detailNames per row; missingPoints"],
  ["src/lib/admin/write.ts","(v4.17) addRow / editRow / deleteRow: parseInput (text, number, coords, zone + local time → true instant), locked and fixed columns, duplicates, favourite-place periods, confirmNew, rowUsage, sheetSteps, master_change logging (v4.20) deleteRow refuses a place point that a favourite-place period names"],
  ["src/lib/admin/guard.ts","(v4.17) requireUser — session check for every admin route; connects the database"],
  ["src/app/admin/page.tsx","(v4.17) /admin — lists by group with rows, last change and how many changes to repeat; banner when any"],
  ["src/app/admin/[list]/page.tsx","(v4.17) /admin/<list> — search, sort, record counts, amber missing-values box, in-place add / edit / delete, changes since a date with Mark repeated / undo"],
  ["src/app/api/admin/lists/route.ts","(v4.17) GET summary of all lists"],
  ["src/app/api/admin/lists/[list]/route.ts","(v4.17) GET one list (columns, rows + usage, orphans, changes, locked, fixedOnEdit, zoneCodes); POST adds a row"],
  ["src/app/api/admin/lists/[list]/[id]/route.ts","(v4.17) PATCH edits a row; DELETE deletes a row no record uses"],
  ["src/app/api/admin/changes/[id]/route.ts","(v4.17) PATCH { sheetDone } — ticks or unticks a change"],
  ["src/app/api/admin/changes/[id]/undo/route.ts","(v4.18) POST — undoes a rename or merge (§15.5.4)"],
  ["src/app/api/admin/lists/[list]/rename/route.ts","(v4.18) POST — previews, or with apply and the preview’s record count carries out, a rename, move or merge (§15.5.4)"],
  ["src/lib/admin/renameRef.ts","(v4.30) Rename and merge for the nine reference lists (§15.5.11): plan with the people combinations, records by field and tab, locked code values, sheet steps (whole-cell and the | part regular expression), transaction, Undo by the fields each record had changed"],
  ["src/lib/admin/rename.ts","(v4.18) Rename, move and merge for activities and cost categories: plan, record counts by year, sheet steps, the transaction, Calendar settings, Undo; names the code looks for are locked (v4.43: no longer — a rename moves the name setting, open plans, repeat rules and the Calendar’s Hide list, §15.16) (v4.20) Hands place points to renamePlace.ts in preview, apply and undo (v4.30) and the reference lists to renameRef.ts"],
  ["src/models/MasterChange.ts","(v4.17) master_change model (§6.12) (v4.33) a pre-validate hook saves every change as done with no sheet steps (the sheet is frozen)"],
  ["src/models/ReferenceList.ts","(v4.17) One document per value; unique { userId, listName, value } (§6.3)"],
  ["src/models/ActivityMaster.ts","(v4.17) Unique index { userId, name } — a name is unique across categories"],
  ["scripts/prepare-master-admin.ts","(v4.17) Run once, safe to repeat: activity-name duplicates, reference-list conversion (saves the old documents first), alcohol items without a conversion; --apply converts and builds indexes"],
  ["scripts/check-master-orphans.ts","(v4.17) Read-only: values used in records but missing from each list, with years and dates → myfiles/admin/orphans-YYYY-MM-DD.md"],
  ["src/app/api/maps-key/route.ts","(v4.14) GET /api/maps-key — returns GOOGLE_MAPS_BROWSER_KEY to a signed-in user only (403 otherwise), Cache-Control private, no-store"],
  ["src/models/PlaceCoord.ts","(v4.13) place_coord model; unique index { userId, name }"],
  ["src/lib/migration/placeCoord.ts","(v4.13) parseCoords, buildPlaceCoords (parse + validate the PlaceCoord sheet; blank Coords = listed, no point) and sheetNames. Pure"],
    ["scripts/geocode-places.ts","(v4.13) OpenStreetMap search for names not yet in the sheet; near-home first; writes place-coords-new.csv and myfiles/geocode-cache.json. Read-only on the database and the sheet"],
  ["scripts/check-place-names.ts","(v4.13) Read-only survey of From / To names: totals, coverage by minimum-uses threshold, names used 3+ times with zone / home / Place values, names used from 2+ homes"],
  ["src/app/insights/_widgets/BowelWidget.tsx","(v4.9) Bowel Movement widget (WBS #62). (v4.10) Summary/Trend ViewToggle, trend tab / grain / count state, and the fetch for either metric; the count resets on a grain switch. Header; Day score CssDailyChart with hoverFor; Per day / Gap / Duration HistBlocks; Quality and How it went pies with Other signs; Time of day. The root is an @container, so its rows respond to the widget’s width, not the screen’s. Quality colour families and display order live here. Draws only — every rule is in bowel.ts"],
  ["src/lib/insights/bowel.ts","(v4.9) computeBowelSummary (fetch) + buildBowelSummary (pure, all rules), scoreTableFrom; exports DAY_SCORE_START, BAD_DAY_BELOW, HOW_IT_WENT, TIME_GROUPS. (v4.10) computeBowelTrend (fetch) + buildBowelTrend (pure — one buildBowelSummary per bucket); exports QUALITY_ORDER, TREND_SIGN_TOP, TREND_SIGN_OTHER"],
  ["src/app/insights/_widgets/BowelTrendView.tsx","(v4.10) Bowel Trend view — eight tabs (Score, Per day, Gap, Duration, Quality, How it went, Other signs, Time of day) over CssTrendChart and CssStackedAreaChart. Holds the tab colour ramps; Quality and How it went colours repeat the Summary pies’. Draws only"],
  ["src/models/BowelScore.ts","(v4.9) Mongoose model for bowel_score; unique index { userId, field, value }"],
    ["scripts/check-bowel-coverage.js","(v4.9) Read-only: per-field coverage by year, stored shape (array vs text) and any value not in the Activity sheet lists"],
  ["scripts/export-bowel.js","(v4.9) Read-only: writes every movement (date, hour, amount, quality, characteristics, minutes) to bowel-export.json, for testing scoring rules offline"],
  ["src/app/insights/_widgets/SleepWidget.tsx","(rebuilt v4.8) Sleep widget (WBS #53) \u2014 shell owning both views and their fetches, and the trend tab / grain / count / dataGrain state. Summary: four metric columns (heading, figure, pie, legend) over four day-aligned HeatStrips. (v4.21) Strips draw future days"],
  ["src/app/insights/_widgets/SleepTrendView.tsx","(v4.8) Sleep Trend view \u2014 Session (CssDualLineChart band + right-axis duration line) and Quality (percent stacked area, ordinal band order). Grain \u00d7 count controls on Weight\u2019s options and defaults, resolved-range line formatted from the SERVER-echoed grain."],
  ["src/lib/insights/sleep.ts","(rewritten v4.8) buildSleepDays \u2014 the single home of the seven night-assignment rules \u2014 plus computeSleepSummary and computeSleepTrend folded from it, and computeSleepSummaryLegacy for the retiring sleep.all path."],
  ["src/app/insights/_widgets/InteractionsWidget.tsx","Interactions widget — Summary restructured v3.6 (two-column stats grid + full-width PeopleBars, no tabs); StackedBarBucket type now local here after the SVG-module retirement"],
  ["src/app/insights/_widgets/DrinkingWidget.tsx","Drinking widget — Summary (restructured v3.6: two-column bar block + People bars, no tabs) + Trend (9 metric tabs), TrendTip component (v4.21) Daily drinking strip and calendar (DailyDrinking)"],
  ["src/app/insights/_widgets/DietWidget.tsx","Diet widget (WBS #61) — Summary view: four compact box plots, spicy HeatStrip + calendar modal, treemap toggles, companions toggle (v3.3–v3.4); its local ModalShell was extracted to _components/ModalShell.tsx at v4.4. From v4.7 it also owns the trend tab, grain, count, short count and the server-echoed data grain, and fetches metric=diet.trend (v4.21) Spicy strip replaced by Daily diet · carbs with per-record tooltip"],
  ["src/app/insights/_widgets/DietTrendView.tsx","(v3.5, rewritten v4.7) Diet Trend view — the eight tabs, the grain × count controls and the resolved-range line. Takes its tab and window state from DietWidget as props"],
  ["src/app/insights/_components/charts/BoxPlot.tsx","CSS horizontal box plot — props: min, max, avg, p25, p75, isDark"],
  ["src/app/insights/_components/charts/Histogram.tsx","CSS histogram — props: buckets[] ({label, count, hover?}), isDark, hoverPlacement, height (hover and height v4.9, default off / 64px)"],
  ["src/app/insights/_components/charts/css-chart-components.tsx","CSS+SVG chart components: CssTrendChart (right-axis series, xBand, maxXLabels, showValues, compressXLabels, two-line hover tooltip, tiled hover zones, index keys — all v4.5), CssVerticalBoxPlotChart (compact prop v3.4; last-bucket values v4.1), CssDualLineChart (names, notes — v4.14), CssRestChart, CssDailyChart (v3.3), CssStackedAreaChart (v4.2), formatBucketLabels, inPlot gridline guard (v4.2) (CssStackedBarChart removed v3.6). CssTrendChart also has breakOnNull and listOrder (v4.14)"],
  ["src/app/insights/_components/Segmented.tsx","(v4.2) Shared multi-state toggle extracted from DietWidget; generic over string | number; used by DietWidget and WeightTrendView"],
  ["src/app/insights/_components/ModalShell.tsx","(v4.4) Shared portal modal extracted from DietWidget; used by DietWidget and ExerciseWidget"],
  ["src/app/insights/_widgets/WeightWidget.tsx","Weight widget (WBS #54) — shell holding both views and their fetches. Summary: period box plot (non-compact CssVerticalBoxPlotChart, single bucket) beside a Body Composition block of two stacked bars (Average / Latest) with a delta strip between them; local CompositionRow measures itself with a ResizeObserver to decide which figures fit inside each segment. Trend (v4.2) delegates to WeightTrendView and owns granularity, bucket count and unit state, resetting the count when granularity changes"],
  ["src/app/insights/_widgets/WeightTrendView.tsx","(v4.2) Weight Trend view — one CssStackedAreaChart with a three-state unit control (Weight / kg / %), granularity and bucket-count selectors, ISO-to-short label conversion, and the resolved-range header clamped to today"],
  ["src/app/insights/_widgets/ExerciseWidget.tsx","(v4.4, toggle v4.5) Exercise widget (WBS #58). Summary: period counter + HeatStrip row opening a CalendarHeatmap modal; a two-column grid of item blocks, each with its bests line and one chart per box; tapping a block opens a modal holding the daily-total and biggest-set charts. Local helpers fmt, mean, monthYear, bestLines, plainValues. v4.5 adds the ViewToggle in the card header and mounts ExerciseTrendView as the trend branch; card loading/error stay scoped to the Summary (v4.21) Strip and calendar cover the whole period with future days"],
  ["src/app/insights/_widgets/ExerciseTrendView.tsx","(v4.5) Exercise Trend view — owns its own fetches. Grain \u00d7 count controls (Weight's options and defaults), resolved-range line, frequency CssTrendChart in band mode left-padded to align over the timeline, Gantt-style item timeline (group headers from activity.name, five-zone opacity cells, per-cell hover tooltip, adaptive cell gap), and a per-item ModalShell with bucket-average charts carrying the dashed right-axis load line"],
  ["src/app/insights/_widgets/weight-colors.ts","(v4.2) SEG / SEG_ORDER / segColor / soloColor — the pinned muscle-fat-other palette, extracted from WeightWidget so the Trend view can import it without a circular dependency"],
  ["src/lib/insights/weight.ts","computeWeightSummary (v4.1) and computeWeightTrend (v4.2) — collapseToDays and buildComposition shared by both; the trend path issues ONE query for the whole span and buckets in memory rather than one query per bucket, because a 400-bucket day request would otherwise be 400 round trips"],
  ["src/app/insights/_components/charts/Treemap.tsx","Squarified treemap (v3.3); ResizeObserver-measured cells; top-N + 기타 rollup; label font capped at 11px (v3.4)"],
  ["src/app/insights/_components/charts/CalendarHeatmap.tsx","CalendarHeatmap (Mon–Sun grid, modal) + HeatStrip (single-row inline) (v3.3). HeatStrip takes fillFor(date) returning a colour or null; null draws the empty-day background. Four of them stacked make the Sleep Summary strip block (v4.8). (v4.21) futureFrom and localToday(); month labels and boundary line in the calendar"],
  ["src/app/insights/_lib/day-bands.ts","(v4.21) bandFill, bandOf, BAND_WORD, fmt1 — the three-band day colours shared by the Diet and Drinking strips"],
  ["src/app/insights/_components/charts/bars.tsx","(v3.6) Shared summary-bar primitives Title / BarRow / BarSection; desc-sorted, max-normalised bars with {pct}% ({count}) values; used by the Diet, Drinking and Interactions summaries (replaces the retired SVG _lib/chart-components.tsx)"],
  ["src/app/insights/_lib/chart-colors.ts","chartColors(isDark), PERSON_COLORS_LIGHT/DARK, categoryColors (v3.3), rankFlowColors (v3.5), BAR_COLORS_LIGHT/DARK + barColors(isDark) + autoColorMap (v3.6)"],
  ["src/app/insights/_lib/format.ts","formatDuration, formatBucketLabel (handles month, week raw/compressed, day)"],
  ["src/app/insights/_lib/hooks.ts","useIsDark()"],
  ["src/app/insights/_lib/date-helpers.ts","buildParams, currentMonthStr, todayStr (local date since v4.12), defaultPeriodFrom / defaultPeriodTo (v4.12: the month ending yesterday)"],
  ["src/app/insights/_components/WidgetCard.tsx","WidgetCard, ViewToggle, BucketSelector, FloorBadge"],
  ["src/app/insights/_components/GlobalFilterBar.tsx","Global filter bar — 4 time modes, cross-activity multi-select; (v4.12) opens on Period, the month ending yesterday"],
  ["src/app/insights/_components/MultiSelectDropdown.tsx","Reusable multi-select dropdown"],
  ["src/app/api/insights/stats/route.ts","GET /api/insights/stats — thin dispatcher (v3.4): auth + param parsing; routes metric/mode to the per-widget compute modules below; exercise.summary branch added v4.4 (no date filter passed through \u2014 the compute module cuts the period itself); exercise.trend / exercise.itemTrend branch added v4.5 — resolves the Weight-style grain \u00d7 buckets window (anchor min(period end, today), start snapped to a bucket boundary) and passes it down; interactions.trend and drinking.trend branches added v4.6 on the same window model via trend-window.ts — the former fetches and passes documents, the latter passes only the window because its compute module needs the conversion table and the prior-drink lookup anyway. The old interactions.summary&mode=trend and drinking.summary&mode=trend paths are untouched and retire once the UIs stop calling them. (v4.10) bowel.trend on the same window model, anchored at min(period end, YESTERDAY); crossActivities ignored, as for bowel.summary"],
  ["src/lib/insights/dates.ts","Shared date/period helpers (v3.4): buildDateRange, stepBack, labelForPeriod, currentPeriod, assignDrinkingDate, assignSleepDate, hourStringToMinutes, yesterdayStr, diffDays, SLEEP_THRESHOLD_HOUR"],
  ["src/lib/insights/util.ts","Shared numeric helper (v3.4): percentile"],
  ["src/lib/insights/sleep.ts","computeSleepSummary + QUALITY_SCORE (v3.4)"],
  ["src/lib/insights/interactions.ts","computeInteractionsSummary, computeInteractionsTrendBucket, addTransitioning (v3.4) — no external deps"],
  ["src/lib/insights/drinking.ts","computeDrinkingSummary, computeDrinkingTrendBucket + drinking helpers (computeDailyScores, bucketScore, classifyOccasion, hourStrToDecimal, SCORE_BUCKET_ORDER) (v3.4) (v4.21) Summary returns rangeStart / rangeEnd (whole period) and days for the Daily drinking strip"],
  ["src/lib/insights/diet.ts","computeDietSummary, computeDietTrend (v4.7 — grain × count window, one bounded query, in-memory bucketing) and the legacy computeDietTrendBucket; all three fold records through one shared accumulator (v4.21) Summary returns days (DietDayEntry per record) for the Daily diet strip"],
  ["src/lib/insights/exercise.ts","(v4.4) computeExerciseSummary \u2014 one UNBOUNDED fetch of every \uc6b4\ub3d9 record, period cut in memory on YYYY-MM-DD strings so no MongoDB date filter is needed; boxOf / bestOf / groupByItem / sumByDate helpers; REST_PAUSE and MIN_BOX_DAYS constants (v4.21) Summary returns rangeStart / rangeEnd (whole period)"],
  ["src/lib/insights/exercise-trend.ts","(v4.5) computeExerciseTrend and computeExerciseItemTrend \u2014 same unbounded-fetch, cut-in-memory approach; bucketKey/buildBuckets (day / ISO-Monday week / month) with per-bucket period-day counts; grouping read from activity.name; names the \ucd1d marker DAY_TOTAL_MARK rather than repeating the REST_PAUSE misnomer; private date-helper mirrors of exercise.ts — a third copy is the signal to extract them to dates.ts"],
  ["src/models/AlcoholConversion.ts","Mongoose model for alcohol_conversion collection"],
  ["src/models/IngredientMaster.ts","Mongoose model for ingredient_master collection (NEW v3.1); unique index { userId, level2 }"],
  ["src/models/Log.ts","Mongoose model for log collection; (v4.11) second index { userId, duration.totalSeconds } for the Calendar’s long-record query; food.spiciness added v3.0; food.foods[].ingredients (foodsItemSchema) added v3.1; food.drinks[].ingredients (drinksItemSchema) added v3.2; exercise[].loadKg and exercise[].setStyle added v4.3 to both ILog and LogSchema; alcohols unchanged"],
  ["src/lib/migration/rowToDocument.ts","Maps Google Sheets row to MongoDB document; FOOD_ITEM col 45, DRINK_ITEM col 41; foods AND drinks post-processed via parseFoodIngredients (foods v3.1, drinks v3.2); v4.3 shifts every index after col 71 by +2 and reads exercise[].loadKg (col 72) and exercise[].setStyle (col 73) per item"],
  ["src/lib/migration/transform.ts","Transformation utilities; v3.1 adds parseFoodIngredients(), loadValidLevel2(), resetValidLevel2(), IngredientValidationError; v4.9 adds parsePlusList(), loadBowelVocabulary(), parseBowelValue(), parseBowelList(), BowelValidationError and imports BowelScore"],
  ["src/app/search/page.tsx","Search UI — (v4.11) LogEntry and DetailPanel now imported from src/app/_components/LogDetailPanel.tsx; garbled conditions hint fixed; food.spiciness added v3.0; mixed phrase/token query hint (v3.1); client-side tri-state sortable result columns (v3.6)"],
  ["src/app/api/search/route.ts","GET /api/search — Atlas Search primary + regex fallback; parseQuery mixed phrase/token (v3.1); per-field exact-phrase conditions mirrored across the Atlas and regex condition loops (v3.6)"],
  ["scripts/migrate.ts","(v4.19) Daily migration: stops while a change on /admin is unticked; reads and checks every row (checkRecords.ts) and stops, deleting nothing, if any is refused; then deletes and re-inserts each year tab. --check reads and checks only; --full adds the archive tab. (v4.23) Tabs from the Archive file checked against the stored archive year; a record in the wrong tab is refused; --full --rollover (§11.8). Fetch range A:CI. No master list is loaded (loaders removed v4.19)"],
  ["src/lib/yearTabs.ts","(v4.23) Year tabs, pure: tabForYear, planTabs (tab names against the archive year), clearFilter, wrongTab, countsByTab and savedByTab (the /admin sheet steps) (§11.8)"],
  ["src/lib/archiveYear.ts","(v4.23) getArchiveUntil / setArchiveUntil: admin_settings.archiveUntil, default 2025"],
  ["src/lib/migration/checkRecords.ts","(v4.19) loadMasterChecks (every list with usage specs, from the database), unknownValues (a record against them, as $unwind reads it), prepareSheet (parse + check every row; (v4.22) also returns rowNos and refuses an alcohol unit or amount without its item (alcoholWithoutItem); writes nothing), refusalReport (grouped by reason). Not Defined is always allowed for ingredients"],
  ["scripts/migrate-staging.ts","(v4.22) Staging migration (§11.7): npm run staging [-- --check]. Adds the Staging tab’s records; stops on an unticked change, a refused row, a food or drink without ingredients, a record twice in Staging or one already in the database; warns about a record missing from its year tab; inserts in one transaction"],
  ["src/lib/migration/staging.ts","(v4.22) The Staging checks as plain functions: recordKey (activity + title + start + end; all-day by date), describe, duplicatesWithin, alreadyThere, existingQuery, KEY_FIELDS, yearTabFor, missingFromYearTab"],
  ["src/lib/migration/sheet.ts","(v4.22) getSheetData and waitingChanges, shared by both migrations; (v4.23) listTabs, the Archive file’s tab names"],
  ["src/lib/records/form.ts","(v4.24) The record form, pure: RecordForm, fromRecord, buildRecord (the stored shape, calculated fields, refusals and warnings), normaliseHour (§15.6)"],
  ["src/lib/records/sheetCells.ts","(v4.24) The change list for the sheet, pure: one line per changed cell, naming items and people groups; sheetChange (same tab / move), findRowText (§15.6.2)"],
  ["src/lib/records/replace.ts","(v4.25) Bulk Find & replace: REPLACE_FIELDS, replaceInText (with the skip), itemRegex (the Sheets pattern), findReplaceSteps, perRecordLines, previewReplace, applyReplace, undoReplace (§15.6.3)"],
  ["src/lib/records/relationship.ts","(v4.27) Pure: peopleMethodCell, relationshipOf (the sheet’s G formula), oneIfSame"],
  ["src/lib/records/formOptions.ts","(v4.27) The edit page’s pickers: list values and values used in records, most used first; exchange rates"],
  ["src/app/records/[id]/page.tsx, src/app/records/_components/*","(v4.27) The edit page: RecordEditor, fields (Text, PickText, Select, NumberBox, NoteBox, chips, ItemList), PeopleEditor, ChangeTable"],
  ["src/app/records/changes/page.tsx","(v4.27) Record changes (v4.33) a history of the last 30 days with Undo; no ticks"],
  ["src/lib/records/edit.ts","(v4.24) Server: getForEdit, previewEdit, saveEdit, deleteRecord, undoRecordChange, listRecordChanges; SHEET_IS_TRUTH"],
  ["scripts/check-record-form.ts","(v4.24) Read-only: every record through the form; reports records refused or changed without an edit"],
  ["src/lib/records/ingredients.ts","(v4.22) missingIngredients(record) — foods and drinks with no real ingredient (empty or Not Defined); describeMissing. Pure: used by the Staging migration, meant for the entry app (#71)"],
      ["scripts/fill-historical-ingredients.ts","(v4.17) Names corrected to the Ingredient tab: 기타 해산물, 채소 육수, 짜장. Fills food.foods[].ingredients on existing rows from embedded REVIEWED_MAP (1,156 entries) + bestGuess fallback; modes: --dry-run, --export-worklist, default write; treats [\"Not Defined\"] as refillable (NEW v3.1)"],
  ["scripts/inspect-ingredients.ts","Survey: docs with foods, items with/without ingredients, Not Defined count, top level2 distribution, samples (NEW v3.1)"],
  ["scripts/reconcile-foods.ts","Re-parses sheets with the live parser and compares against MongoDB; reports gap and per-row errors (NEW v3.1)"],
  ["scripts/scan-bad-parens.ts","Lists every source row whose FOOD or DRINK token has parentheses the parser rejects (NEW v3.1; extended to the drink column v3.2)"],
  ["scripts/fill-historical-drinks.ts","Fills food.drinks[].ingredients from embedded DRINK_MAP (278 reviewed entries) + 아이스/핫 normalisation + substring fallback; modes: --dry-run, --export-worklist, default write; treats [\"Not Defined\"] as refillable (NEW v3.2)"],
  ["scripts/inspect-drinks.ts","Survey for drinks: docs with drinks, items with/without ingredients, Not Defined count, top level2 distribution, samples (NEW v3.2)"],
  ["scripts/inspect-exercise.ts","Survey for exercise: entry and day counts, distinct items and units, records per day, per-year distribution. Does not report loadKg or setStyle"],
  ["scripts/check-exercise-fields.ts","Verifies loadKg and setStyle reached MongoDB after a migration; unwinds exercise[] and prints load by item plus setStyle counts (NEW v4.3)"],
  ["src/app/calendar/page.tsx","(v4.11) Calendar page (WBS #59): view/date/search in the address, display zone, filters and settings save, fetching for every view, day pop-up with ‹ › and Open day, detail pane, toolbar"],
  ["src/app/calendar/_components/MonthView.tsx","(v4.11) Month view (full height, ISO week column); exports Bar, ReadingRow and DayList, shared by the other views"],
  ["src/app/calendar/_components/TimeGridView.tsx","(v4.11) Week (7 columns) and Day (1 column): header, strip, 24-hour grid, now line"],
  ["src/app/calendar/_components/YearView.tsx","(v4.11) Twelve month grids with has-records numbers"],
  ["src/app/calendar/_components/ScheduleView.tsx","(v4.11) One month as a day list"],
  ["src/app/calendar/_components/SearchBox.tsx","(v4.11) Toolbar search box with the 상세 검색 panel"],
  ["src/app/calendar/_components/SearchResultsView.tsx","(v4.11) Search results, newest day first (v4.35) the Schedule half of Schedule | Month; Month uses MonthView in page.tsx"],
  ["src/app/calendar/_components/CalendarFilters.tsx","(v4.11) Time zone, activity type, Reading & study, categories with the colour palette, folded Hidden activities"],
  ["src/app/calendar/_components/MonthPicker.tsx","(v4.11) Year + month picker on the title"],
  ["src/app/calendar/_lib/month-layout.ts","(v4.11) Pure: month grid, lanes for any column count (Month rows and the Week/Day strip), bars vs chips, reading cells, filters, isoWeek, readingProgress"],
  ["src/app/calendar/_lib/time-layout.ts","(v4.11) Pure: per-day pieces, nowMinutes, weekOf (v4.32) layoutDay layers overlapping pieces (depth, labelTop; side by side only as a fallback) instead of columns (v4.35) columns again, layered only where titles don’t clash, widened over free columns (colLeft, colWidth, stepFor; §15.7.13)"],
  ["src/app/calendar/_lib/calendar-colors.ts","(v4.11) The 13-key palette, default family colours, textOn, reading tints"],
  ["src/lib/calendar/calendar.ts","(v4.11) Pure event logic: zone helpers (Intl only), toInstant, resolveRange, candidateFilter, buildCalendarEvents, countByDay (v4.31) buildPlanEvents, buildRecordEvents (v4.32) isGoing — records still going drawn to now; overdue plans"],
  ["src/lib/calendar/search.ts","(v4.11) Pure search rules: field lists, parseTerms, parseConditions, buildSearchFilter, limits"],
  ["src/app/api/calendar/route.ts","(v4.11) GET events / per-day counts"],
  ["src/app/api/calendar/options/route.ts","(v4.11) Filter options and the long-record check"],
  ["src/app/api/calendar/settings/route.ts","(v4.11) GET / PUT calendar_settings"],
  ["src/app/api/calendar/record/route.ts","(v4.11) One record for the detail pane"],
  ["src/app/api/calendar/search/route.ts","(v4.11) Calendar search"],
  ["src/models/CalendarSettings.ts","(v4.11) calendar_settings model"],
  ["src/app/insights/_widgets/JourneysWidget.tsx","(v4.12) Journeys widget (WBS #63), Summary view: tab pills + All / Wkday / Wkend; Overview, Commute (TimeStrip), Getting home, Places. (v4.13) Places = JourneyMap + coverage line + MissingModal + NameBars lists at 4 : 6. (v4.14) Summary / Trend toggle live; holds the Trend controls and fetches transport.trend; Most often with rows tightened"],
  ["src/app/insights/_widgets/JourneysTrendView.tsx","(v4.14) Journeys Trend view — Per day, Mix, Commute, Getting home, People (with the Relation filter); exports JOURNEYS_SHORT_COUNT_TABS. Draws only"],
  ["src/lib/insights/transport-trend.ts","(v4.14) computeTransportTrend (fetch) + pure buildTransportTrend: prepare once, one Summary cut per bucket without the map, slimmed to the figures the view draws; KM_MIN_COVERAGE 0.5"],
  ["src/lib/insights/transport.ts","(v4.12) computeTransportSummary (fetch) + buildTransportSummary (pure, all rules): workplaces, first-commute rule, 퇴근 stop trips, getting-home groups, three day blocks, checks. (v4.13) Fetches place_coord; sets each leg’s km by real names; speed check (MAX_KMH, DEFAULT_MAX_KMH 150, SPEED_MIN_KM 2); map with points and totals (MAP_PLACES 100, MAP_ROUTES 150, missing); checks places / placesWithoutPoint / tooFastLegs / tooFast. (v4.14) Split into prepareTransport (all-history work, once; also the speed check, restored) + cutPeriod / blocksFor (one period); buildBlock’s forSummary flag adds the map and the top-15 people cap; commute kmCoverage; people categories"],
  ["src/lib/insights/transport-journeys.ts","(v4.12) legsFromDocs, canJoin, buildJourneys — the 30-minute joining rule; shared by the widget module and the check scripts. (v4.13) Leg.km (null until set from place_coord)"],
  ["src/models/FavoritePlace.ts","(v4.12) favorite_place model; index { userId, label, from.at }"],
  ["src/lib/migration/favoritePlace.ts","(v4.12) buildFavoritePlaces (parse + validate the sheet) and resolveFavoritePlace(label, instant). Pure"],
    ["scripts/check-transport-data.ts","(v4.12) Read-only survey of 이동 rows: fill rates by year, value lists, place names, routes, gaps between legs"],
  ["scripts/check-transport-cleanup.ts","(v4.12) Read-only: rows to fix, spelling-variant candidates, a journeys preview and companions"],
  ["src/lib/entry/layers.ts","(v4.48) Overlaps as layers, pure: Overlap ('interrupt' | 'share' | 'background'), Layers (stack, bg, pausedAt / pausedBy, choiceOf, start, end, takers), layerEvents, startsOf, layersAt, standingAt, holdsSpan"],
  ["src/lib/entry/overlaps.ts","(v4.48) Server: checkOverlaps (the form’s questions), setOverlaps, defaultOverlap (one-tap starts), standingOf (Today), overlapStarts (export, script), splitOf (the pane’s Split row)"],
  ["src/lib/entry/splitText.ts","(v4.48) The pane’s Split row in words — pure, tested"],
  ["src/app/api/entry/details/route.ts, src/app/_components/detailsCache.ts","(v4.52) The pane’s Repeats + Split in one answer; kept 20 s, cleared when the form opens"],
  ["src/app/api/entry/overlaps/route.ts, …/overlaps/check/route.ts","(v4.48) GET ?record= (Split row), PUT { set } (choices on records), POST check { form, selfId }"],
  ["src/app/records/_components/OverlapBlock.tsx","(v4.48) The form’s Overlaps block; ownChoice, checkOverlaps, questionsKey"],
  ["scripts/overlaps.ts","(v4.48) npm run overlaps: recent overlaps and Split shares, read-only"],
  ["src/app/_components/LogDetailPanel.tsx","(v4.11) The record detail pane, LogEntry type and formatters, moved out of search/page.tsx; portal at z-60; used by Search and Calendar"],
  ["src/lib/names/names.ts","(v4.43) Names, DEFAULT_NAMES (Hyoje’s), mergeNames, ROLES (35 settings: key, group, label, usedBy, source), roleValues, sourceMatches, renamedValue. Pure — imported by pages and widgets"],
  ["src/lib/names/names-db.ts","(v4.43) loadNames (60 s cache), forgetNames, nameOptions (the lists a setting may pick from), saveName (a value not in a master list refused, not in the records only warned), rolesUsing, followRename / restoreNames / followNote for renames"],
  ["src/app/insights/_lib/names.tsx","(v4.43) NamesProvider / useNames: the names for client pages (GET /api/names), Hyoje’s defaults until loaded"],
  ["src/app/api/names/route.ts, src/app/admin/names/page.tsx","(v4.43) GET names (?page=1 adds defaults, saved keys, roles and options); PUT { key, value } or { key, reset }. The Names page under Settings on /admin"],
  ["src/models/NameSettings.ts","(v4.43) name_settings model (§6.16)"],
  ["src/lib/admin/nameLink.ts, src/lib/admin/planFollow.ts","(v4.43) linkOf / rowLink: what a rename means for the names; plansFollow / plansUndo / plansNote: open plans and repeat rules follow a rename and come back on Undo"],
  ["tests/*.test.ts, tests/README.md","(v4.43) Permanent tests run by npm test (node:test via tsx); no database needed"],
  ["src/app/NavBar.tsx, src/app/page.tsx","(v4.11) Menu order Calendar · Insights · Search · Spending; the home page redirects to /calendar. (v4.17) Gear icon at the right end opens /admin"],
],[3400,5960]));
C(spacer());

// ===== FOOTER =====
C(new Paragraph({ children: [new TextRun({ text: "FarGaze Log — Data Design & Requirements v5.02 — 17 December 2026", italics: true })], spacing: { before: 240 }, alignment: AlignmentType.CENTER }));


// ===== DOCUMENT ASSEMBLY =====
const doc = new Document({
  styles: {
    default: { document: { run: { font: "Arial", size: 22 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 32, bold: true, font: "Arial" },
        paragraph: { spacing: { before: 280, after: 160 }, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 26, bold: true, font: "Arial" },
        paragraph: { spacing: { before: 200, after: 120 }, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 23, bold: true, font: "Arial" },
        paragraph: { spacing: { before: 140, after: 80 }, outlineLevel: 2 } },
    ],
  },
  numbering: {
    config: [
      { reference: "bullets", levels: [
        { level: 0, format: LevelFormat.BULLET, text: "\u2022", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 540, hanging: 280 } } } },
        { level: 1, format: LevelFormat.BULLET, text: "\u25E6", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 1080, hanging: 280 } } } },
      ]},
      { reference: "numbers", levels: [
        { level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 540, hanging: 280 } } } },
      ]},
    ],
  },
  sections: [{ properties: { page: PAGE }, children }],
});

Packer.toBuffer(doc).then(buffer => {
  fs.writeFileSync("FarGaze-Log-Data-Design-v5.02.docx", buffer);
  console.log("Wrote FarGaze-Log-Data-Design-v5.02.docx (" + buffer.length + " bytes), " + children.length + " elements");
});
