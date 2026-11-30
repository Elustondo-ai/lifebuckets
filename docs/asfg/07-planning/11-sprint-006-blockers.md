# Sprint 006 blockers: decisions and preconditions

Nine open items stand between the proposal and working code. Each has one owner. Some must be settled before Pablo starts the sprint, some during alignment, and one before hosted acceptance.
The coordinator routes each item; Planning only names it.

```mermaid
flowchart LR
    subgraph before["Before sprint start"]
        b1["B1 Purpose D2"]
        b4["B4 Criteria adopted"]
        b6["B6 Regression gate:<br/>fix first or in scope"]
        b7["B7 Integration branch"]
        b8["B8 Branch name and<br/>shared worktree"]
    end
    subgraph during["During alignment"]
        b2["B2 Use case"]
        b3["B3 Architecture choices"]
        b5["B5 Google OAuth setup"]
    end
    b9["B9 Deployment authority"]
    before --> during --> b9
    classDef block fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    class b1,b7 block
```

*Figure: When each item must be settled. Red items stop the sprint start outright.*

| ID | Decision or precondition | Owner | Blocks |
| --- | --- | --- | --- |
| B1 | Purpose decision D2: "Is connecting Drive, Sheets or Reminders part of the purpose?" 02 asked Planning to "Hold the Drive and Sheets candidates until D2 is decided." Pablo's request is explicit direction for Drive; 02 must record whether it settles D2 for Drive alone. | 02 Purpose; Pablo decides | Sprint start |
| B2 | No use case. 03 wrote: "The backlog's Google Drive connection (Sprint 006) has no use case yet; tell me if it should get one." It should say what the owner approves and what the owner sees after a read. | 03 Use Cases | Alignment |
| B3 | Where the Drive endpoints run, which OAuth flow and minimum scope, how approvals are recorded, where and how credentials are stored, and how revocation works. OD-06 also needs a recorded decision. | 05 Architecture | Final scope, AC02, AC05 |
| B4 | Adopted acceptance criteria; the [drafts](10-sprint-006-acceptance.md) are Planning's. | 04 Benchmarks | Sprint start |
| B5 | Google OAuth setup: consent screen, an OAuth client for the production domain, redirect addresses, and any Google review that Drive scopes require. None of this was checked against current Google documentation here. | 11 Operations with 05; Pablo approves cloud changes | AC10 |
| B6 | Three code files read the taxonomy from `docs/08-specifications-as-code/`, which does not exist at `170a0fe`, so AC09 cannot pass. Pablo chooses: a separate fix first, or the [conditional scope](09-sprint-006-scope.md#conditional-additions). | 09 Build and Test; Pablo chooses | AC09, sprint start |
| B7 | The old rule: "Verify the previous sprint is merged into remote dev and its local/remote branches are removed; record evidence." There is no `dev` branch, and Sprint 005's merge is unrecorded, although its code is in this baseline. Decide the integration branch (create `dev` from `main`, or use `main`) and record it in the project instructions. | Pablo; 00 Governance | Sprint start |
| B8 | Branch naming: the project pattern is `codex/sprint-NNN-short-name`, while ASFG sprint start derives a short branch from the sprint ID. The twelve specialists share one worktree, so switching it to a sprint branch moves everyone. | Pablo; 00 Governance | Sprint start |
| B9 | Hosted acceptance needs a production deployment; starting a sprint authorizes none. | Pablo | AC10 |

Sources: 02's [acceptance questions](../02-purpose/03-acceptance-questions.md) and [handoffs](../02-purpose/05-migration-sources-and-handoffs.md), 03's [open questions](../03-system-model-and-use-cases/12-open-questions-and-handoffs.md), Planning's [delivery gaps](02-delivery-gaps.md) and [open decisions](05-open-decisions.md), and the old registry `docs/07-planning/sprints/README.md`.
