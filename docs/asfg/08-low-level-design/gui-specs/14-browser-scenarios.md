# Browser scenarios for the daily-cycle screens: fixtures and coverage

04's criteria S009-AC06, AC07, AC08 and AC18 say what the screens must do; 09 needs concrete browser tests to prove it. This page gives the fixture trackers and maps each criterion to its scenarios. The scenarios themselves, numbered GS-01 onward, are on [page 15](15-scenarios-marks.md) (tapping marks) and [page 16](16-scenarios-screens.md) (what each screen lists). The UI model's DC scenarios cover the server.

**Status.** GUI Specs proposal, ASFG-08, 9 December 2026, from 04's [page 16](../../04-benchmarks-and-eval-strategy/16-daily-cycle-criteria.md), whose test methods they follow word for word where those are specific. Not reviewed; no test exists yet.

```mermaid
flowchart LR
    a6["S009-AC06<br/>tap-to-step, palette, 44 px"] --> g1["GS-01 to GS-07"]
    a7["S009-AC07<br/>Plan's tree and counter,<br/>Feel's red list"] --> g2["GS-08 to GS-11"]
    a8["S009-AC08<br/>Do"] --> g3["GS-12, GS-13"]
    a18["S009-AC18<br/>the map only in Plan"] --> g4["GS-14"]
```

*Figure: Which scenarios prove which criterion.*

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

**Setup for every scenario:** viewport 375 × 812, the simulated Google, a signed-in fixture account and a device not marked trusted. "Today" is the real UTC date, because the test server has no clock hook and `open` accepts only 1 day before to 2 days after it. The browser runs in UTC with its clock fixed at that day's 12:00 by `page.clock.setFixedTime`, as `e2e/tracker/tracker.spec.ts` does. Fixture dates, today and yesterday, are relative to it. "Writes" means the simulated tracker's record of cell writes.
**Test hooks:** every lucket row on any screen carries the class `lucket-row` and `data-code` with its Item ID, as today's map rows do; tests count luckets with `.lucket-row[data-code]`. Category rows carry `.category-row`, and also `data-code`, so `[data-code]` alone counts both.

## Gaps with 04's wording, settled on 9 December

04 proposed how to settle each gap and changed its own wording; these pages follow.
1. **Unknown values:** a tap on an unknown value sends nothing, carrying over S006-AC04. [Page 02](02-shared-layout-and-states.md) now says so beside blue; GS-05 tests it.
2. **"More colors":** AC06 now names the action screen readers reach after each mark. Page 02 makes it a visually hidden button, found by its accessible name in GS-06.
3. **The collapsed tree:** AC07 now says the tree starts collapsed, as today's map does, with every row reached by expanding it, as in GS-08.
4. **Order:** AC08 now says map order, the order in the Plan tree. GS-11 and GS-12 say map order too.
5. **Close:** AC18 now says Close lists only luckets whose Day cell is red or yellow, as [page 09](09-close.md) does; its counts still include green.
6. **Width:** unchanged. Tests run at 375 px, as [page 13](13-map-row-layout.md) and the setup say; the 390 px mockups only illustrate.

**Feel's red list stands.** Pablo decided it on 8 December ([GQ-02](11-open-questions.md)) and confirmed it on 9 December, after his rule that only marked luckets show outside Plan: "the reds are reality, and we need to test feeling based on reality". 04 agrees.
