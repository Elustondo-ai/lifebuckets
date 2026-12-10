# Daily-cycle sprint align, first pass: commitments and sources

This page supports 05's [first-pass review](18-daily-cycle-alignment-review.md) of the proposed daily-cycle sprint. It traces the brief's 17 commitment IDs through the architecture, and lists the sources read with their hashes, as observed on 9 December 2026 (UTC). Pablo's v2.1 choices of 10 December reverse two of them for color marks, and change two more; those rows say so.

```mermaid
flowchart LR
    ok["Holds: 9 IDs"]:::ok
    rev["Reversed by v2.1 for color marks:<br/>DCY-REQUEST-ONLY, DCY-OFFLINE<br/>(page 21)"]:::fix
    fix["Amended:<br/>DCY-CLOSE-GATE (A1),<br/>DCY-CLEAR-NO-SNAPSHOT<br/>(History tab, page 20)"]:::fix
    na["No architecture effect,<br/>or deferred: 4 IDs"]:::na
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef fix fill:#fef3c7,stroke:#b45309,color:#1f2937
    classDef na fill:#f3f4f6,stroke:#6b7280,color:#1f2937
```

*Figure: The 17 IDs by architectural finding, with v2.1's reversals of 10 December.*

## Commitments

| ID | Finding |
| --- | --- |
| DCY-PHASES | Holds: rows 1 to 10 of the server's own tab, one fixed block: the cycle in rows 1 to 7, the check-in in rows 8 to 10. v2.1 widens the block to rows 1 to 13, with four measures and a note in rows 8 to 12, and reflections below it ([page 22](22-v2.1-check-in-and-reflections.md)) |
| DCY-OPEN-BY-TAP | Holds: the server opens a day only on the `open` event; `/day/open`, which old pages call by themselves, answers 410 |
| DCY-BACK-KEEPS | Holds: the server refuses `cancel` with 409 `day_has_marks`, from the same read |
| DCY-OLDER-DAY | Holds: `open` requires no open day, checked under the lock |
| DCY-COLORS, DCY-TAP-STEP | No architecture effect: OD-01's numbers and the color route are unchanged; the stepping is the view's |
| DCY-CLOSE-GATE | Amended (A1): the server answers 409 `still_open` for red or yellow, now in 04's AC09 and 08's T8; the browser keeps the pending-write check |
| DCY-CLEAR-NO-SNAPSHOT | Reversed by Pablo on 9 December: the day appended to one History tab, then the reset and day end, in one atomic request ([page 20](20-daily-cycle-close-backup-and-check-in.md)) |
| DCY-REQUEST-ONLY | Sprint 009: holds, matching today's store, filled only from `GET /api/tracker`. **v2.1 reverses it for color marks and reflection text**, as Pablo chose on 10 December: they show at once and save in batches, and each batch ends in a fresh read. Cycle moves still wait for the server ([page 21](21-background-save-timing-and-retries.md)) |
| DCY-STALE-REFUSED | Holds within one environment; dev uses its own copy (A3 resolved) |
| DCY-OFFLINE | Sprint 009: holds; the trusted saved copy gains the cycle and nothing is queued. **v2.1 reverses it for color marks**: on a trusted device they queue with the saved copy and are sent when the connection returns. Cycle moves stay online (page 21) |
| DCY-MIGRATION | Holds: reads never write; the first move upgrades; 410 for old routes |
| DCY-ASSISTANT-ANSWERS | Deferred; an answering bar triggers no page 17 revisit, but it needs an owner-only answer for other users. v2.1 ends the deferral and keeps the rule: the bar only answers. Pablo's "Whole screen" choice of 10 December lets the model see what the screen shows, which reverses S006-AC11 and S009-AC16, not this ID ([page 23](23-v2.1-assistant-route.md)) |
| DCY-DEFERRED | The check-in is no longer deferred: rows 8 to 10 of the LifeBuckets tab (page 20). The rest stays deferred |
| DCY-SUITES | Holds if the simulated tracker models the block write and A1's check |
| DCY-HOSTED | A3 resolved: Pablo links a dev copy on dev, as 00 relays from 11 |
| DCY-SCOPE | Holds for architecture: `server/tracker.py`, `server/app.py`, tests and companions are in; `firebase.json` rightly unchanged |

## Sources read

| Source | Sections | SHA-256 starts |
| --- | --- | --- |
| 07 pages 24 and 25 | Scope T1 to T4; S009-AC04, AC09 to AC12, AC14 | `0dcf33000e86`, `8eb8923880ea` |
| 08 UI model 02, 03, 04 | Transitions and guards; layout and migration; the write | `470981bc7c77`, `0d1c14e4b8b1`, `e92ef1106194` |
| 08 UI model 05, 07, 10 | Devices and offline; API; MVC | `17742d5eb01c`, `f158911fb830`, `382e446420bb` |
| 08 page 29 | Rule 2; question 5 | `a4e80a028558` |
| 05 page 17 | Containment and writes | `57fae951b67b` |
| Code at `f21ce92` | `server/tracker.py` (`guarded`, `RateLimiter`, `set_color`, `open_day`, `close_day`), `vite.config.ts`, `e2e/serve.mjs` | unchanged at `c27b671` |
| Sprint 007 closeout, `.asfg/sprint-closeouts/4398c6f4-….json` at `54cf166` | S007-AC01: dev is a separate project and service account | `bce4b25b8985` |
| Google Sheets reference | `values.update`, `spreadsheets.batchUpdate`, `ValueRange`, `UpdateValuesResponse`, read 9 December | — |
| Correction round, 9 December | 07 pages 25 and 26; 08 page 29 and GUI spec 06, all changed since the snapshot | `fa2903636eec`, `b1ebc5e17c6c`, `8267c18dff67`, `b7f63e6cbff1` |
| Google, correction round | Drive errors (service accounts own no files), `files.copy`, `DuplicateSheetRequest`, Drive file limits | — |
| v2.1, 10 December | 08's decisions page; UI model pages 07 and 13 | `bc27f19f1e3e`; `a2c513f7b2d3`, `81da8485ca5d` |
