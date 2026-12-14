# UI model: the daily cycle as a state machine

This folder holds the model behind LifeBuckets' daily cycle. Besides which day is open, the app must know which phase the user is in: New day, Feel, Plan, Do or Close. It must also let the user go back to an earlier phase to change something, with Next and Back buttons. The model is stored persistently in the user's tracker spreadsheet, so every device shows the same day and phase. Since v2.1, color marks are kept in a queue on the device and saved in batches. SPRINT-012 adds registration, a local tracker in the browser, a folder in the user's own Drive, a verified copy at every close, account closure, and Not today as a recorded outcome. SPRINT-013 plans a four-step connect with two narrower Google permissions.

**Status.** Pablo created this folder on 8 December 2026, inside 08 Detailed design, for a UI Model sub-specialist, who wrote the pages below the same day and updated them on 9 December for Pablo's answers. Sprint 009 built that version, last at `d237d84`. On 10 December pages 01 to 10 were updated in place for v2.1, on Pablo's seven choices of that day ([decisions](../gui-specs/v2/06-decisions.md)). The v2.1 pages are proposals, not reviewed and not built. They follow 05's storage and batch route on its pages 21 and 22; Pablo also settled marks made offline and what the assistant reads on 10 December. Sprint 010 built v2.1, last at `7a338b8`. On 11 and 12 December pages 14 to 25 were added for SPRINT-012, and pages 01 to 10 were updated in place, on Pablo's D1 to D8 of that day (07's [page 40](../../07-planning/40-sprint-012-decisions-and-scope.md)), and aligned with 05's design on its pages 24 to 27; they are not reviewed or built. On 13 December pages 26 to 33 were added for SPRINT-013, "Constrained Google Drive Integration", on Pablo's decisions of that day (07's [page 46](../../07-planning/46-sprint-013-pablos-decisions.md)), and pages 14, 22 and 23 were updated in place; planning only.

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

Pages 11 to 13 proposed GUI v2.1's model on 9 December; pages 01 to 10 carry the result: [11, phase events, steps and views](11-v2.1-phase-events-and-navigation.md); [12, circle and square meanings](12-v2.1-color-meanings-check.md); [13, saving at once](13-v2.1-saving-at-once.md).

## SPRINT-012: accounts, copies and outcomes

14. [Registration states](14-registration-states.md): Register and Log in, five states, and the registration generation.
15. [The local store](15-local-storage.md): "Always keep", apart from the trusted copy and the queue; missing or full storage.
16. [Connecting a root folder](16-connecting-a-folder.md): the setup's states, the snapshot upload, and D3's folder step at Close.
17. [Close day with a copy](17-close-with-a-copy.md): resolve, save, compare, copy, verify, reset; and the local close.
18. [The close record and recovery](18-close-recovery.md): one copy and one reset per close, whatever fails.
19. [Closing an account](19-closing-an-account.md): two confirmations, the grant revoked, no file or share changed, and a local-only copy deleted.
20. [Not today as an outcome](20-not-today-outcomes.md): white with C and D, tap order in the queue, and counts from C.
21. [SPRINT-012 test scenarios](21-sprint-012-test-scenarios.md): DC-32 to DC-62, the brief's walkthrough.
22. [Routes and codes](22-accounts-api-proposal.md): what the screens need from 05's routes and codes.
23. [Google Drive access](23-drive-access-events.md): Connect Google Drive, Disconnect Google, Sign out and Close account, and "Drive needs approval".
24. [Existing files in the root](24-existing-files-in-the-root.md): listing, telling a tracker, `choose-tracker`, and S012-AC18.
25. [Authorized users and consequential operations](25-authorized-users-and-consequential-operations.md): anyone locally, `not-invited` at Connect, and what authorizes every revoke or change; Drive deletes nothing.

## SPRINT-013: four steps and two permissions

Pages 26 to 33, for "Constrained Google Drive Integration": [26, connecting in four steps](26-connecting-in-four-steps.md), from the intro to `linked`; [27, checking the folder and binding it](27-checking-the-folder.md); [28, two permissions after connecting](28-two-permissions-after-connecting.md); [29, Disconnect and the sharing that stays](29-disconnect-and-sharing.md); [30, moving off full Drive](30-moving-off-full-drive.md), and the D3 tracker; [31, routes and codes](31-sprint-013-routes-and-codes.md); [32, test scenarios](32-sprint-013-test-scenarios.md), DC-63 to DC-85; and [33, copying a tracker into a new one](33-copying-into-a-new-tracker.md).

## Inputs

- [Phases, rules and open questions](../29-daily-cycle-phases-and-rules.md) and the [storyboard](../28-daily-cycle-storyboard.md). Today's stored data: the tracker's LifeBuckets tab holds "Open day" in A1 and the date in B1 ([page 25](../25-sprint-006-tracker-data-and-storage.md), [page 23](../23-sprint-006-tracker-specs.md)).
- Pablo's decisions of 8 and 9 December, as 07 records them on its [pages 24 to 26](../../07-planning/24-daily-cycle-sprint-proposal.md). His v2.1 choices of 10 December, on GUI v2's [decisions](../gui-specs/v2/06-decisions.md), and 05's [page 21](../../05-high-level-design-and-architecture/21-background-save-timing-and-retries.md) for the queue's timing. SPRINT-010's criteria, S010-AC01 to AC33 without AC07 and AC18, on 04's [page 19](../../04-benchmarks-and-eval-strategy/19-sprint-010-criteria.md), and S006-AC06 and AC07 on 04's [page 14](../../04-benchmarks-and-eval-strategy/14-sprint-006-tracker-criteria.md).
- Pablo's D1 to D8 and 07's backlog for SPRINT-012 ([pages 40 to 42](../../07-planning/41-sprint-012-backlog.md)), his brief "04-F4-LifeBuckets-Claude-Planning-Prompt-2026-12-11", 02's [SPRINT-012 purpose](../../02-purpose/11-sprint-012-purpose.md), and 05's pages [24 to 27](../../05-high-level-design-and-architecture/24-sprint-012-user-owned-files.md). For SPRINT-013: Pablo's decisions on 07's [page 46](../../07-planning/46-sprint-013-pablos-decisions.md), 05's pages [41 to 44](../../05-high-level-design-and-architecture/42-sprint-013-registration-sequence.md), 03's pages 22 and 23, 04's [page 21](../../04-benchmarks-and-eval-strategy/21-sprint-013-criteria.md), and GUI [34 to 36](../gui-specs/34-connect-your-folder-four-steps.md).

## Boundaries

This folder owns the phase names, the transitions, the registration and setup states, and what the tracker and the browser store for them. 05 owns OAuth, the picker, the membership, the folder binding and the close record. The screens belong to [gui-specs](../gui-specs/README.md). Use cases stay with 03, and acceptance criteria with 04.
