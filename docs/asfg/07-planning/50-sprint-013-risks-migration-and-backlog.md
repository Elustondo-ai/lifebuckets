# SPRINT-013: risks, migration, future backlog and the deliverable map

Status: deliverables 13, 14, 15 and 18, assembled by 07 on 13 December 2026 from the owners' pages on [page 45](45-sprint-013-owner-answers-and-decisions.md). The table at the end maps all 18 deliverables of the assignment to their pages. Planning only.

```mermaid
flowchart LR
    r1["drive.file can't create<br/>in the pasted folder"] -->|"experiment C1"| g{"Gate"}
    r2["one account reaches<br/>every folder"] -->|"F, T15, T16"| g
    r3["old full-drive grant<br/>rides along"] -->|"revoke first, M2"| m["Migration"]
    g --> b["Build"] --> m --> bl["Future backlog:<br/>context, memory, scale"]
```

*Figure: The top risks and where each is caught, before the future work they unlock.*

## Migration and rollback (deliverable 13)

[11 page 30](../11-operational-reality-devops-and-user-acceptance/30-sprint-013-migration-and-rollback.md) and [05 page 43](../05-high-level-design-and-architecture/43-sprint-013-credential-lifecycle.md) give the plan. Dev holds one stored full-drive grant. Steps M0 to M5b:
- revoke the old grant before the new consent;
- share the root with the integration account and re-consent with `drive.file`;
- check that no `drive` scope remains, then end the legacy shares with the runtime identity.

Rollback is traffic back to the last good revision (`00012-4bl` since the dev secret rotation on 14 December), never a full-drive re-consent: Pablo ruled out full-Drive authorization, and a D3 user stays in local mode until Q14 is answered. `drive` leaves the consent screen last, at M5. Each revoke and unshare needs Pablo's yes.

## Dependencies and risks (deliverable 14)

| Risk | Source | How SPRINT-013 meets it |
| --- | --- | --- |
| `drive.file` can't create in a folder the user pasted | 09 risk 1 | Experiment C1 decides. If it fails: C6 under Q12, or the app-made folder, Pablo's choice at the gate. No Picker |
| One integration account reaches every member's folder | 09 risk 2; 05 T15, T16, A2 | Pablo's five checks, `folder_nested`, no listing of shares, negative tests for both identities, a kill switch |
| Tags set by one identity unseen by the other | 09 risk 3 | Experiment C checks it; Firestore IDs in a registry shape |
| The account has no storage quota | 09 risk 4 | The member's grant creates every file; the account only fills and reads |
| D3's tracker outside the root is no longer reached | 09 risk 5 | Q9: the user moves it in or starts a new one |
| The old full-drive grant is kept silently | 09 risk 6 | Revoke first; the server refuses any grant that includes `drive` |
| The share outlives Disconnect | 05 page 43; 09 risk 9 | Q8; the page says so until a check confirms the share is gone |
| Pablo's time for P0 and the gate | 06 page 21 | About half a day in one session, early in the sprint |

## Future backlog (deliverable 15), not in SPRINT-013

- **Context and memory** (05 page 46): change detection, provenance on every statement, tombstones, a retention schedule, and a "What LifeBuckets keeps" page.
- **A reusable integration** (09 page 18): an artifact registry for every file, a workspace facade by kind, Docs create and replace, and find across folders, about 3–5 days. Moving today's fixed IDs into the registry is about M.
- **Scale** (05, A2): cohort integration accounts behind the same interface.
- **Personal context direction:** 02's restatement 3 (Q7), which can wait.
- **Parked from the dev tests:** R5 (the starter's names), R8b (analytics across days) and R9 (planning days ahead).
- **Production:** the hybrid release to production, and Google brand verification (05 page 47).

## The 18 deliverables and their pages

| # | Deliverable | Page |
| --- | --- | --- |
| 1 | Current state | [07 page 48](48-sprint-013-current-state.md) |
| 2–7 | Alternatives, ADRs, the four diagrams | [05 pages 39–44](../05-high-level-design-and-architecture/39-sprint-013-hybrid-access-alternatives.md) |
| 8 | Proof plan | [06 pages 17–21](../06-viable-proof-of-concept/17-sprint-013-hybrid-proof-plan.md) |
| 9 | User stories | [03 pages 22–23](../03-system-model-and-use-cases/22-sprint-013-connect-in-four-steps.md) |
| 10, 12 | Criteria and testing strategy | [04 pages 21–22](../04-benchmarks-and-eval-strategy/21-sprint-013-criteria.md) |
| 11 | Work breakdown | [08 page 37](../08-low-level-design/37-sprint-013-task-table.md) |
| 13–15 | Migration, risks, backlog | This page |
| 16–17 | Scope, order and owners | [07 page 49](49-sprint-013-scope-order-and-owners.md) |
| 18 | Open decisions | [07 page 45](45-sprint-013-owner-answers-and-decisions.md), with Pablo's answers on [page 46](46-sprint-013-pablos-decisions.md) |
