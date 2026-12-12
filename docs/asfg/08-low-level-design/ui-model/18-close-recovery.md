# Close day: the close record and recovery

One logical close must give one accepted copy and one reset, even after a double tap, a lost response, or a retry from another device. A durable close record makes that possible: every attempt reads it first and resumes from its state. This page lists what the user sees in each recovery case. The steps are on [page 17](17-close-with-a-copy.md), and 05's [page 27](../../05-high-level-design-and-architecture/27-sprint-012-close-into-a-copy.md) designs the record.

**Status.** ASFG-08's UI Model proposal of 11 December 2026 for SPRINT-012, on Pablo's D2 and D3 of 11 December (07's [page 40](../../07-planning/40-sprint-012-decisions-and-scope.md)) and the recovery cases of his brief's R3. Aligned the same day with 05's page 27. Updated on 12 December for the Drive architecture Pablo confirmed that day ([page 23](23-drive-access-events.md)): an ended grant puts the member under "Drive needs approval"; and, under the full `drive` scope, tag searches stay inside the root folder. Under Pablo's rule on consequential operations, a failed copy is kept and marked, never trashed ([page 25](25-authorized-users-and-consequential-operations.md)). Sprint 010 built the earlier version, last at `7a338b8`, where one Sheets request either closed the day or changed nothing. Not reviewed; not built.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Started: lease taken
    Started --> Copied: files.copy, tagged
    Copied --> Verified: the copy's cells match
    Verified --> Reset: recheck passes, one batchUpdate
    Reset --> Done
    Copied --> Started: mismatch, copy kept and marked
    Verified --> Started: tracker changed, copy kept and marked
```

*Figure: The close record's states, as 05's page 27 draws them. A retry resumes from the recorded state, and a done record answers again with the same result.*

## The record

It lives in Firestore, keyed by the `regId`, the tracker's file ID and the day. It holds the state, the copy's file ID, the source fingerprint and a lease time, and it survives a restart and the overlap of a deploy. A request from another device, or a re-sent one, finds the same record. It never starts a second copy while the record holds one.

## Recovery cases

| Case | What the server does | What the user sees |
| --- | --- | --- |
| Double tap, or a lost response | Continues from the recorded state; `done` returns the stored result. A copy made before the loss is found by its tag, searched only inside the root, never copied twice | One `closed` screen, with one copy |
| Another device closes at the same moment | The live lease answers 409 `close_in_progress` | "Your day is being closed on another device." The page reads again |
| Copy fails, or Google access ended | Keeps the day open and intact, and never appends a History row. It answers 502 `copy_failed`, which is safe to retry, or 403 `grant_ended` | `copy-failed`: "Your day is still open. The copy couldn't be saved." with Try again, or, for `grant_ended`, "Drive needs approval" with Reconnect ([page 23](23-drive-access-events.md)) |
| Copy made, reset failed | Rechecks the source fingerprint, then resets | "Your copy is saved. Finishing Close day…" |
| The copy does not match | Keeps the copy with the prefix "(not verified) ", lists it on the record, keeps the day open, and answers 502 `copy_failed` | As `copy-failed`, naming the kept copy |
| Someone edited during the close | Keeps and marks the copy the same way, and starts once more. A second change answers 409 `changed_during_close` | `changed-during-close`: "Your tracker changed while closing, so nothing was reset. Review it and close again." |

## What holds in every case

- The day stays open, and nothing is reset, until a copy is verified and the source rechecked. If the server cannot tell which state holds, it does not reset.
- Nothing is trashed or deleted: a copy that failed is kept and marked, and the screen names it. A retry makes a new copy and never adopts a marked one. The Drive code has no path for deletion or trash (05's page 30).
- The History tab is never written as a fallback.

## The risk that remains

Sheets has no compare-and-set. The recheck and the reset happen under the server's lock, which stops LifeBuckets' own writes but not a person editing in Google Sheets at that moment. An edit to a day cell landing between the recheck and the reset can be cleared without being in the copy. The reset writes only the day's cells, so other edits survive. The window lasts one request; whether a screen mentions it is GUI Specs' call.
