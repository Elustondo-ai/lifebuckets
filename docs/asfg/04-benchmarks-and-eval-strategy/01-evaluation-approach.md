# How LifeBuckets is evaluated

LifeBuckets has one user: the owner, who reviews their life areas on a phone or desktop at their own pace.
The documented intent defines success as usefulness during ordinary personal review, not as every indicator turning green. Maintenance, deliberate inactivity and "nothing required" are valid outcomes (`docs/02-intent/intent.md` at commit `5737a9b`, now restated in [Purpose](../02-purpose/01-purpose.md)).
That rules out simple scores such as "share of green luckets". Evaluation instead asks three separate questions.

1. **Are the checks valid?** A check must run the real application composition, in isolation, reproducibly, and say which edges it simulates.
2. **Does each feature behave as specified?** The criteria pages state observable results and what failure looks like.
3. **Does it help the owner?** Only the owner can judge this, in real use. No measure or record of it exists yet.

```mermaid
flowchart TB
    u["1 Unit tests<br/>dates, hierarchy, colors"]
    r["2 Emulator rules<br/>who may read or write"]
    b["3 Browser end-to-end<br/>real app, emulators"]
    s["4 Simulated chat<br/>auth, limits, dictation"]
    l["5 Live GPT check<br/>approved budget"]
    h["6 Hosted check<br/>owner, production"]
    o["7 Ordinary use<br/>is it useful?"]
    u --> r --> b --> s --> l --> h --> o
    classDef auto fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef people fill:#e0e7ff,stroke:#4338ca,color:#1f2937
    classDef none fill:#fef3c7,stroke:#b45309,color:#1f2937
    class u,r,b,s auto
    class l,h people
    class o none
```

*Figure: The evidence ladder. Green rungs are automated in the repository; blue rungs were done by people under explicit authorization; the amber rung has no evidence yet. Each rung proves something the one below cannot.*

## Rules for gathering evidence

These rules come from the first-screen test strategy (`docs/04-benchmarks-test-strategy-and-success-criteria/test-strategy.md`) and the Sprint 001 acceptance plan (`docs/07-planning/sprints/sprint-001-read-only-life-map/03-acceptance.md`), both at commit `5737a9b`. Later sprints kept them, except independent review, which has not happened for any sprint.

- Use unit tests where logic is pure, such as date handling and grouping. Check ownership with the Firestore emulator.
- Keep one isolated local command for the whole system: `npm run test:e2e`. It starts the emulators, seeds synthetic owners, builds and serves the app, and runs browser checks.
- The emulators and the simulated chat provider are declared simulated edges. Mocked internals never stand in for whole-system proof.
- Prove offline claims by closing and reopening a real browser with the same persistent profile, not by reloading with the network off.
- Check layout at 320 px and desktop width by looking at screenshots as well as by assertions.
- Record the revision and any uncommitted diff, runtime versions, environment, fixtures, exact commands and outcomes. Report passed, failed, skipped and blocked checks separately.
- Anyone must be able to reproduce a run from written setup steps, the lockfile and placeholder configuration, and to open the review build (S1-09).
- An independent reviewer reproduces the end-to-end run. Checks run by the implementer are never labeled independent.
- Paid provider calls need an explicit budget. Sprint 004's live check ran under a US$0.10 budget.

## Purpose's acceptance questions

The draft [Purpose acceptance questions](../02-purpose/03-acceptance-questions.md) ask seven things the owner can check in an ordinary review, and leave their measurement to this stage.
Questions 1–4 and 7 are measured by the [life map](02-life-map-criteria.md) and [offline and ownership](03-offline-ownership-and-editing-criteria.md) criteria. Question 5 waits for color meanings and question 6 is the usefulness evaluation; both are [deferred](07-deferred-evaluations.md).

Build and Test (stage 09) records the runs. This folder defines what they must show.
How well today's tests meet these rules is in [evaluation validity](06-evaluation-validity.md).
