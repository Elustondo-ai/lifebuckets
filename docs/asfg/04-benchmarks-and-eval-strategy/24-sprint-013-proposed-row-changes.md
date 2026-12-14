# SPRINT-013: proposed row changes, now applied

**Status.** Applied by ASFG-04 on 13 December 2026, and kept as a record. This page proposed rewordings after 05's final routing on its [page 41](../05-high-level-design-and-architecture/41-sprint-013-components-and-routing.md) (`4ba4b85595b4`). Pablo then decided Q9 (a one-time migration of a tracker LifeBuckets did not create) and Q9b (nothing read outside the folder), as [07's page 46](../07-planning/46-sprint-013-pablos-decisions.md) (`9ca6462e3a99`) records. At 07's request, the rows now live in the [SPRINT-013 criteria](21-sprint-013-criteria.md), and nothing here is a criterion any more.

```mermaid
flowchart LR
    old["Proposals on this page"] --> q9["Q9 and Q9b,<br/>Pablo, 13 December"]
    q9 --> p21["Applied on page 21<br/>AC03 · AC04 · AC05<br/>AC12 · AC13 · AC23 · AC35"]
    old --> w["Withdrawn<br/>AC19 stays as stored"]
```

*Figure: Where each proposal went.*

## What was applied

- **AC04 and AC05:** a tracker LifeBuckets created goes only through the user grant. A found tracker inside the folder gets the one-time migration, on Pablo's terms. After Not now, it stays in use through the integration account. A tracker outside the folder is never read: the user moves or copies it in first. The integration account keeps its general capability.
- **AC03:** the integration account reads everything in the folder except a tracker LifeBuckets created.
- **AC12:** a revoked grant stops a created tracker at once, while a found tracker still in use goes on through the share.
- **AC13 and AC23:** migration and Close follow Q9, and a D3 tracker only by moving or copying it in.
- **AC35:** the quota row, added because a found tracker kept after Not now shares the quota of the integration account.
- **AC19:** the proposal was withdrawn, because Pablo kept the general capability of the integration account, so the stored row stands.
