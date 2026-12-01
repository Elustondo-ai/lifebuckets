# Sprint 006 sequence and gates

This page puts the [work packages](16-sprint-006-work-breakdown.md) in order. It names the gate before any product code and the four things Pablo's hosted check needs. It is for the coordinator, 09 and Pablo.
**Status.** Draft by ASFG-07, 30 November 2026. The order is Planning's proposal; nothing here starts any work.

```mermaid
flowchart TB
    spike["Spike P1 and P2<br/>06 with Pablo"]
    specs["08 specifications<br/>and tasks, reviewed"]
    plan["This plan,<br/>reviewed by its owners"]
    ready{"Readiness report:<br/>READY_FOR_09?"}
    back["P1 or P2 fails:<br/>back to 05 and Pablo"]
    build["WP1, then WP2 with WP3,<br/>then WP4, WP5 and WP6"]
    check["WP7 on the<br/>release commit"]
    pre["Hosted prerequisites<br/>H1 to H4"]
    ac10["WP8: Pablo's AC10"]
    close["Sprint review,<br/>then Pablo closes"]
    spike & specs & plan --> ready
    spike -.-> back
    ready -->|yes| build --> check --> ac10 --> close
    pre --> ac10
```

*Figure: The top row runs now, in parallel, as Pablo approved. Product code starts only after a READY_FOR_09 result, and AC10 needs every hosted prerequisite.*

## The gate before product code

- **Spike result.** 06 records P1 and P2 on a result page in its folder, with P3, P5a, P5c and P4a from the same session. Findings go back to 05 and 04 before readiness.
  - If P1 fails, the choice returns to 05 and Pablo. If P2 fails, it returns to Pablo: "`drive.readonly`, 05's options A or B" ([06's thresholds](../06-viable-proof-of-concept/08-sprint-006-spike-plan.md#thresholds)). Either outcome reopens alignment for the affected stages.
  - 08's [overview](../08-low-level-design/11-sprint-006-drive-specs.md#if-the-spike-fails) lists what each failure changes: P1 affects T06 and T11, and P2 also T03, T05 and T13.
- **08's specifications**, pages 11 to 22 in its folder, reviewed. 08's verdict, as the lead relays it, is ALIGNED if P1 and P2 hold; nobody has reviewed the pages yet. The 17 tasks are folded in, quoted on [page 22](22-sprint-006-tasks.md).
- **This plan**, reviewed by 02, 03, 04, 05, 06 and 08 for their quoted words, then the readiness result. Readiness covers the whole sprint, so WP1 waits too.

## Order after readiness

Each step follows the "Waits for" column of 08's tasks.
1. **WP1 first: T01.** The taxonomy fix makes the existing suites pass before any new code, so a later failure points at Drive work.
2. **WP2 with WP3**, test first: T02 to T04 and T07, then T05, then T06. T08 follows T05 and T06.
3. **WP4:** T10 after T05, then T11 after T06 and T10. **WP5:** T12 at any time, then T13 after T10 to T12.
4. **WP6:** T15 at any time. T14 needs the branch name (H2), and T09 follows T14.
5. **WP7:** T16 after all of the above, on the commit proposed for release. **WP8:** T17 after T16, B5 and B9.

## Hosted-acceptance prerequisites

| # | Prerequisite | Owner | Source |
| --- | --- | --- | --- |
| H1 | B5 Google setup for production: production redirect and site on the API key, publishing status, client and grant secrets in Secret Manager with IAM, Picker API and Drive API on | Pablo approves and makes it; 11 with 05 writes the checklist | [06 setup](../06-viable-proof-of-concept/09-sprint-006-spike-setup.md), [05](../05-high-level-design-and-architecture/15-sprint-006-correction-round.md) |
| H2 | Pablo names the Sprint 006 release branch for AC11, and where Sprint 006 merges (B7: there is no `dev` branch). 08's R1 proposes `codex/sprint-006-google-drive-access` until he names another | Pablo | [Blockers](11-sprint-006-blockers.md), [08's R1](../08-low-level-design/11-sprint-006-drive-specs.md#review-questions) |
| H3 | Pablo approves deploying that commit (B9) | Pablo | [Blockers](11-sprint-006-blockers.md) |
| H4 | The deployed commit passed WP7 | 09 | [04's protocol](../04-benchmarks-and-eval-strategy/12-sprint-006-evidence-methods.md#hosted-evidence-protocol-ac10) |

Under Google's Testing status a stored grant ends after 7 days, so AC10's later read fails unless H1 publishes the app "In production" or picks the Personal audience. Otherwise AC10 must finish within that window.

## The proposal's blockers now

- **Settled:** B1 (D2 recorded by 02), B2 (UC-10, SC-08 and SC-09), B3 (05's stored-token design), B4 (AC01 to AC13 in the record), B6 (WP1 inside the sprint) and B8 (the sprint runs on `codex/sprint-006-google-drive-access`, cut from `asfg/team/001`).
- **Open, all before AC10:** B5 as H1, B7 as H2 and B9 as H3.
