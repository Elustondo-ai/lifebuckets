# UI model: the daily cycle as a state machine

This folder holds the model behind LifeBuckets' daily cycle. Besides which day is open, the app must know which phase the user is in: New day, Feel, Plan, Do or Close. It must also let the user go back to an earlier phase to change something, with Next and Back buttons. The model is stored persistently in the user's tracker spreadsheet, so every device shows the same day and phase. Since v2.1, color marks are kept in a queue on the device and saved in batches.

**Status.** Pablo created this folder on 8 December 2026, inside 08 Detailed design, for a UI Model sub-specialist, who wrote the pages below the same day and updated them on 9 December for Pablo's answers. Sprint 009 built that version, last at `d237d84`. On 10 December pages 01 to 10 were updated in place for v2.1, on Pablo's seven choices of that day ([decisions](../gui-specs/v2/06-decisions.md)). The v2.1 pages are proposals, not reviewed and not built. They follow 05's storage and batch route on its pages 21 and 22; Pablo also settled marks made offline and what the assistant reads on 10 December.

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

1. [Phases, events, steps and views](01-phases-states-and-events.md): the names the GUI specs use, Awareness among the steps.
2. [Transitions, guards and Back](02-transitions-and-back.md): all eight transitions, what Back keeps, and the color rules.
3. [The LifeBuckets tab](03-tracker-layout.md): twelve labelled cells, the check-in's sliders among them, History's 20 columns, migration, and reflection text.
4. [How the server writes a transition](04-writing-a-transition.md): the fresh read, the stale check, the block write, Close day's History rows and a batch of marks.
5. [Several devices, the queue, and offline](05-devices-and-offline.md): stale transitions refused, queued marks where the tracker wins, and offline.
6. [What the page shows on load](06-what-opens-on-load.md): the decision from the stored state, the step from the URL, and the queue on startup.
7. [API changes](07-api-proposal.md): the read, the transition route and the batch route, a proposal for 05 and 09.
8. [Test scenarios](08-test-scenarios.md): DC-01 to DC-31, for 04 and 09.
9. [Criteria, use cases and Pablo's answers](09-criteria-changes-and-questions.md): where 04's v2.1 criteria sit in the model, changes for 03, Pablo's answers, and what is still open.
10. [Components, as MVC](10-component-architecture.md): Pablo's rule that screens send events and the model's changes flow back to them; marks through the queue.

## v2.1 rationale

These pages proposed the model for GUI v2.1 on 9 December. Pablo's choices of 10 December settled their questions, and pages 01 to 10 now carry the result; each says where it was folded in.

11. [Phase events, steps and views](11-v2.1-phase-events-and-navigation.md): what each v2.1 button sends, and why only the six phase events move the day.
12. [Checking circle and square meanings](12-v2.1-color-meanings-check.md): the 8 December rule, the controls proposed against it, and the options for a reflection.
13. [Saving at once](13-v2.1-saving-at-once.md): the queue on the phone, its sync states, refused changes and Close's wait.

## Inputs

- [Phases, rules and open questions](../29-daily-cycle-phases-and-rules.md) and the [storyboard](../28-daily-cycle-storyboard.md).
- Today's stored data: the tracker's LifeBuckets tab holds "Open day" in A1 and the date in B1 ([page 25](../25-sprint-006-tracker-data-and-storage.md), [page 23](../23-sprint-006-tracker-specs.md)).
- Pablo's decisions of 8 and 9 December, as 07 records them on its [pages 24 to 26](../../07-planning/24-daily-cycle-sprint-proposal.md).
- Pablo's v2.1 choices of 10 December, on GUI v2's [decisions](../gui-specs/v2/06-decisions.md), and 05's [page 21](../../05-high-level-design-and-architecture/21-background-save-timing-and-retries.md) for the queue's timing.
- SPRINT-010's criteria, S010-AC01 to AC33 without AC07 and AC18, on 04's [page 19](../../04-benchmarks-and-eval-strategy/19-sprint-010-criteria.md).
- Today's criteria S006-AC06 and AC07 on opening and closing a day, in 04's [page 14](../../04-benchmarks-and-eval-strategy/14-sprint-006-tracker-criteria.md).

## Boundaries

This folder owns the phase names, the transitions, and what the tracker stores for them. The screens belong to [gui-specs](../gui-specs/README.md). Use cases stay with 03, and acceptance criteria with 04.
