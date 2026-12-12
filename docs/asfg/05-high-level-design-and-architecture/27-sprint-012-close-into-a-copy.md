# SPRINT-012: Close day into a verified copy

Under D3, Close day no longer appends to the History tab. It saves a native copy of the whole spreadsheet into the member's History folder, checks the copy, and only then resets the day. This page designs that sequence and its close record. It also places D5's outcome cells, says what stays in memory, and lists what 06 must prove. The grant is on [page 24](24-sprint-012-user-owned-files.md), and the folder on [page 26](26-sprint-012-connecting-a-folder.md).

**Status.** ASFG-05's design for SPRINT-012, 11 December 2026, updated on 12 December for the full `drive` scope. Not reviewed; nothing is built. [Page 20](20-daily-cycle-close-backup-and-check-in.md) and [page 22](22-v2.1-check-in-and-reflections.md) stay the record of the History-tab close that Sprint 009 and Sprint 010 built.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Started: lease taken
    Started --> Copied: files.copy, tagged
    Copied --> Verified: copy's cells match
    Verified --> Reset: recheck passes, one batchUpdate
    Reset --> Done
    Copied --> Started: mismatch, copy kept and marked
    Verified --> Started: tracker changed, copy kept and marked
```

*Figure: A close record's states. A retry resumes from the recorded state, and a done record answers again with the same result.*

## The sequence

- **The close record**, keyed by regId, source file ID and day in `lifebuckets-links`, holds the state (started, copied, verified, reset or done), the copy's file ID, the source fingerprint and a lease time. A transaction creates it. Another request or instance meeting a live lease gets 409 `close_in_progress`.
- **Copy.** Under the sheet's lock, the server reads the cells LifeBuckets relies on: every tab title, Daily A1:M1000 and LifeBuckets A1:D1012. It fingerprints them, then calls Drive `files.copy` into the History folder. The copy is named as Pablo's brief shows, such as "2026-12-10 — LifeBuckets — 2026-12-11T19-54-43Z": the day, then the UTC close time. It is tagged in `appProperties` with the record's ID, so a lost answer is found by search and never copied twice.
- **Verify.** It reads the same ranges from the copy, after recalculation. They must give the same fingerprint. On a mismatch the copy is kept and marked, never trashed, under Pablo's 12 December rule. Its name gains the prefix "(not verified) ", its `appProperties` say so, and the close record lists it. The day stays open. A copy Drive refuses, or one that does not match, answers 502 `copy_failed`. A retry reconciles first, makes a new copy, and never adopts a marked one.
- **Recheck.** Still under the lock, it reads the tracker again. The fingerprint must still match, or a hand edit landed during the copy. In that case the copy is kept and marked the same way, and the close starts again once. A second failure answers 409 `changed_during_close`.
- **Reset.** Sprint 010's single atomic `batchUpdate`, minus the History append: it blanks Daily F2:F1000, writes the cycle block with the revision plus 1, and blanks A14:D1012. The rule becomes **no reset without a verified, rechecked copy**. The answer names the copy, so the Close screen can say where it went. A `close` from a `linked_no_folder` page that skipped D3's step answers 409 `folder_needed`.
- **The old tab's silent close.** Sprint 010's first `open` on an A1:B1 tab that still holds a day appended History rows. Under D3 it makes a copy the same way instead, with no `still_open` check and no check-in. It needs the folder first, so it too answers `folder_needed` until D3's step is done.

## Not today's cells (D5, with 08 and 07)

Column C of rows 14 to 1012 holds the outcome "Not today", and column D the Day cell's value before it, on the row keyed by Item ID beside the reflection. The read becomes `LifeBuckets!A1:D1012`. A single `outcome` change carries from and to (null or "not today"), plus the square shown, which the server checks. Any other Day change blanks C and D. Close counts from C, never from color. The day's copy keeps C and D. **Fallback only:** if the Drive path slips and linked users keep the History-tab close, History gains a column U "Outcome". Sprint 010's 20-column tab is then widened in place when A to T match and U1 is blank.

## What lives where

Membership, the grant, callback state, challenges and close records are Firestore documents changed in transactions, so they survive a restart and the overlap of a deploy. The per-sheet lock and the rate limiter stay in memory. Sheets has no compare-and-set, so ordinary changes rely on a single instance, as `scripts/chatkit/deploy.py` sets today with `--max-instances=1`. Running more than one instance needs a lease per tracker for every write; that is named here as a risk, not designed.

## Unverified: what Pablo's live test on dev should show

Pablo dropped the separate proof on 12 December: 09 implements the design with unit tests, and he tests the app live on dev. This list, with page 29's, is that test's acceptance evidence, and 04 holds it.

1. Consent to the restricted `drive` scope on dev, with its unverified-app screen, then a Sheet and a subfolder created in the chosen root, owned by the user. The root rule's 403 `outside_root` is LifeBuckets' own code, so 09's tests prove it, and the proof shows it once.
2. `files.copy` of the tracker keeps formatting, every tab, formulas and developer metadata, and its values match after recalculation.
3. Searching History by `appProperties` finds the first file on a retry, and discovery by parent finds a tracker the user made in the root.
4. Under `drive`: the folder browser lists My Drive folders, a shortcut's target can be read and checked, and the Docs API reads and appends to a Doc LifeBuckets neither made nor picked. A second identity is refused.
5. A copy, its verification and the reset finish well inside Cloud Run's request timeout for an 84-row tracker; otherwise the close returns early and the page polls the close record.
