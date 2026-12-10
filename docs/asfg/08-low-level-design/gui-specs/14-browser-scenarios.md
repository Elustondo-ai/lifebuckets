# Browser scenarios for the daily-cycle screens: fixtures and coverage

04's criteria say what the screens must do, and 09 needs concrete browser tests to prove it. This page gives the fixture trackers and maps each criterion to its scenarios. The scenarios, numbered GS-01 onward, are on [page 15](15-scenarios-marks.md) (marks and the queue) and [page 16](16-scenarios-screens.md) (what each screen shows). The UI model's DC scenarios cover the server.

**Status.** Updated on 10 December 2026 for v2.1, on Pablo's choices of that day ([v2 page 06](v2/06-decisions.md)). Sprint 009 built the earlier version from 04's [page 16](../../04-benchmarks-and-eval-strategy/16-daily-cycle-criteria.md); Git keeps it, last at `d237d84`. This is a GUI Specs proposal: not reviewed, and no v2.1 test exists. 04 gave v2.1's criteria, S010-AC21 to AC33, on its [page 17](../../04-benchmarks-and-eval-strategy/17-daily-cycle-v2.1-criteria.md); AC01 to AC20 stand as Sprint 009 stored them.

```mermaid
flowchart LR
    a6["AC06, AC27, AC30<br/>tap-to-step, palette, 44 px"] --> g1["GS-01 to GS-07, GS-28"]
    a32["AC08, AC21, AC23, AC24, AC32<br/>what each screen lists"] --> g2["GS-08 to GS-14"]
    q["AC27, AC28, AC29<br/>the queue and Close's wait"] --> g3["GS-15 to GS-19"]
    v["AC21 to AC26, AC31<br/>v2.1 screens"] --> g4["GS-20 to GS-27, GS-29"]
```

*Figure: Which scenarios prove which of 04's criteria.*

## Fixtures

Daily rows use today's 13-column header through `setTabs`. Values: 2 blue, 1 green, 0 or blank white, −1 yellow, −2 red, `x` unknown. LifeBuckets rows follow [UI model page 03](../ui-model/03-tracker-layout.md).

| Fixture | Daily rows, in sheet order (Item ID, name: Status, Day) | LifeBuckets |
| --- | --- | --- |
| F-BASE | A A-Life · A1 Mind: −2, blank · A2 Body: −1, blank · A21 Fasting, under Body: 1, blank · B B-Things · B1 Mastercard: 0, blank · B2 EmployInsurance: −2, blank, Current Focus "Fill the report" | – |
| F-NEW | F-BASE | No day open; Last closed day yesterday |
| F-PLAN | F-BASE | Open day today, phase `plan` |
| F-MARKS | F-PLAN, but A1's Day 2 (blue) and B1's Status `x` (unknown) | As F-PLAN |
| F-FOUR | F-BASE, but Day: A1 −2, A2 −1, A21 1, B1 2, B2 blank; A1's Current Focus "Call the bank" | Open day today, phase `do` |
| F-RED30 | R R-Red with buckets R01 to R30, Status −2; S S-Other with S01 to S05, Status 1; every Day blank | Open day today, phase `feel` |
| F-V21 | v2.1's example A-Life, names stored as DEV stores them ("A-Life", "A1-Mind"): A0 to A8 with Status −1, −2, −1, −1, −1, −1, −1, −1, 0; A21 Fasting −1, A22 Walk 1, A23 Yoga 1 under A2; A31 Lelia −2, A34 Family −1 under A3; every Day blank | Open day today, phase `plan` |
| F-V21P | F-V21 with today's plan, Day: A0 1, A1 −1, A3 −1, A4 1, A21 −1, A22 1, A34 1 | As F-V21 |

**Setup for every scenario:** viewport 375 × 812, the simulated Google, and a signed-in fixture account. The device isn't marked trusted, except where a scenario says "trusted". "Today" is the real UTC date. The browser runs in UTC, with its clock fixed at that day's 12:00 by `page.clock`, as `e2e/tracker/tracker.spec.ts` does. "Writes" lists the changes inside the simulated tracker's batch requests, and "requests" counts every call to the server. The simulated tracker needs 05's batch route ([05 page 21](../../05-high-level-design-and-architecture/21-background-save-timing-and-retries.md)).
**Test hooks**, as in Sprint 009: every lucket row carries `.lucket-row` and `data-code`; category rows carry `.category-row`. v2.1 adds `.sync-chip` with `data-state` (`saved`, `waiting`, `syncing`, `offline`, `paused`), and `data-waiting` on a mark in the queue.

## Criteria and scenarios

| Criterion, 04's page 19 (SPRINT-010) | Covers | Scenarios |
| --- | --- | --- |
| S010-AC06, with AC27 replacing its confirm-first clause | Tap-to-step, the palette, 44 px | GS-01 to GS-07 |
| S010-AC08 | Do | GS-12, GS-13 |
| S010-AC21 | Awareness first, its drill-down, Undo opening | GS-08, GS-11, GS-29 |
| S010-AC22 | Four sliders and the note | GS-08, GS-20 |
| S010-AC23 | The overview and A to G, words, "n of m planned", the key | GS-08, GS-09, GS-24, GS-25 |
| S010-AC24, AC25 | Detailed thinking; workspaces | GS-10, GS-22, GS-23; GS-21 |
| S010-AC26 | Phase events, steps in the address, Return | GS-21, GS-22 |
| S010-AC27, AC28, AC29 | The queue, retries, Paused, conflicts; Close's wait | GS-01, GS-04, GS-15 to GS-18; GS-19 |
| S010-AC30, AC31, AC32 | The blue circle; the bar and the assistant; what each screen lists | GS-28; GS-26, GS-27; GS-14 |
| S010-AC33 | Pablo's check on dev | None: Pablo's walk-through, which 11 records |

**Wording for 04 to align.** AC29 says Close reads the tracker again; the UI model uses the fresh rows the batch answer carries, to the same effect. AC21 hides Undo opening once a Day cell is colored; the UI model also hides it once a reflection is kept, and GS-29 tests the colored case.
