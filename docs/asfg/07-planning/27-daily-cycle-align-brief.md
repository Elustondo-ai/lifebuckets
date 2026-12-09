# Daily-cycle align brief: what 02, 03, 04 and 05 review

This is the one brief that 02 Purpose, 03 Use Cases, 04 Benchmarks and 05 Architecture each receive for the sprint align of the daily-cycle redesign. In it, a LifeBuckets day moves through New day, Feel, Plan, Do and Close, and is stored in the user's own tracker. This page holds the snapshot and the material commitments. [Part 2](28-daily-cycle-align-direction-and-questions.md) holds Pablo's direction, the constraints and each stage's questions, and the exact sources with their hashes are on [page 29](29-daily-cycle-align-sources-08.md) and [page 30](30-daily-cycle-align-sources-other.md).
**Status.** Written by ASFG-07 on 8 December 2026 (UTC 9 December) at 00 Governance's request, for independent first passes. It assesses a proposal and changes no sprint.

## Bound snapshot, observed 2026-12-09T02:20:25Z

- **Proposal:** Planning's [page 24](24-daily-cycle-sprint-proposal.md), SHA-256 `0dcf33000e8641ee0a50ca3bb4134adf621a11feba72aa7c3e89568d719eb2a4`, with its [criteria](25-daily-cycle-sprint-criteria.md) (`8eb8923880ea…`) and [open items](26-daily-cycle-sprint-open-items.md) (`dbd8b5584ee7…`). All three are uncommitted. Status: proposed, not active, numbered SPRINT-009 as a placeholder.
- **Active sprint, unaffected:** `SPRINT-008`, push-to-deploy, 1 scope path and 5 criteria. `.asfg/sprint.json` SHA-256 `31e780b71711305ebe3e61f66ea8a46bf365b3768c484ee0aedf8602308f357d`, uncommitted, as `sprint status --json` reports it.
- **Git:** branch `codex/sprint-008-push-to-deploy` at `f21ce921dc78581186df5ed6194f1f69126011f5`. 08's daily-cycle pages, the proposal and this brief are uncommitted in that worktree. The code read for the proposal is unmodified at that revision.
- **Definition:** an objective, 39 exact scope paths in tasks T1 to T4 (Planning's derivation, which 08 has yet to confirm), and 15 draft criteria, S009-AC01 to AC15. These replace S006-AC06 and AC07 and change AC08, AC09, AC12 and AC19.

## Material commitments

```mermaid
flowchart TB
    obj["Objective: open each day with a tap and move it<br/>through Feel, Plan, Do and Close, stored in your tracker"]
    day["The day<br/>DCY-PHASES · DCY-OPEN-BY-TAP<br/>DCY-BACK-KEEPS · DCY-OLDER-DAY"]
    col["Colors and closing<br/>DCY-COLORS · DCY-TAP-STEP<br/>DCY-CLOSE-GATE · DCY-CLEAR-NO-SNAPSHOT"]
    dev["Every device<br/>DCY-REQUEST-ONLY · DCY-STALE-REFUSED<br/>DCY-OFFLINE · DCY-MIGRATION"]
    lim["Limits and delivery<br/>DCY-ASSISTANT-ANSWERS · DCY-DEFERRED<br/>DCY-SUITES · DCY-HOSTED · DCY-SCOPE"]
    obj --> day & col & dev & lim
```

*Figure: The 17 commitment IDs, grouped by what they protect. Each first-pass report cites these IDs.*

| ID | Commitment | Proposed in | Criteria |
| --- | --- | --- | --- |
| DCY-PHASES | A day moves through New day, Feel, Plan, Do and Close. The open day and its phase live in rows 1 to 7 of the tracker's LifeBuckets tab | 24; UI model 01 to 03 | AC02, AC05 |
| DCY-OPEN-BY-TAP | No day opens by itself. A day opens only from the user's tap, at Feel, including tomorrow from Closed | 29 rule 2; UI model 06 | AC01, AC10 |
| DCY-BACK-KEEPS | Going back changes no Daily cell. Leaving Feel cancels the day only while no Day cell holds a color | UI model 02 | AC03 |
| DCY-OLDER-DAY | An older open day must be closed before today opens, and missed days are not created | UI model 06; GUI 04 | AC05 |
| DCY-COLORS | White is not planned; red, yellow and green are planned and still open; blue is done | 29 question 2 | AC07 to AC09 |
| DCY-TAP-STEP | A tap steps white, yellow, green, blue, and red to yellow. Red comes only from the palette, which opens on a long press. Status circles step too. Every mark has a 44 px tap area | GUI 02; GQ-03, GQ-12 to GQ-14 | AC06 |
| DCY-CLOSE-GATE | Close day only from Close, with no red or yellow Day cell, no unsaved write and a matching fresh read. Not today writes green. No browser confirmation | GUI 09; GQ-06, GQ-07, GQ-15 | AC09 |
| DCY-CLEAR-NO-SNAPSHOT | Close day blanks the Day column and keeps no snapshot. A failed clear leaves the day open | S006-AC07; UI model 04 | AC09 |
| DCY-REQUEST-ONLY | Screens only send requests. A screen changes only after the tracker's answer is read back | UI model 10 | AC04, AC06 |
| DCY-STALE-REFUSED | A move from a device that is behind writes nothing and answers 409. Nothing merges or queues | UI model 05 | AC04, AC11 |
| DCY-OFFLINE | A trusted device's saved copy includes the phase. Offline is read-only, and nothing is queued | UI model 05 | AC11 |
| DCY-MIGRATION | An old A1:B1 tab reads correctly and upgrades on the first move. Unreadable cells are named, and the old day routes answer 410 | UI model 03, 07 | AC12 |
| DCY-ASSISTANT-ANSWERS | The Assistant bar only answers, and never moves a phase or changes a color. The proposal defers the bar and the Assistant's cards (decision D2) | GQ-11, GQ-17; 26 | None, deferred |
| DCY-DEFERRED | Not in this sprint: where check-in answers are kept (D1), commitments, time of day, a History snapshot, the sensible range | 24; 29 questions 1, 4 to 7 | None |
| DCY-SUITES | Every suite passes with a simulated Google and clock, and the journeys cover DC-01 to DC-19 | 25 | AC13 |
| DCY-HOSTED | Pablo checks on dev after the merge into `dev`. Production gets it only by merging `dev` into `main` | 25; SPRINT-008 | AC14, AC15 |
| DCY-SCOPE | The 39 exact paths on page 24, pending 08's task table | 24 | None |

Each first pass reads this brief and [part 2](28-daily-cycle-align-direction-and-questions.md), and ends with one verdict: `ALIGNED`, `CHANGE_REQUIRED`, `NEEDS_DECISION` or `MISSING_EVIDENCE`.
