# Test history, September 2026

LifeBuckets was built in five sprints over four days, 10 to 13 September 2026. Each sprint added tests to the suites described in [how LifeBuckets is tested](01-how-lifebuckets-is-tested.md).
These are the counts the implementing agent recorded. They are historical: they describe working trees that are not in this repository, not the code here today.

```mermaid
flowchart TB
    s1["Sprint 001 · 10-11 Sep<br/>unit 7 · browser 11 · rules 3"]
    s2["Sprint 002 · 11 Sep<br/>unit 14 · browser 18 · rules 3"]
    pc["Production build checks · 11 Sep<br/>unit 18 · browser 18"]
    s3["Sprint 003 · 12 Sep<br/>unit 18 · browser 19 · rules 3"]
    s4["Sprint 004 local · 12 Sep<br/>chat 10 · browser 19 + Assistant<br/>live GPT 2 turns"]
    s4h["Sprint 004 hosted candidate · 12 Sep<br/>chat 30 · hosted config 3<br/>recovery check"]
    s5["Sprint 005 · 13 Sep<br/>unit 18 · chat 33<br/>browser 20 + 1 skipped"]
    s1 --> s2 --> pc --> s3 --> s4 --> s4h --> s5
    classDef map fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef chat fill:#e0e7ff,stroke:#4338ca,color:#1f2937
    class s1,s2,pc,s3 map
    class s4,s4h,s5 chat
```

*Figure: Green steps built the life map; blue steps built the Assistant. Counts are passing tests as recorded in each sprint's report.*

## What each run covered

| Run | Revision tested | Runtime | Main result | Source under `docs/` |
| --- | --- | --- | --- | --- |
| Sprint 001 | Uncommitted tree on `b967e41`, hashed | Node 24.19.0, Chromium 153 | All gates passed; 9 moderate tooling audit findings | `09-build-and-test/sprint-001-test-report.md` |
| Sprint 002 | Uncommitted tree on `4d3611a`, hashed | Not recorded | 7 new color scenarios; no server writes seen | `09-build-and-test/sprint-002-report.md` |
| Production build | Tasks baseline `40a9c60` | Not recorded | Build refused without production settings | `09-build-and-test/production-config-progress.md` |
| Sprint 003 | Uncommitted tree on `d291dbf` | Node 26.7.0 | Matrix passed; later refinements retested in part | `09-build-and-test/sprint-003-validation.md` |
| Sprint 004 local | Working tree on `a2a4fdd` | Python 3.14.6; Node 24.21.0 rerun | Simulated and real GPT chat passed | `09-engineering/sprint-004/validation.md` |
| Sprint 004 hosted | After `3991f2c` | Node 24.21.0 | Refusals and recovery passed; cloud not exercised | `09-engineering/sprint-004/hosted-validation.md` |
| Sprint 005 | Branch from `48ecb80` | Not recorded | Dictation passed with simulated and real transcription | `09-engineering/sprint-005/validation.md` |

Sources are cited at commit `5737a9b`.

## Patterns worth knowing

- **Tests grew with each feature and were kept.** Sprint 002 kept Sprint 001's browser assertions, and later runs report the existing regressions passing.
- **Only two runs pinned their source.** Sprints 001 and 002 saved SHA-256 manifests; the later runs name a branch or base commit only.
- **Partial reruns were common.** CSS-only refinements in Sprint 003 and the hosted checks in Sprint 004 reran only the affected tests, and the reports say so.
- **Every run was the implementer checking its own work.** Independent review was always listed as pending.
