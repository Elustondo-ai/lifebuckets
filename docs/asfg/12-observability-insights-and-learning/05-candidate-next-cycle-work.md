# Candidate work for the next cycle

These candidates follow from the [observability gaps](01-observability-today.md), the [owner feedback](02-owner-feedback.md) and lessons [L1–L4](03-lessons-delivery-and-verification.md) and [L5–L9](04-lessons-tooling-and-operations.md). None is planned or prioritized. Pablo and Stage 07 Planning decide what enters a sprint, and the coordinator routes each item to its owner.

```mermaid
flowchart LR
    L1["L1 live checks"] --> C3["C3 Finish the open<br/>production checks"]
    L3["L3 unsent edits"] --> C2["C2 Watch unsent edits<br/>until sync exists"]
    G["Log lines likely dropped"] --> C1["C1 Confirm the server<br/>logs reach Cloud Logging"]
    L9["L9 cost"] --> C4["C4 Measure Assistant<br/>spend"]
    L2["L2 self-review"] --> C5["C5 Decide how<br/>independent review happens"]
    L6["L6 local machine"] --> C6["C6 Preflight for Node,<br/>ports and caches"]
    L4["L4 records drift"] --> C7["C7 Make release records<br/>and lessons a closing step"]
    C1 --> O911["09 Build and Test,<br/>11 Operations"]
    C2 --> O07["07 Planning"]
    C3 --> O11["11 Operations<br/>with Pablo"]
    C4 --> O11
    C5 --> O00["00 Governance,<br/>10 Review"]
    C6 --> O09["09 Build and Test"]
    C7 --> O07
```

*Figure: From lesson to candidate to suggested owner. The coordinator makes the actual routing.*

| Candidate | Hypothesis or reason | How to check it worked | Needs |
| --- | --- | --- | --- |
| C1 Confirm the server logs reach Cloud Logging | The two INFO lines are probably dropped because no logger level is set | One chat request leaves a duration line in the logs | Read access to Cloud Run logs |
| C2 Watch unsent edits until sync exists | The unsent count is growing on the owner's devices | Footer count recorded per device, with the date | Pablo's devices |
| C3 Finish the open production checks | Local emulator passes may hide hosted failures | New color edit, offline restart, fresh sign-in and phone dictation each pass live | Pablo; production access |
| C4 Measure Assistant spend | Chat and transcription costs are unknown | A monthly figure and an alert threshold | Pablo's OpenAI and billing accounts |
| C5 Decide how independent review happens | Only the implementer has checked the code | A named reviewer or an explicit decision to accept self-review | Pablo's decision |
| C6 Preflight for Node, ports and caches | Most sprints lost a run to the environment | The next sprint's records show no environment rerun | A sprint that touches tooling |
| C7 Make release records and lessons a closing step | Evidence and lessons are lost after release | Registry and lessons updated at each sprint close | Agreement on the close step |

## Limits

Every candidate rests on September 2026 records and a reading of the code at `5737a9b`. Nothing was run and no live system was inspected. C2 and C4 involve personal data and accounts, so any measurement needs Pablo's permission first and should record only counts and totals, not content.
