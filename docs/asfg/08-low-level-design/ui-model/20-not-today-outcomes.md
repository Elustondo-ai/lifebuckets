# Daily choices: Not today as a recorded outcome

Pablo's D5, "not today is white", turns the Action square white and records the outcome apart from the color. So a white Not today is never confused with a square that was never planned. Done for today stays blue. This page gives the outcome's storage, the queue rule that keeps taps in order, and the counts that Do and Close share.

**Status.** ASFG-08's UI Model proposal of 11 December 2026 for SPRINT-012, on Pablo's D5 of 11 December (07's [page 40](../../07-planning/40-sprint-012-decisions-and-scope.md)) and his brief's R6. It follows the design 08 and 04 proposed and 05 confirmed, as 07's [page 41](../../07-planning/41-sprint-012-backlog.md) records, and 05's cells and change on its [page 27](../../05-high-level-design-and-architecture/27-sprint-012-close-into-a-copy.md). It replaces choice 2's "Not today writes green". Sprint 010 built the earlier version, last at `7a338b8`. 04 owns the criteria. Not reviewed; not built.

```mermaid
stateDiagram-v2
    direction LR
    state "Red, yellow or green" as open
    state "Blue: Done" as done
    state "White + Not today" as nt
    open --> done: Done for today
    open --> nt: Not today, keeps the color in D
    done --> nt: Not today
    nt --> open: Still to do today, D if red or yellow, else yellow
    done --> open: Still to do today
    nt --> done: Done for today, clears C and D
```

*Figure: One planned square's daily choices. Exactly one choice is selected, worked out from the square and its outcome, never from the last tap.*

## Storage

- **The change** is `{itemId, field: "outcome", from, to, day, openDay}`. `from` and `to` are null or "not today", and `day` is the square shown, which the server checks against the Day cell. It is saved when C already holds `to`, and refused as `changed` when C is not `from` or the Day cell is not `day`.
- **Not today** writes Day = white, C = "Not today" and D = the Day cell as read, on the item's LifeBuckets row beside the reflection in B ([page 03](03-tracker-layout.md)). Optional labels: C13 "Outcome" and D13 "Before".
- **Still to do today** writes Day = D when D is red or yellow, otherwise yellow, and blanks C and D. From Done it is a Day change: the color before Done while the queue still holds it, and yellow otherwise.
- **An outcome exists only while its square is white.** Any other change to that square clears C and D in the same write.
- The read becomes `LifeBuckets!A1:D1012`, and `GET /api/tracker` adds `outcomes`, keyed by Item ID, with `{outcome, previous}`. A row is freed only when B, C and D are all blank; clearing a reflection blanks only B. Close's reset blanks A14:D1012, and the day's copy keeps C and D.

## The choice shown

The selected choice is worked out from the square and its outcome: blue shows `done`, white with an outcome `not-today`, and red, yellow or green `still-to-do`. A white square without an outcome shows none. While a change waits, the newest choice shows, because the queue is laid over the tracker.

## The queue keeps tap order

Entries merge per cell, but only into the item's newest entry, and never across fields. Suppose an `outcome` entry is queued after a pending Day entry. A new Day tap then adds a third entry instead of merging into the first. A batch applies changes in queue order, each checked against the result of the one before (05). For example: Done (red to blue, pending), then Not today, then Done again. That sends three changes, and the square ends blue with C and D clear. A refused outcome reverts the square and its outcome together, with "Not saved".

## The counts, from C and never from color

| Count | Which planned squares |
| --- | --- |
| Planned | Every square that is not white, plus every white square with an outcome |
| Done | Blue |
| Under control | Green, its own count (Pablo, "Own count (Rec.)", 11 December) |
| Not today | White with C "Not today" |
| To resolve | Red or yellow. Close day stays disabled while any remains |

Each planned item counts once, and Do and Close use the same counts: for example "12 planned · 3 done · 2 under control · 7 not today · 0 to resolve". A blue Status circle beside a white square without an outcome is in no count. A Not today item leaves Do's list and shows a small "Not today" label elsewhere.

## Guards that change

- Close's `still_open` check passes a white square that has an outcome.
- Undo opening (T6) is refused with 409 `day_has_marks` while any outcome is kept, as it is for a colored square or a reflection.
- The assistant's ask route sends an item's outcome when the screen shows it (05).
