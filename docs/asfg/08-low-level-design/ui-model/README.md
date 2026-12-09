# UI model: the daily cycle as a state machine

This folder will hold the model behind LifeBuckets' daily cycle. Besides which day is open, the app must know which phase the user is in: New day, Feel, Plan, Do or Close. It must also let the user go back to an earlier phase to change something, with Next and Back buttons. The model is stored persistently in the user's tracker spreadsheet, so every device shows the same day and phase.

**Status.** Pablo created this folder on 8 December 2026, inside 08 Detailed design, for a UI Model sub-specialist, who wrote the pages below the same day and updated them on 9 December for Pablo's answers. They are proposals: nothing in them is reviewed, and nothing is built.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> NewDay
    NewDay --> Feel: Next (opens the day)
    Feel --> Plan: Next
    Plan --> Do: Next
    Do --> Close: Next
    Close --> NewDay: Close day
    Plan --> Feel: Back
    Do --> Plan: Back
    Close --> Do: Back
```

*Figure: The starting point from [page 29](../29-daily-cycle-phases-and-rules.md). This folder makes it exact: guards, effects, stored data and conflicts between devices. [Page 01](01-phases-states-and-events.md) has the full diagram.*

## Pages

1. [Phases, events and views](01-phases-states-and-events.md): the names the GUI specs use.
2. [Transitions, guards and Back](02-transitions-and-back.md): all eight transitions, and what Back keeps.
3. [The LifeBuckets tab](03-tracker-layout.md): ten labelled cells, the check-in among them, their formats, and migration from A1:B1.
4. [How the server writes a transition](04-writing-a-transition.md): the fresh read, the stale check, the block write and Close day's History rows.
5. [Several devices, and offline](05-devices-and-offline.md): stale transitions refused, the read-only saved copy.
6. [What the page shows on load](06-what-opens-on-load.md): the decision from the stored state, with worked cases.
7. [API changes](07-api-proposal.md): a proposal for 05 and 09.
8. [Test scenarios](08-test-scenarios.md): DC-01 to DC-22, for 04 and 09.
9. [Changes to the criteria, and Pablo's answers](09-criteria-changes-and-questions.md): S006-AC06 and AC07, for 04 and 03, and how Pablo settled the questions.
10. [Components, as MVC](10-component-architecture.md): Pablo's rule that screens send events and the model's changes flow back to them.

## Inputs

- [Phases, rules and open questions](../29-daily-cycle-phases-and-rules.md) and the [storyboard](../28-daily-cycle-storyboard.md).
- Today's stored data: the tracker's LifeBuckets tab holds "Open day" in A1 and the date in B1 ([page 25](../25-sprint-006-tracker-data-and-storage.md), [page 23](../23-sprint-006-tracker-specs.md)).
- Pablo's decisions of 8 and 9 December, as 07 records them on its [pages 24 to 26](../../07-planning/24-daily-cycle-sprint-proposal.md).
- Today's criteria S006-AC06 and AC07 on opening and closing a day, in 04's [page 14](../../04-benchmarks-and-eval-strategy/14-sprint-006-tracker-criteria.md).

## Boundaries

This folder owns the phase names, the transitions, and what the tracker stores for them. The screens belong to [gui-specs](../gui-specs/README.md). Use cases stay with 03, and acceptance criteria with 04.
