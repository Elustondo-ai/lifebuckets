# Daily-cycle sprint align, first pass: 05 Architecture

ASFG-05's independent first pass on Planning's proposed daily-cycle sprint (SPRINT-009, a placeholder), for 00 Governance. The question: does `POST /api/tracker/cycle` hold, with the LifeBuckets block write (A1:B7 as asked; A1:B10 once the check-in joined rows 8 to 10), the revision, 409 and 410, migration, the per-sheet lock and quota, re-reading when the page is shown, and the server not checking Close's conditions?
**Baseline.** The brief, [page 27](../07-planning/27-daily-cycle-align-brief.md) (`1569e574c0a7`) and [page 28](../07-planning/28-daily-cycle-align-direction-and-questions.md) (`aad330b30025`), snapshot 2026-12-09T02:20:25Z at `f21ce92`. On 9 December all 48 hashed files and both image folders matched [pages 29 and 30](../07-planning/30-daily-cycle-align-sources-other.md), and the code under `server/`, `app/` and `e2e/` was unchanged at `c27b671`. Read only; no other stage's new report was read. The commitments covered and the sources are on [page 19](19-daily-cycle-alignment-coverage.md).

```mermaid
flowchart LR
    d["Device: event + shown<br/>day, phase, revision"] --> s["/api/tracker/cycle<br/>sign-in, owner, link"]
    s --> l["Per-sheet lock:<br/>one fresh read"]
    l -->|"stale: 409"| d
    l -->|"Close: colors<br/>checked here (A1)"| c["Clear Daily F"]
    l --> w["Write LifeBuckets!A1:B10,<br/>revision + 1"]
    c --> w
    classDef fix fill:#fef3c7,stroke:#b45309,color:#1f2937
    class c fix
```

*Figure: The proposed transition path. It fits the existing tracker design; amber marks the one guard the server must add.*

## What holds

- **One route, today's pattern.** The cycle route reuses `guarded()`, one `batchGet` and the shown-state compare that `set_color` and `close_day` use (`server/tracker.py`). Comparing day, phase and revision catches stale devices, double taps, retries and hand edits of B1 or B2.
- **Migration and 410.** Reads never write, so `GET /api/tracker` stays free of side effects; the first transition upgrades the tab. Retiring `/day/open` and `/day/close` with 410 stops old pages opening a day by themselves.
- **Containment.** The writes stay fixed in code, `RAW`, in the user's own linked sheet, after the owner check. Labels in A2 to A10 are values in the server's own tab, not a structural change, so creating the tab stays the one structural change. No new Google permission, scope, grant or rewrite: `/api/tracker/**`, Vite and `e2e/serve.mjs` already route `/cycle`.
- **Lock and quota.** The lock is per sheet in one process, and Cloud Run runs one instance per environment. A move costs one read and one write, plus the read that follows; Close day costs one write ([page 20](20-daily-cycle-close-backup-and-check-in.md)). The 30-a-minute user limit covers the route.
- **Re-reading when the page is shown** is a read only, so it holds. It spends the shared Sheets reads (60 a minute for all users), so 08 or 09 should skip it when the last read is a few seconds old.
- **The date window**, 1 day before to 2 after the server's UTC date, is needed for devices up to 14 hours ahead of UTC opening tomorrow.

## Gaps and required amendments

1. **A1. The server must check Close's color condition.** Pablo decided it (GQ-15: only red and yellow block). Color marks never change the revision, so a yellow set on another device passes the revision check and Close day blanks it. The server already holds column F under the lock: refuse with 409 when a Day cell is red or yellow. Pending writes stay a browser check. For 08's pages 02, 04 and 07, and 04's S009-AC09.
2. **A2. No atomicity claim.** Google documents none for `values.update`, while `spreadsheets.batchUpdate` is "applied together atomically" ([Sheets](https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets/batchUpdate)). The design survives a partial write: the guard refuses mismatched devices, and the next move rewrites the whole block. 08's page 04 should drop "a failed request changes none of them", and the hosted check of atomicity, which no test can force. Check `updatedRange` only: the labels keep it `A1:B10`. A one-request `batchUpdate` is the documented-atomic option, at the cost of looking up tab IDs.
3. **A3. Test dev with a tracker linked only on dev.** S009-AC14 has Pablo use "his own tracker" on dev. If production also links it, production's old code still opens a day by itself and writes only B1, and the two environments' locks don't see each other. 04 and 07 should name a copy, or Pablo accepts the mix.
4. **A4, 05's own, after acceptance.** [Page 17](17-sprint-006-tracker-sheet-design.md) gets the A1:B10 block, the ten labels at link, the History tab and the new date window. It stays unchanged during this align.

## Downstream

- **08:** A1 and A2, and the read-skip. **04:** A1 in AC09, A3 in AC14. **09:** the cycle route and the simulated tracker's block write and Close check. **11:** deploy the backend before Hosting, so no new page calls a missing route.
- **Later:** an Assistant bar for all users meets an owner-only `/api/chatkit`; check-in answers stored in rows 8 and below widen page 17's writes. Both come back to 05.

First-pass verdict, 9 December: CHANGE_REQUIRED.

## Correction round, 9 December

Pablo answered every open question in 00's chat, as 00 relays it. What changes here, with the design on [page 20](20-daily-cycle-close-backup-and-check-in.md):
- **A1 stays 05's decision:** Close day answers 409 `still_open` while a Day cell is red or yellow.
- **Close keeps a backup** (reversing DCY-CLEAR-NO-SNAPSHOT): a dated tab in the same tracker, later replaced by one History tab (below), created with the reset and the day's end in one atomic `spreadsheets.batchUpdate`. A separate file is impossible as the server, because service accounts own no files. No new scope is needed. A2 now applies only to the other moves.
- **The check-in** goes in rows 8 to 10 of the LifeBuckets tab, and is copied into the backup at Close. **"Close is close"**: `open` refuses a date on or before the last closed day.
- **A3 is resolved:** Pablo links a dev copy on dev. A4 grows to cover the backup tabs and rows 8 to 10.
- **Done in 08.** On 9 December 08 applied A1, A2, the one-request backup, rows 8 to 10 and the reopen refusal, `already_closed`. 05 checked UI model pages 02 to 09 (page 04 `c88eaf483ef5`, page 07 `19bc77bcfb4f`).
- **Still required.** 07's S009-AC09 (`fa2903636eec`) still says "first … then" and leaves the backup's form open: it should name a dated tab, made in the same request as the reset, and the server's `still_open`. AC16 should point to rows 8 to 10. 04 rewords S006-AC01's allowance to add one backup tab per Close. 06 checks page 20's three risks.

Correction-round verdict: CHANGE_REQUIRED.

## Final, 9 December: a History tab replaces the dated tab

- **Pablo changed the backup** in 08's chat, after first accepting a tab: "I AM NOT SURE I WANT TO SEE A SPREADSEET WITH 365 Tabs", then "Yes, History tab". [Page 20](20-daily-cycle-close-backup-and-check-in.md) now appends each closed day to one History tab, in the same atomic request as the reset; `still_open` and `already_closed` stay.
- **Pablo then kept his existing History tab**, widened to 18 columns, with its 15-column header fixed rather than the tab renamed. He also had a day left open at the update ended silently: "let start the next day from scratch clean".
- **05's decisions** ([page 20](20-daily-cycle-close-backup-and-check-in.md)):
  - History has 18 columns. Close reads its rows 1 and 2, widens a narrow grid in the same request, and always appends rows. The names for Daily G, H and J to M come from each user's Daily, and only the fixed header cells must match. Reading row 2 is enough, because nothing below row 1 is ever overwritten.
  - The switchover happens at the first Open, never on a read. The old day goes to History with no check-in row, because no request blanks Day cells without History. If that day is today, Last closed day stays as it was.
- **Agreed:** 04's page 16 (`6d886d3d911e`, AC12, AC17, AC20) and 08's UI model page 03 (`7e054656afef`), as 05 checked. 07's page 25 (`e8aeb98d2842`) defers to 04's criteria.
- **For 06, not alignment:** page 20's four risks. A4, page 17's update, follows acceptance.

Verdict: ALIGNED
