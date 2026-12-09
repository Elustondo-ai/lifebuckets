# GUI specifications: the daily cycle screens

This folder holds the screen-by-screen specifications for LifeBuckets' daily cycle: New day, Feel, Plan, Do and Close. For each screen it gives the layout, every element and its exact text, the states (loading, empty, offline, error), tap targets, accessible labels, and the Next and Back buttons. 09 builds the screens from these pages.

**Status.** Pablo created this folder on 8 December 2026, inside 08 Detailed design, for a GUI Specs sub-specialist. The GUI Specs sub-specialist of ASFG-08 wrote the pages below the same day. They are a proposal: nobody has reviewed them, nothing is built, and Pablo answered all [17 questions](11-open-questions.md) on 8 December. On 9 December the pages were updated for his further decisions, which 07 records on [page 24](../../07-planning/24-daily-cycle-sprint-proposal.md): the whole map only in Plan, the check-in saved in the tracker, the day saved to History at Close day, and the Assistant deferred.

![The eight storyboard screens, from New day through Feel, Plan, Do and Close, and back to New day.](../images/daily-cycle-storyboard/overview.png)

*Figure: The starting point, 08's storyboard of 8 December 2026. Each page below has its own labelled mockup.*

## Pages

| Page | Screen | UI model view or phase |
| --- | --- | --- |
| [01 Navigation](01-navigation.md) | The steps bar, and where Back and Next sit and how they behave on every screen | Events `open`, `next`, `back`, `cancel`, `review`, `close` |
| [02 Shared layout and states](02-shared-layout-and-states.md) | The common frame; the tap color progression; loading, empty, offline, error; tap targets | All views, and offline |
| [03 New day](03-new-day.md) | No day open: date, "new" and Open today; no map | `new-day` |
| [04 An older day is open](04-new-day-older-day-open.md) | New day when an earlier day was never closed | `day-left-open` |
| [05 Feel](05-feel.md) | Every red-Status lucket, read-only, before planning | Feel |
| [06 Check-in](06-check-in.md) | Energy, mood and an optional note, saved in the tracker | Feel, second screen |
| [07 Plan](07-plan.md) | The only screen with the whole map: Action squares from white, and a counter | Plan |
| [08 Do](08-do.md) | Only the planned luckets, in map order, with Done | Do |
| [09 Close](09-close.md) | Counts, checks, and Close day: saved to History, then the clear; final | Close |
| [10 Closed](10-closed.md) | The evening after closing: the History line and an optional plan-ahead | `day-closed` |
| [11 Questions and answers](11-open-questions.md) | GQ-01 to GQ-17, all answered by Pablo | – |
| [12 Assistant bar](12-assistant-bar.md) | A text field and a mic on every screen: deferred to a later sprint | – |
| [13 Map rows](13-map-row-layout.md) | Two 44 px tap areas, code and name in one row at 375 px | Plan |
| [14 Browser scenarios](14-browser-scenarios.md) | Fixtures, criterion-to-scenario map, gaps with 04's wording | – |
| [15 Scenarios GS-01 to GS-07](15-scenarios-marks.md) | Tapping marks: S009-AC06 | Plan |
| [16 Scenarios GS-08 to GS-14](16-scenarios-screens.md) | What each screen lists: S009-AC07, AC08, AC18 | All phases |

The mockups and their HTML sources are in [images](images/README.md).

## Inputs

- [Storyboard](../28-daily-cycle-storyboard.md) and [phases, rules and open questions](../29-daily-cycle-phases-and-rules.md).
- [UI model](../ui-model/README.md): phases, events, views, stored data and offline rules. That folder owns those names and rules; these pages follow them and never redefine them.
- Today's map screen: [page 02](../02-screen-and-rows.md), the [Sprint 006 mockups](../images/sprint-006-mockups/README.md), and the code in `app/routes/home.tsx` and `app/features/life-map/`.

## Boundaries

This folder owns screens: what the user sees and taps. The state model and what the tracker stores belong to [ui-model](../ui-model/README.md). Use cases stay with 03, and acceptance criteria with 04.
