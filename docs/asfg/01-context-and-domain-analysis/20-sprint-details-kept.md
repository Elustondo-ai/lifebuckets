# Sprint details no other page keeps

The old sprint plans and task lists were mostly bookkeeping, and the other stages carried their substance. A handful of facts and small rules appeared nowhere else, so this page keeps them, each checked against the code.
It also shows how Sprint 001 was built, since that sequence explains the shape of `app/data/` and `scripts/fixtures/`.

```mermaid
flowchart TB
    subgraph r1["Foundation"]
        direction LR
        t1["T01 · C-APP<br/>toolchain, routes,<br/>isolated browser gate"] --> t2["T02 · C-RULES<br/>owner-only reads,<br/>browser writes denied"] --> t3["T03 · C-FIXTURE<br/>demo-only accounts,<br/>taxonomy, edge cases"]
    end
    subgraph r2["Data and map"]
        direction LR
        t4["T04 · C-DATA<br/>session and date-safe<br/>owner reads"] --> t5["T05 · C-MAP<br/>accessible map,<br/>every display state"] --> t6["T06 · C-APP<br/>signed-in<br/>review flow"]
    end
    subgraph r3["Offline and acceptance"]
        direction LR
        t7["T07 · C-DATA<br/>trusted persistence,<br/>coordinated cleanup"] --> t8["T08 · C-APP<br/>shell cache, true<br/>offline restart"] --> t9["T09 · C-APP<br/>full browser acceptance,<br/>review build"]
    end
    r1 --> r2 --> r3
    classDef app fill:#dbeafe,stroke:#1d4ed8,color:#1f2937
    classDef other fill:#f3f4f6,stroke:#6b7280,color:#1f2937
    class t1,t6,t8,t9 app
    class t2,t3,t4,t5,t7 other
```

*Figure: The Sprint 001 task order. Each task could change only its own component's files, and a missing service was "an explicit blocker, never permission to substitute live services". Source: `docs/07-planning/sprints/sprint-001-read-only-life-map/05-sprint-plan-tasks.md` at commit `5737a9b`.*

**What Sprint 001 left out on purpose.** Its plan excluded condition and action editing, date setup screens, day closing, history, offline writes, account registration and cross-device memory of expanded rows. It named caching, session cleanup and true offline restart as "the highest integration risks".
**The synthetic test accounts** in `seed.mjs` at `5737a9b` each covered one case: `owner` and `other` (isolation), `empty` (no rows), `missing` (no open day), `malformed` (A0 skips a hierarchy level), `mismatch` (action dated the day before the open day) and `colors` (sample colors). All used open day 2026-09-09. Sprint 006 replaced them with accounts for the simulated tracker ([`seed.md`](../../../scripts/fixtures/seed.md)).

## Small rules, and whether the code keeps them

| Rule in the old plans | Sprint | Code at `5737a9b` |
| --- | --- | --- |
| Reconcile server rejection or revoked access when back online | 001 | Partly: there are no writes to reconcile; a refused read becomes an error screen |
| The palette positions itself on small screens | 002 | Kept: the dialog is clamped inside the viewport (`ColorPicker.tsx`) |
| Cancelling the sign-out warning leaves the session unchanged | 002 | Kept (`routes/home.tsx`) |
| Check row IDs, ownership, the first open day and counts before publishing | 002 | Partly: after writing, the initializer re-reads 56 owner rows with blank colors, but does not check row IDs |
| The shape swap changes visuals only; no stored field or record changes | 003 | Kept: fields are still `status` and `actionStatusDay` |
| Matrix marks are not separate touch targets; no button sits inside a button | 003 | Kept: marks are hidden spans inside the row button |
| Look up the production owner read-only; never create or change accounts | 004 | Kept in `deploy.py`. `initialize-owner.mjs` does create the account if it is missing |
| Chat rewrites come before the SPA fallback | 004 | Kept (`firebase.json`) |
| The container uses the runtime port and ships no keys, fixtures or dev files | 004 | Kept (`Dockerfile`, allowlist ignore files) |
| Audio storage, a custom recorder, spoken replies, new dependencies or wider data access go back to plan review | 005 | Kept: none exist |
| Transcription has a timeout and can be cancelled | 005 | Kept: 30 s, and cancellation propagates (`provider.py`) |

Sources: the task and plan files under `docs/07-planning/sprints/` at commit `5737a9b`, as listed in the [disposition record](23-disposition-summary.md).
