# SC-07 Close the day while another device is behind (proposed)

The owner will eventually want to finish a day on purpose, keep a record of it, and move on to the next date. They also use more than one device, and a device that was offline must not quietly rewrite a day it missed.
Illustrates the proposed [UC-08 Close the day](02-use-cases.md) and [UC-09 Send local changes to the server](02-use-cases.md) in the [system model](01-system-model.md). **Status: not built.** This page keeps the documented intent and the questions that block it. **Answered on 9 December 2026:** under the proposed daily cycle, a device that is behind is refused with 409 and shows the tracker's phase, and nothing is queued offline, so UC-09 retires. Close day keeps the day in the tracker's History tab in the same request that resets the Day column, and a closed day can't be reopened ([03's daily-cycle review](17-daily-cycle-alignment-review.md)).

```mermaid
sequenceDiagram
    accTitle: Concept storyboard of a stale device reconnecting after a day was closed
    accDescr: Device A records an action for September 9 while offline. Device B closes September 9 and the open day becomes September 10. When A reconnects, its action keeps its September 9 date, does not overwrite September 10, and the owner sees an explicit outcome.
    participant A as Device A (offline)
    participant S as Server (destination undecided)
    participant B as Device B
    Note over A,B: Concept only. Not implemented. Policy undecided (OD-03, OD-04, OD-05)
    Note over A: Records an action for Sep 9, kept as pending
    B->>S: Owner closes Sep 9 deliberately
    S-->>B: Sep 9 kept in history, open day now Sep 10
    A->>S: Reconnect and send the Sep 9 action
    S-->>A: Kept as Sep 9 or rejected, never relabeled Sep 10
    Note over A: Shows the outcome: acknowledged, or failed with a next step
```

*Concept storyboard drawn from the documented intent. It is not a capture of any interface, and no interface design exists yet.*

## Setting

- **Actors:** the owner, on two devices; a server, which may be Cloud Firestore or the Google Sheet named in the backlog (`docs/07-planning/backlog.md`).
- **Trigger:** the owner decides to close the open day. Where they do this is undecided (OD-03); the requirements forbid an unreviewed close-day control in the header.
- **Preconditions:** changes can reach the server (UC-09), and a close-day and conflict policy has been approved.

## Intended flow, as documented

1. On device B the owner closes September 9. Its colors are kept as history, and the next open day is chosen without generating the skipped days (OD-04).
2. Device A recorded an action for September 9 while offline. The change survives a reload and stays marked as pending.
3. Device A reconnects. Its action keeps the September 9 date and cannot overwrite the action recorded for September 10.
4. Device A shows acknowledgement only once the server confirms it. A rejection appears as a failure with a next step, never as "synchronized".

## What happens today

No day can be closed, and no change reaches the server. The open day moves only when the stored record is edited ([SC-03](05-scenario-open-day-stays-put.md)). Local colors stay in one browser and are erased at sign-out ([SC-05](07-scenario-sign-out-and-clear.md)).

## Observable outcome required

Nothing is silently relabeled, nothing is silently overwritten, and each conflict ends in a visible result under the approved policy. An explicit rejection or conflict report counts as success. Quietly changing the date does not.

## Open questions

- Where does the owner close a day, and what does closing record: snapshots, reset, carry-forward (OD-03)?
- What is the next date after a gap (OD-04)? How is history stored, and how are conflicts between devices resolved (OD-05)?
- Is sending changes automatic or the owner's decision, and is the destination Firestore or a Google Sheet?

Migrated from the stale-device scenario in `docs/08-low-level-design/acceptance/business-day.feature`, the LB-011 scenario in `docs/08-low-level-design/acceptance/offline-and-ownership.feature`, and increments 4 and 5 of the roadmap (`docs/07-planning/roadmap.md`). Paths to old documents refer to commit `5737a9b`.
