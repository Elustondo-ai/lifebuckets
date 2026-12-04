# Migration record

This folder was built on 30 November 2026 from the older `docs/05-high-level-architecture/` folder and the code, both read at commit `5737a9b`.
The old folder was left exactly as it was. This page lists what moved, what did not and why, and which material belongs to other stages.

```mermaid
flowchart LR
    subgraph old["Old folder"]
        direction TB
        o1["architecture.md"]
        o5["data-model.md"]
        o6["mockups/: 13 files"]
        o2["long-term-architecture.md"]
        o3["agent-communication.md"]
        o4["cloud-run-scaling.md"]
        o7["README and 4 empty placeholders"]
    end
    n1["01, 02, 08"]
    h8["Stage 08 data contract"]
    n2["06 proposed evolution"]
    n3["07 principles and<br/>messaging decision"]
    n4["05 scaling and state"]
    skip["Not migrated"]
    o1 --> n1
    o5 --> n1 & h8
    o6 --> skip
    o2 --> n2
    o3 --> n3
    o4 --> n4
    o7 --> skip
```

*Figure: Where each file in `docs/05-high-level-architecture/` went. Separately, the Sprint 004 design records in `docs/07-planning/` were used as evidence for [03](03-assistant-chat-path.md) and the chat runtime decision; they stay with Planning.*

| Old file | Outcome | Reason |
| --- | --- | --- |
| `architecture.md` | Migrated into [01](01-architecture-at-a-glance.md), [02](02-life-map-data-path.md) and [08](08-documented-versus-built.md) | Its stack and offline rules mostly hold; stale parts are marked |
| `long-term-architecture.md` | Migrated as a proposal into [06](06-proposed-evolution.md) | The only statement of the long-term direction |
| `agent-communication.md` | Migrated into [07](07-agent-collaboration-principles.md) and the [messaging decision](decisions/Messaging%20between%20future%20agents/README.md) | Sound guidance for a future need, with an open choice |
| `cloud-run-scaling.md` | Migrated into [05](05-scaling-and-state.md) | Explains the single-instance limit, which the code confirms |
| `data-model.md` | Summarized in [02](02-life-map-data-path.md); the field contract is in Stage 08's [data contract](../08-low-level-design/05-data-contract.md) | Field meanings and invariants are detailed design |
| `mockups/` (an index, 3 specs, 2 HTML, 7 PNG) | Not migrated | Proposals for screens that now exist. Use Cases kept the Assistant and dictation intent in [SC-06](../03-system-model-and-use-cases/08-scenario-chat-and-dictate.md); Detailed Design shows the built matrix in [screen and rows](../08-low-level-design/02-screen-and-rows.md). The HTML prototypes are runnable, not documentation |
| `README.md` | Skipped | Navigation for the old folder; replaced by this folder's [README](README.md) |
| `components/`, `responsibility-cards/`, `reference/`, `uml/` READMEs | Skipped | Empty placeholders; the tables in [02](02-life-map-data-path.md) and [03](03-assistant-chat-path.md) now describe the built components |

Outside the old folder, `docs/templates/architecture.md` was skipped as a template, not project content.

## Handoffs

- **Stage 08 Detailed Design**: nothing pending. Stage 08 has already migrated the `data-model.md` field contract, including the unused `currentFocus`, `updatedAt` and `schemaVersion`.
- **Stage 07 Planning**: the Sprint 004 integration design and readiness decisions now have an architecture home in the [chat runtime decision](decisions/Assistant%20chat%20server%20runtime/README.md); link to it rather than duplicate it.
- **Stage 09 Build and Test**: whether to pin or vendor `chatkit.js`, if OpenAI allows it (see [Assistant chat path](03-assistant-chat-path.md)).
- **00 Governance**: the project `AGENTS.md` says LifeBuckets "05" is the POC, but `docs/05-high-level-architecture/` holds architecture and `docs/06-proof-of-concept/` the POC. Review receipts for this folder were deferred.

## Open questions

1. Is the Assistant part of LifeBuckets' purpose? Stage 02's answer decides whether [06](06-proposed-evolution.md) is a target or only a sketch.
2. Should local color edits ever reach Firestore, and under which history and conflict policy (OD-05)? That would be a new architecture decision once OD-01 and OD-05 are settled.
3. Is production running the baseline code? Context could not match the release commits.
