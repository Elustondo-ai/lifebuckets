# Sprint 006 sprint review: 13 pass, 6 unverified

This is 00 Governance's review of Sprint 006 against its 19 acceptance criteria, made with the ASFG sprint review on 2 December 2026. It is read-only: it accepts nothing, closes nothing and approves no release. 07's [review report](../07-planning/sprint-006-review-report.md) presents the same results story by story.

**Sprint.** `.asfg/sprint.json`, SPRINT-006, 60 scope paths, 19 criteria, SHA-256 `ca6158f3…6df2`. It restarted at `212aefa` after the first [closeout](../../../.asfg/sprint-closeouts/0809b0be-4942-4b70-be53-9c70905d789e.json).
**Code.** `7a92fb4` on `codex/sprint-006-screen-fixes`, pushed, with a clean tree when reviewed.
**Hosted.** The app runs release 1: commit `c272413`, Cloud Run revision `lifebuckets-chat-00003-rx7`, Hosting `a8fcfb09f93974bc` (11's [page 16](../11-operational-reality-devops-and-user-acceptance/16-sprint-006-tracker-release.md)). The screen fixes in `7a92fb4` are not released.

```mermaid
flowchart LR
    p["PASS: AC01 to AC13<br/>suites, and release 1"]:::ok
    u1["UNVERIFIED: AC14, AC15<br/>release and merge, Pablo's walk-through"]:::wait
    u2["UNVERIFIED: AC16 to AC18<br/>tests pass, not released"]:::wait
    u3["UNVERIFIED: AC19<br/>at the release after"]:::wait
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef wait fill:#fef3c7,stroke:#b45309,color:#1f2937
```

*Figure: The 19 criteria by result. None fails.*

## Results

| Criteria | Result | Evidence | Gap |
| --- | --- | --- | --- |
| AC01, AC02 link and map | PASS | Release 1: Pablo linked his tracker, the LifeBuckets tab was created, and the map matched Daily. Suites at `7a92fb4`. | The new link wording is not yet seen hosted. |
| AC03, AC04 rows and colors | PASS | Unit and browser suites. | — |
| AC05 to AC07 writes, open day, Close day | PASS | Simulated tracker suites. Release 1: seven one-cell writes read back, and the open day 2026-12-01 was stored. | Version history, overnight and Close day are in AC15. |
| AC08 offline | PASS | Browser suite and 10's worker probes. | The hosted check is in AC15. |
| AC09 to AC12 safety | PASS | Python suite. Release 1: anonymous `/api/tracker` answered 401. A gcloud readback shows one grant, limited to `lifebuckets-links`, and no keys. | The second account is in AC15. |
| AC13 suites | PASS | 10 on Node 24.23.0: unit 35/35, Python 198/198, rules 4/4, production config 3/3, browser 32 passed and 1 skipped (it needs the hosted app). | — |
| AC14 branch and merge | UNVERIFIED | Deployment tests accept this branch and refuse others. | No real release from it yet, and the merge waits for AC15. |
| AC15 Pablo's walk-through | UNVERIFIED | Done on release 1: link, map, a color in the sheet, a sheet edit after a reload. | Version history, overnight and Close day, offline, the second account, and the record. |
| AC16 to AC18 screen fixes | UNVERIFIED | Unit, Python and browser tests pass. | Release, then Pablo's hosted check. AC17's wording is 10's N1. |
| AC19 one reload | UNVERIFIED | Browser test and 10's three-tab probe. | Counts only at the release after the one that ships it. |

## Recommendation and limits

Closing now would be **unfinished**. Closing as completed needs the screen-fix release, Pablo's checks of AC15 to AC18, one more release for AC19, and the merge into `main`.
AC01 to AC13 rest on 10's runs (an AI reviewer that did not build the change) and on 00's read-only checks of release 1. 00 did not re-run the suites. Hosted evidence comes from release 1, not from `7a92fb4`. Only Pablo's own walk-through counts for AC15.
**Carry forward, if closed now:** AC15's remaining steps; the release and AC16 to AC18; AC19; the merge; 10's L1, N1, L4 and L5; the spike cleanup (OAuth client, Picker key, Picker API); the taxonomy path in `scripts/production/initialize-owner.mjs`.
