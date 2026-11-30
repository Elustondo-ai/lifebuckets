# Acceptance scenarios and the tests that check them

The requirements have behavior examples written in Gherkin. They describe what a reviewer should see, with synthetic dates and owners.
They have no runner or step definitions, so they are specifications, not tests. Several of their behaviors are checked by the automated suites that later sprints added.
This page maps each feature file to the requirements it covers and to the existing tests that check the same behavior.

```mermaid
flowchart LR
    s1["Screen scenarios<br/>LB-001 to 007, 013"] --> t1["app.spec.ts<br/>layout, keyboard, header"]
    s1 --> t2["matrix.spec.ts<br/>matrix and marks"]
    s2["Business date<br/>LB-008, 009"] --> t3["app.spec.ts and<br/>model.test.ts<br/>missing day, later clock"]
    s2 -.-> g2["Not testable yet<br/>stale device reconnects"]
    s3["Offline and ownership<br/>LB-010 to 012"] --> t5["app.spec.ts<br/>offline restart, eviction"]
    s3 --> t6["ownership.test.mjs<br/>owner-only reads"]
    s3 -.-> g3["Not testable yet<br/>server accepts or rejects"]
    classDef gap fill:#fef3c7,stroke:#b45309,color:#1f2937
    class g2,g3 gap
```

*Figure: Solid arrows lead to existing tests in `e2e/`, `app/data/` and `tests/rules/`. Dashed arrows lead to scenarios tagged `@future_writes`, which need a server write path. None of these tests was run for this page.*

## Scenario pages

The scenarios were copied word for word from `docs/08-low-level-design/acceptance/` at commit `5737a9b` into five pages in [acceptance/](acceptance/), as Gherkin blocks inside Markdown.

| Page | Scenarios | Notes |
| --- | --- | --- |
| [Screen layout](acceptance/screen-layout.md) | Taxonomy, independent expansion, full-width rows | One step changed to the proposed LB-004 order (circle, square, code, name). The original said "ID, condition circle, action square, name". |
| [Signals, header and matrix](acceptance/screen-signals.md) | Independent signals, keyboard, compact header, category matrix | Unchanged. |
| [Business date](acceptance/business-day.md) | An older open day survives midnight, refresh, reconnect, skipped days and clock changes; no open day; stale device reconnect | Onboarding (OD-08) and history and conflicts (OD-05) are still open. |
| [Reopening offline](acceptance/offline-restart.md) | Offline restart; missing, evicted or unsupported cache | Unchanged. |
| [Pending edits and owner access](acceptance/pending-and-ownership.md) | Pending edit outcome; owner access; no cached data across sign-out | The pending-edit outcome needs a server write path. Provider and cache clean-up choices were OD-06 and OD-09. |

## Rules for using them

- A scenario tagged `@future_writes` waits for the editing, history and conflict decisions. Skipping it does not make the whole specification pass.
- A rejected or clearly reported conflict satisfies date safety. Silently moving an action to another day never does.
- Test names above come from reading the test files. Whether they pass today is unknown: the end-to-end suite reads the taxonomy from a path that no longer exists (see [taxonomy](04-taxonomy.md)).
