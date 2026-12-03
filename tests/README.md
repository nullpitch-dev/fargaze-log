# Tests (3 Dec 2026)

Small checks on the logic where a mistake hurts most and a screen won't show it: time zones,
the save check, repeats and lunar dates, Since Then / How Often dates, Time Use's splitting,
and the service worker's timer. No database, no network, no new packages (Node's own test
runner through tsx).

    npm test

Run before each delivery. A test that fails after a deliberate change of rule is updated in
the same delivery, with the reason in the delivery note.
