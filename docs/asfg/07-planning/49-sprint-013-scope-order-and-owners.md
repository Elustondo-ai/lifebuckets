# SPRINT-013: proposed scope, phases and owners

Status: deliverables 16 and 17, assembled by 07 on 13 December 2026 from the owners' pages on [page 45](45-sprint-013-owner-answers-and-decisions.md). It follows Pablo's decision of 13 December ([page 46](46-sprint-013-pablos-decisions.md)): one sprint, "SPRINT-013 — Constrained Google Drive Integration", in seven phases, delivering a working increment Pablo tests personally on lifebuckets-dev. Each item that waits on one of Pablo's decisions carries its Q number. It starts nothing. The exact paths are [08's task table](../08-low-level-design/37-sprint-013-task-table.md).

```mermaid
flowchart LR
    s0["Before start:<br/>Pablo's manual setup"] --> p1["1 Experiments<br/>on deployed dev"] --> p2{"2 Gate and<br/>Pablo's review"}
    p2 -->|"go"| p3["3 Hybrid<br/>authorization"] --> p4["4 Four-step<br/>registration"] --> p5["5 Testing"] --> p6["6 Deploy to dev,<br/>migration"] --> p7["7 Pablo's live<br/>acceptance test"]
    p2 -->|"blocker"| stop["Stop: alternatives<br/>for Pablo"]
    q["Queue lane (Q3)"] -.-> p5
    classDef stopc fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    class stop stopc
```

*Figure: Pablo's seven phases. The gate can stop the build; the queue lane runs alongside; nothing goes to production.*

## Phases, tasks and owners

| Phase, in Pablo's words | 08's tasks (candidates, 09's size) | Owners |
| --- | --- | --- |
| Before start | The manual setup list, with exact values (11, pending) | Pablo; 11 with Pablo's yes |
| 1. "Architectural experiments on deployed dev" | T1 (1–3, M, S, M): the experiment endpoint behind a flag, experiments A–G and M ([06 pages 17–22](../06-viable-proof-of-concept/17-sprint-013-hybrid-proof-plan.md)) | 09 builds; 06 runs it with Pablo |
| 2. "Technical go/no-go gate and PME review" | 06 writes the results; 04 checks them against AC20; 05 states the consequence; 07 sends the verdict through 00 | Pablo decides |
| 3. "Implementation of the validated hybrid authorization architecture" | T2 identity and routing (4, L); T3 folder check and binding (7, M); T4 tenant isolation (8, M) | 09 |
| 4. "Implementation of the four-step registration experience" | T5 four steps (5, L); T6 tracker and Close copy (6, L); T7 missing permissions and Disconnect (9, M) | 09 and GUI — React |
| 5. "Functional, integration, security and regression testing" | S013-AC01 to AC23 ([04 page 21](../04-benchmarks-and-eval-strategy/21-sprint-013-criteria.md)); the people test ([08 page 36](../08-low-level-design/36-sprint-013-people-test-protocol.md)) | 04, 09 |
| 6. "Deployment to Firebase and Cloud Run dev" | Push to dev; T8, moving the one full-drive grant (10, M); `drive` leaves the consent screen last | 09, 11; each revoke with Pablo's yes |
| 7. "PME live user acceptance testing" | The live URL and step-by-step instructions | Pablo |

**Together: XL** (09). Alongside phases 3 to 5 runs the dev-test queue lane by Q3, with B recommended at about 2.5 days. The security carry-forwards (Q11) are ops tasks before the start.

## Stops and rules

- **The gate (phase 2).** If the experiments show "a fundamental blocker or require a material change to the agreed architecture", the build stops and the alternatives go to Pablo. If C1 fails, the options are C6 (Pablo's A1, under Q12) or C3, the app-made folder. Pablo ruled out the Picker and any browser token on 13 December.
- **Approvals.** Every revoke, unshare and console change needs Pablo's yes. Agents never sign in as a user.
- **Production stays untouched.** The legacy full-drive flow stays on dev until the gate passes and T8 runs.

## Other owners (deliverable 17)

00 starts and closes the sprint, makes the commits and relays decisions. 05 and 08 own the design and specs, and change them only through Pablo. 10 does the independent review. 07 keeps the plan, the registry rows and the decision queue.

**Out of scope (§15):** complete AI memory, a personal-context UI, Gmail, Calendar and Tasks, a report platform, a financial dashboard, a Firestore migration, a verification submission, a paid assessment, new microservices and production deployment.
