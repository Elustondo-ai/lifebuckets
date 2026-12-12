# Daily cycle model: criteria, use cases and Pablo's answers

The daily cycle changed how a day opens and closes, and v2.1 changes how changes are saved and what Feel asks. 04 owns the acceptance criteria and 03 the use cases. This page maps 04's v2.1 criteria to the model's pages and scenarios, proposes the use case changes to 03, and ends with Pablo's answers and what is still open.

**Status.** ASFG-08's UI Model proposal of 8 December 2026, updated on 9 December for Pablo's answers. Updated on 10 December for v2.1, on Pablo's seven choices of that day ([decisions](../gui-specs/v2/06-decisions.md)), and for 04's S010-AC21 to AC33 on its [page 17](../../04-benchmarks-and-eval-strategy/17-daily-cycle-v2.1-criteria.md). Sprint 009 built the version before, last at `d237d84`; SPRINT-009 keeps AC01 to AC20 as stored. Updated on 11 December for SPRINT-012, on Pablo's D1 to D8 of that day (07's [page 40](../../07-planning/40-sprint-012-decisions-and-scope.md)): where its criteria will sit, aligned with 05's pages 24 to 27, and Pablo's answers of that day. Sprint 010 built the earlier version, last at `7a338b8`. Not reviewed.

```mermaid
flowchart LR
    subgraph now["Sprint 009: a tap waits"]
        n1["Tap"] --> n2["POST /status,<br/>then GET"] --> n3["The screen changes"]
    end
    subgraph v21["v2.1: a tap shows at once"]
        p1["Tap"] --> p2["The screen changes,<br/>with a dot"] --> p3["Queue on the device"] --> p4["One batch:<br/>saved, or Not saved"]
    end
```

*Figure: The largest change for the criteria. Phase events still wait for the tracker, as in Sprint 009.*

## SPRINT-010's v2.1 criteria, and where the model has them

| Criterion | What it covers | Model page | Scenarios |
| --- | --- | --- | --- |
| AC21, AC22 | Awareness first, then the four optional sliders and the note | [01](01-phases-states-and-events.md), [03](03-tracker-layout.md) | DC-20, DC-23 |
| AC23, AC24 | A to G with the square, and detailed thinking with reflections that write no color | [02](02-transitions-and-back.md), [03](03-tracker-layout.md) | DC-30 |
| AC25, AC26 | One workspace per bucket; phase events, steps, views and Return | [01](01-phases-states-and-events.md), [06](06-what-opens-on-load.md) | DC-24 |
| AC27, AC28 | The queue, batches, retries, the 60 s wait and conflicts | [05](05-devices-and-offline.md), [07](07-api-proposal.md) | DC-25, DC-26, DC-28, DC-29 |
| AC29 | Close sends the queue, reads again, then checks | [02](02-transitions-and-back.md) | DC-27 |
| AC30 to AC32 | A blue circle; the assistant; what each phase lists, with the tree only as a view | [01](01-phases-states-and-events.md), [02](02-transitions-and-back.md) | DC-23, DC-24 |
| AC13 | The suites run DC-01 to DC-31 | [08](08-test-scenarios.md) | All |

One difference for 04: refusing Undo opening once a reflection is kept, which 05 confirmed (DC-11), has no criterion yet.

## SPRINT-012, for 04

04's SPRINT-012 criteria are S012-AC01 to AC18, on its [page 20](../../04-benchmarks-and-eval-strategy/20-sprint-012-criteria.md), uncommitted. The model has them here:

| Criteria, and what they cover | Model page | Scenarios |
| --- | --- | --- |
| AC01: Register and Log in, the registration ID | [14](14-registration-states.md), [22](22-accounts-api-proposal.md) | DC-32 to DC-35 |
| AC02 and AC07: the local store and the local close, replacing S010-AC11's device rules (D4) | [15](15-local-storage.md) | DC-36 to DC-38 |
| AC03, AC04 and AC08: consent, connecting a folder, the snapshot upload (D6), and what the server may touch | [16](16-connecting-a-folder.md) | DC-39 to DC-42 |
| AC05, AC06 and AC12: the copy at close, its recovery and the queue first, replacing S010-AC14, AC17 and AC20 | [17](17-close-with-a-copy.md), [18](18-close-recovery.md) | DC-43 to DC-46 |
| AC13: Close account (D7), with the revoke | [19](19-closing-an-account.md) | DC-47 |
| AC09 to AC11: Not today, Do and the counts, replacing S010-AC08, AC09, AC24 and AC29 (D5) | [20](20-not-today-outcomes.md) | DC-48 to DC-50 |
| AC18: an existing document in the root, found, read and changed, and refused outside it | [24](24-existing-files-in-the-root.md), [23](23-drive-access-events.md) | DC-57, DC-59, DC-60 |
| AC14 to AC17: the 20-square regression, the suites, the dev walkthrough and the release; Drive access ([23](23-drive-access-events.md), DC-54 to DC-56); the assistant in local mode (D8) | [15](15-local-storage.md), [21](21-sprint-012-test-scenarios.md) | DC-51, and all |

## For 03

UC-07 and UC-08 stay as Sprint 009 has them. SC-07's device that is behind gets 409 for events, and for marks and reflections the tracker wins, with "Not saved". UC-09, changes made offline, comes back for marks and reflections on trusted devices. New use cases: notice what needs attention (Awareness), open a bucket for a look and return, and reflect on a bucket.

## Pablo's answers

- **Sprint 009, 8 and 9 December.** Back from Feel undoes the opening while the day has no marks. A day planned ahead resumes where it was left. A day open at the switchover closes silently. An older open day passes the same Close checks. Close day is final, and keeps the day in History. The check-in is saved in the tracker.
- **SPRINT-012, 11 December** (07's page 40): own My Drive with `drive.file` (D2); a folder for every linked user at their next close (D3); always keep local work (D4); Not today is white (D5); upload everything (D6); download and guidance at closure (D7); AI owner-only (D8). Also confirmed that day: green at Close gets its own count, "under control", and does not block; a local-only account's browser copy is deleted after the download offer and both confirmations ("Delete after download"); uploaded snapshots stay in the browser ("Keep in browser too"); closing an account revokes the app's Google grant ("Yes, revoke"); and a browser without the local data explains only ("Explain only").
- **v2.1, 10 December**, the recommendation each time: (1) planning keeps the square, with no Concern or Act; (2) only Done for today writes blue; (3) marks queue on trusted devices, and phase events stay online; (4) Awareness is Feel's first step; (5) four optional sliders; (6) a blue circle is the best condition, never done; (7) the bottom bar, with read-only help for now. Added the same day: "Yes, queue offline" on trusted devices; the assistant reads the whole screen, the check-in included on Feel, and keeps nothing; and the sync chip shows at the top of every screen while changes wait, with their count.

## Still open

- **With Pablo: the release order.** If v2.1 reaches production before SPRINT-012, its first close on his real tracker still needs the History tab renamed once (05's page 22). D3 retires that write once SPRINT-012 is there.
- **12 December:** Pablo confirmed the Drive architecture of an external review: Connect Google Drive as its own step; Disconnect Google, Sign out and Close account kept apart; and "Drive needs approval" ([page 23](23-drive-access-events.md)).
- **12 December, scope:** the personal version uses the full `drive` scope, with LifeBuckets kept inside the user's root folder by its own rule ("i agree with gpt general direccion"); [page 23](23-drive-access-events.md) lists what it changes. Also confirmed: a first deployment for authorized personal users only, and no consequential operation without explicit authorization or silently ([page 25](25-authorized-users-and-consequential-operations.md)); then "Anyone locally": anyone may register and work locally, and only Connect Google Drive checks the allowlist.
- **Settled by 05:** 11's migration covers only linked users on the allowlist; one removed later gets `not_invited` at D3's step, with the day kept open ([page 25](25-authorized-users-and-consequential-operations.md)).
- **Proposed by 08:** the moved local tracker stays in the browser as an inactive copy, as snapshots do ([page 16](16-connecting-a-folder.md)).
- **For 06 on the dev copy:** Sprint 009's checks still apply, plus timing a 25-change batch under the lock.
