# Open decisions and the work they block

In September the planning folder kept a register of twelve decisions (`docs/07-planning/open-decisions.md` at commit `5737a9b`), marked "unresolved; entries are questions, not inferred product decisions".
Since then, building and deploying five sprints answered several of them in practice, but no owner document records a human decision on any of them.
This page keeps each question word for word, names the stage that would likely own it under ASFG, and says what the evidence shows. It resolves nothing.

```mermaid
flowchart LR
    b["Open: OD-01<br/>color meanings"] --> w1["Final color labels<br/>and legend"]
    c["Open: OD-03 close-day entry<br/>OD-04 next date after gaps"] --> w2["Roadmap 5:<br/>day closing"]
    d["Open: OD-05 history<br/>and conflict policy"] --> w2
    d --> w3["Server-saved editing<br/>and Sprint 007 sync"]
    a["Answered in practice,<br/>no recorded decision:<br/>OD-02, OD-06 to OD-12"] -.-> r["Owner records<br/>the decision"]
    classDef warn fill:#fef3c7,stroke:#b45309,color:#1f2937
    classDef block fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    class a warn
    class b,c,d block
```

*Figure: Eight decisions were answered by what was built; four remain open and block day closing, server-saved editing and final color labels.*

## The register

| ID | Decision needed, word for word | Required before, word for word | Likely owner | What the evidence shows |
| --- | --- | --- | --- | --- |
| OD-01 | "Color meanings, including blank/neutral and accessible wording." | "Final semantic labels and status editing." | 02 Purpose | Open. Sprint 002 offers five named colors, where white is an explicit choice and null means not recorded, "without importing legacy urgency rankings". |
| OD-02 | "Status-editing interaction and validation." | "Enabling edits." | 03 Use Cases | In practice: Sprint 002's five-color palette, saved on the device only. |
| OD-03 | "Close-day entry point, snapshots, reset, and carry-forward." | "Enabling closing." | 03 Use Cases | Open; nothing for closing was built. |
| OD-04 | "Next date after gaps; no automatic skipped-day generation." | "Enabling closing." | 03 Use Cases | Open. |
| OD-05 | "Date-keyed history and concurrent/stale-device conflict policy." | "Daily edits or closing." | 05 Architecture | Open. Sprint 002 deferred it: server conflicts "require a later approved contract". |
| OD-06 | "Authentication provider and initial account setup." | "Connected personal-data use." | 05 Architecture | In practice: Firebase Authentication, with Google sign-in in production since 11 September and email and password on the emulators. |
| OD-07 | "Device-specific versus shared selected/expanded context." | "Persisting interface context." | 03 Use Cases | In practice: expansion is kept in component memory only, as Sprint 001 proposed. |
| OD-08 | "First open-day onboarding and explicit date selection." | "Persisted personal-data workflow." | 03 Use Cases | In practice: a provisioning script set the first production open day; no onboarding screen is recorded. |
| OD-09 | "Trusted-device consent, unsupported caching, sign-out and cache cleanup." | "Personal-data persistence." | 05 Architecture | In practice: Sprint 001 built the trusted-device choice and cleanup, tested locally. |
| OD-10 | "Live project verification, environment designation, deployment authority." | "Configuration approval and deployment." | 11 Operations | In practice: personal production was declared on 11 September after the owner's explicit confirmation. |
| OD-11 | "Exact tracker mapping and validated deeper hierarchy." | "Real-data seed." | 08 Detailed Design | In practice: production was seeded with the 49-lucket structure and blank colors; no tracker mapping is recorded. |
| OD-12 | "Approved components, owned paths, and boundary contracts." | "Component-scoped Tasks and coding." | 05 Architecture | In practice: Sprint 001's component contracts were used; no ASFG architecture record exists yet. |

Evidence, at commit `5737a9b`: `docs/07-planning/sprints/sprint-001-read-only-life-map/02-scope-decisions.md`, `docs/07-planning/sprints/sprint-002-local-color-editing/02-components-and-contracts.md`, `docs/09-build-and-test/sprint-001-delivered-scope.md` and `sprint-002-report.md`, `docs/11-operational-reality/production-environment.md` and `production-deployment-2026-09-11.md`.
"Likely owner" is Planning's suggestion; the coordinator routes each decision. Answered-in-practice entries need their owner to record the decision before anyone relies on it.
