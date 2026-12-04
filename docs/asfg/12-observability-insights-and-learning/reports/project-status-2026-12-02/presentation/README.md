# LifeBuckets project status: 12 Observability, Insights and Learning

**Status in one line.** No observability target has been approved. Sprint 006 got the server's log lines into production, but nothing measures usage, errors or spend, and Stage 07's plan includes no observability work.

- **Scope.** Stage 12 only: three slides, Intended, Actual and Planned. ASFG-12 prepared them as a direct specialist report for Pablo, at his request as relayed by 00 Governance. The other stages report separately.
- **Run.** `lifebuckets-status-2026-12-02`, as of 2 December 2026.
- **Snapshot.** Commit `7a92fb4` on `codex/sprint-006-screen-fixes`. Uncommitted at that point: 07's Sprint 006 review report and README, and 00's sprint review page and README. The hosted app runs release 1: commit `c272413`, Cloud Run revision `lifebuckets-chat-00003-rx7`, Hosting `a8fcfb09f93974bc`. SPRINT-006 is active, with 13 PASS and 6 UNVERIFIED.
- **Coverage.** The packet checker returned COMPLETE for ASFG-12 in single-role mode. Its envelope, [run.json](../run.json), is kept outside this folder.
- **Export.** PowerPoint export is blocked because the asfg-presentation builder is not installed. The checker reports the renderer as UNAVAILABLE. The sources below are complete without the export.
- **Status of this report.** Proposed by ASFG-12 and not reviewed by anyone. It accepts nothing and authorizes nothing.

```mermaid
flowchart LR
    i["1 Intended<br/>no approved target"] --> a["2 Actual<br/>logs reach production;<br/>spend unmeasured"] --> p["3 Planned<br/>no item in<br/>Stage 07's plan"]
    classDef unknown fill:#f3f4f6,stroke:#9ca3af,color:#1f2937
    classDef part fill:#fef3c7,stroke:#b45309,color:#1f2937
    class i,p unknown
    class a part
```

*Figure: The three slides in order. Grey means unknown or absent; amber means partly evidenced.*

## Slides

### 1. Intended: no approved observability target exists yet

[![Slide 1: the approved baseline is unknown; two proposals and two Sprint 006 criteria sit below it.](01-intended-no-approved-target/slide.svg)](01-intended-no-approved-target/slide.svg)

[Speaker notes](01-intended-no-approved-target/speaker-notes.md): the review log holds no human approval, so the only aims on record are proposals plus Sprint 006's AC11 and AC12.

### 2. Actual: logs reach production; usage and spend unmeasured

[![Slide 2: five signals at the snapshot, from seen on release 1 to not measured.](02-actual-logs-reach-production/slide.svg)](02-actual-logs-reach-production/slide.svg)

[Speaker notes](02-actual-logs-reach-production/speaker-notes.md): the logging fix, named failures in the test suites, Pablo's half-done walk-through, the retired unsent-edits count, and the gaps.

### 3. Planned: Stage 07 plans no observability work yet

[![Slide 3: Stage 07's four Sprint 006 steps on top; Stage 12's seven candidates below, outside the plan.](03-planned-no-observability-item/slide.svg)](03-planned-no-observability-item/slide.svg)

[Speaker notes](03-planned-no-observability-item/speaker-notes.md): 07's plan finishes Sprint 006. Candidates C1 to C7 are not in it, and Stage 12 proposes C4, spend measurement, as the first pick.

## Follow-up for ASFG-12

Stage 12's pages [01](../../../01-observability-today.md), [03](../../../03-lessons-delivery-and-verification.md) and [05](../../../05-candidate-next-cycle-work.md) describe the `5737a9b` baseline and are now stale on logging, unsent edits and C1/C2. Updating them is outside this report.
