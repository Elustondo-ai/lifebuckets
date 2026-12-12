# Close day: a verified copy, then the reset

From SPRINT-012, Close day saves a native copy of the whole spreadsheet in the History folder, verifies it, and only then resets the live day. The History tab is never written again. In local mode, a snapshot in the browser takes the copy's place. [Page 18](18-close-recovery.md) covers the close record and every recovery case, and 05's [page 27](../../05-high-level-design-and-architecture/27-sprint-012-close-into-a-copy.md) designs the server side.

**Status.** ASFG-08's UI Model proposal of 11 December 2026 for SPRINT-012, on Pablo's D2, D3 and D5 of 11 December (07's [page 40](../../07-planning/40-sprint-012-decisions-and-scope.md)) and his brief's R3. Aligned the same day with 05's page 27. Sprint 010 built the earlier version, last at `7a338b8`, which appended a History row in one request. Not reviewed; not built.

```mermaid
flowchart LR
    r["resolving:<br/>every planned item<br/>has an outcome"] --> q["saving:<br/>the queue"] --> c["copying:<br/>record, fingerprint,<br/>files.copy"] --> v["verifying:<br/>the copy's cells"] --> x["resetting:<br/>recheck, then<br/>one write"] --> d["closed:<br/>where the<br/>copy went"]
    r -- "local mode" --> l["one IndexedDB transaction:<br/>snapshot, then reset"] --> dl["closed: saved<br/>in this browser"]
```

*Figure: The page's states for one tap on Close day. A linked close runs `saving` to `closed`; a stop before `resetting` leaves the day open and intact.*

## A linked close

1. **`resolving`.** Close's checks ([page 02](02-transitions-and-back.md)) still hold. Each planned item counts once, from its stored outcome, never from its color ([page 20](20-not-today-outcomes.md)), for example "12 planned · 3 done · 2 under control · 7 not today · 0 to resolve". Close day stays disabled while any item is left to resolve. Green is counted as under control and does not block (Pablo, 11 December).
2. **`saving`.** Every queued change is sent. A refused one stops the close and keeps its "Not saved" mark. The `close` event still carries the shown day, phase and revision, so a stale page gets 409 `changed`.
3. **`copying`.** A transaction creates the close record, keyed by the `regId`, the tracker's file ID and the day, and takes its lease. Under the sheet's lock, the server reads every tab title, Daily A1:M1000 and LifeBuckets A1:D1012, and fingerprints them. Drive `files.copy` then puts the whole Sheet into the History folder, tagged with the record's ID. The copy's name gives the day and the UTC close time, for example "2026-12-10 — LifeBuckets — 2026-12-11T19-54-43Z".
4. **`verifying`.** The same ranges, read from the copy after recalculation, must give the same fingerprint.
5. **`resetting`.** Still under the lock, the server reads the tracker again, and the fingerprint must still match. Then one atomic `batchUpdate` blanks Daily F2:F1000 and LifeBuckets A14:D1012, and writes the cycle block with the revision plus 1. Status circles, Current Focus, the hierarchy, the layout and every other tab stay as they are. The rule is **no reset without a verified, rechecked copy**.
6. **`closed`.** The answer names the copy. The screen says "Saved to History as 2026-12-10 — LifeBuckets — …", with Open in Google Sheets, and still offers to plan tomorrow.

The page shows "Saving a copy of your day…" while this runs. If the work does not fit in one request, the close answers early, and the page polls the close record (05's page 27; Pablo's dev walkthrough (S012-AC16) shows the timing).

## What changes from Sprint 010

- T8 no longer appends a History row. The History and History-Legacy tabs are never touched again, and Awareness, Close and Closed drop their History-tab wording.
- The copy keeps columns C and D of the LifeBuckets tab. 05's History column U is only a fallback, in case the Drive path slips.
- A linked user without a folder meets [page 16](16-connecting-a-folder.md)'s folder step first. Cancel leaves the day open.

## A local close

- **`resolving`** as above. There is no server to send to.
- **One IndexedDB transaction** stores the snapshot under an ID that is never reused, then resets the day. The snapshot holds the business day, the close time and the whole local tracker.
- **"storage full"** refuses the close with nothing reset. The page says why and offers the download.
- **`closed`** says "Saved in this browser" and never claims a Drive copy. One best-effort call then records the snapshot day and count on the membership, with no content ([page 15](15-local-storage.md)).
