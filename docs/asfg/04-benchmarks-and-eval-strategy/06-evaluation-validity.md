# Evaluation validity

A passing test is useful only if it checks the code that actually runs, under conditions that matter, and someone other than its author can reproduce it.
This page lists where LifeBuckets' evidence chain is weak today. Each item says what it puts at risk and who could fix it.

```mermaid
flowchart TB
    crit["Criteria<br/>proposed, none approved"]
    tests["Tests in the repository"]
    run["A recorded run"]
    rev["Independent reproduction"]
    prod["The code in production"]
    crit -->|"no requirement IDs in tests;<br/>Gherkin scenarios never run"| tests
    tests -->|"seed and test read a<br/>missing taxonomy path"| run
    tests -->|"runs overwrite screenshots<br/>in the old docs folders"| run
    run -->|"never done for any sprint"| rev
    run -->|"release commits missing<br/>from this repository"| prod
    classDef weak fill:#fef3c7,stroke:#b45309,color:#1f2937
    class tests,run,rev,prod weak
```

*Figure: The chain from a criterion to confidence in production. Each labeled arrow is a known weak link.*

## Weak links

1. **The browser suite reads a missing file.** `e2e/app.spec.ts`, the fixture seeder and the owner initializer read `docs/08-specifications-as-code/taxonomy.json`; the file is now in `docs/08-low-level-design/`. *Code shows* the path. *Inferred:* `npm run test:e2e` stops while seeding. Fix belongs to 09 Build and Test.
2. **Test runs rewrite historical evidence.** *Code shows* `app.spec.ts`, `matrix.spec.ts` and `assistant.spec.ts` saving screenshots into `docs/09-build-and-test/sprint-003-evidence/` and `docs/09-engineering/sprint-005/`. Any run replaces the September images. The Sprint 004 validation (`docs/09-engineering/sprint-004/validation.md` at `5737a9b`) reports restoring them by hand. This also ties the tests to the old folder names.
3. **Criteria and tests are linked only by hand.** No test names an `LB-…` or `S1-…` identifier, and the Gherkin scenarios (`docs/08-low-level-design/acceptance/` at `5737a9b`, explained in [08's acceptance scenarios](../08-low-level-design/03-acceptance-scenarios.md)) have no runner. Coverage has to be traced by reading, as on the [coverage page](05-acceptance-coverage.md).
4. **The Assistant browser checks skip silently.** They run only when a chat server is up, or when `CHATKIT_HOSTED_CHECK=1` is set. A plain `npm run test:e2e` can pass without testing the Assistant.
5. **No independent review.** Every recorded run was made by the implementing agent. The [Sprint 001 review handoff](../10-document-review-and-release/03-sprint-001-review-handoff.md) is still pending, and the Sprint 003 and 004 records say no independent review took place.
6. **Tested code may not be deployed code.** *Documents report* release commits `5799be0`, `0d4ccfa` and `a4026bb`, which are not in this repository ([01 Context](../01-context-and-domain-analysis/10-repository-drift.md)).
7. **Narrow environments.** Only Chromium was automated. Sprint 003 ran on Node 26.7.0, outside the declared Node 22–24 range. No Safari, Firefox, physical phone or assistive-technology session is recorded.
8. **Simulated edges.** The emulators and the simulated chat provider cannot show production rules, hosting, Cloud Run streaming or real transcription. Each of those was checked once by people, or not at all.

## What this means

Treat the September results as evidence that the behavior worked then, on the implementer's machine. They are not evidence about the current commit or about production.
Items 1, 2 and 4 are cheap to fix and would make a fresh run meaningful. They are proposed as handoffs in the [migration record](08-migration-record.md).
