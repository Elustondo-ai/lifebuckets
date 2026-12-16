# SPRINT-013 hybrid access proof: the gate and Pablo's options

This page says when the experiments on [pages 19](19-sprint-013-experiments-a-to-d.md), [20](20-sprint-013-experiments-e-to-g.md) and [22](22-sprint-013-if-c1-fails.md) let the hybrid build start, and what goes to Pablo if C or D fails. It answers 00's point 5: whether `drive.file` can create in an existing or nested folder, and whether an SA with Editor access can move a file in My Drive. Pablo's sprint authorization makes four points non-negotiable (07's page 46): no Google Picker, no Google access token in the browser, no full-Drive authorization, and no production change. It follows Pablo's binding decision and question A1 ([07's page 46](../07-planning/46-sprint-013-pablos-decisions.md)).

```mermaid
flowchart TB
    run["A to G in one session"] --> conf{"Confirm-only<br/>checks pass?"}
    conf -->|"no"| stop["Stop: Google differs<br/>from its pages"]
    conf -->|"yes"| c{"C1 passes?"}
    c -->|"no"| copt["Page 22's evidence:<br/>options to Pablo"]
    c -->|"yes"| core{"D3, F4, F5, F6<br/>pass?"}
    core -->|"no"| stop2["Stop: options<br/>to Pablo"]
    core -->|"yes"| pass["Gate passes: the hybrid<br/>build can start"]
    pass --> dopt["C4, C5, D1, D5 choose<br/>the smaller options"]
    classDef bad fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    classDef good fill:#dcfce7,stroke:#15803d,color:#1f2937
    class stop,stop2,copt bad
    class pass good
```

*Figure: The gate. Confirm-only checks are A, B, E1 to E3, F1 to F3, G1, G3, G5 and G6. Red ends wait for Pablo's choice. Green goes to phase 2, the go/no-go review with Pablo, before SPRINT-013's build phases. The full-drive flow stays on dev throughout.*

## The gate rule

1. **When and who.** One session on deployed dev takes about half a day of Pablo's time, plus page 22's steps if C1 fails. 06 writes the results as page 24 within a day. 04 checks the evidence against its criteria, 05 states the design consequence, and 07 sends the verdict to 00 for Pablo.
2. **The gate passes** when these all pass:
   - every confirm-only check, plus C1 and D3;
   - F4, which binds as decided: LB013-root passes, every other URL is refused, and the owner check by Drive permission ID works, the callback's Google subject matches Firebase's, and missing evidence fails closed;
   - F5, which refuses all five requests, and F6, which refuses nested folders both ways.
   Phase 2, the go/no-go gate, then goes to Pablo's review, and on Pablo's go the build phases start.
3. **Anything else stops at the gate.** As Pablo set phase 2, a fundamental blocker or a material change to the agreed architecture stops there, with the alternatives for Pablo to decide. 07 marks which other tasks can go on.
4. **Recorded only, not blocking:** C4, C5, D1, D4, D5, F7, G2, G4 and M. C4, C5, D1 and D5 choose the smaller options below. G2 answers 07's Q8, and the SA's own share is removed only after the user confirms (05 page 43). G4 and M go to 11's migration.
5. **No silent fallback.** Until then dev keeps the full-drive baseline. 05 retires full drive (decision c), so full drive returns only if Pablo explicitly chooses it after every option below fails.

## If C1 fails: options for Pablo, recommended first

With the Picker ruled out, two options remain (05 page 40).
1. **C6, create then place**, if it passes. It keeps Pablo's four steps and the member's chosen folder, with no Drive view and no browser token, Cost: 05 page 30's closed list forbids the share, the move and deleting the share. Pablo accepted that exception on 13 December (Q12), for new LifeBuckets files only, if the experiments show it is needed.
2. **C3, the app-made folder**, if it passes. It needs no Drive view and no browser token, and binding is settled by construction. But no existing folder can be chosen, so it departs from the four steps Pablo kept: the user drags files in.
If both fail, 05 reopens its alternatives ([page 39](../05-high-level-design-and-architecture/39-sprint-013-hybrid-access-alternatives.md)) with Pablo.

## Smaller options, recommended first

- **C4, Q9's copy method:** the first of the per-tab copy, the `.xlsx` round trip and 05's rebuild that keeps every kept row of 05 page 49 wins. If none does, especially for charts or pivot tables, Pablo decides at the gate, shown what is lost (page 26).
- **C5 fails (`appProperties` stay with one identity):** lookups move to public `properties` or to Firestore IDs (09).
- **D1 fails (no create in existing subfolders):** LifeBuckets writes only in its root and in subfolders it made, and reads user-made ones through the SA. If D5 passes, the SA could move a file into a subfolder instead.
- **D3 fails while C1 passes:** LifeBuckets keeps no subfolders of its own, and its files stay at the top of the root.
