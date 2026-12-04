# Handoffs and open questions

The migration turned up findings that other stages own, and questions only the owner can answer.
Each handoff is a proposal for that stage's owner. Nothing outside this folder was changed.

```mermaid
flowchart LR
    e04["04 Benchmarks<br/>this folder"]
    p02["02 Purpose: Assistant scope,<br/>measuring usefulness"]
    p07["07 Planning: no<br/>evaluation work item"]
    p08["08 Detailed Design: stale LB-004,<br/>header rule, scenario runner"]
    p09["09 Build and Test: taxonomy path,<br/>screenshot paths, silent skips,<br/>a fresh run"]
    p10["10 Review and Release:<br/>independent reproduction"]
    p00["00 Governance: tests<br/>write into old docs"]
    e04 --> p02
    e04 --> p07
    e04 --> p08
    e04 --> p09
    e04 --> p10
    e04 --> p00
```

*Figure: Where each finding should go next. The coordinator decides the actual routing.*

## Handoffs

| To | Proposal |
| --- | --- |
| 02 Purpose | Decide whether the Assistant is part of LifeBuckets. If it is, say whether its replies should be evaluated. Decide how the owner's view of usefulness is captured. |
| 07 Planning | The old acceptance IDs Planning handed over (S1-01–09 with the `npm run test:e2e` gate, Sprint 003's list, S005-AC01–07) are adopted here. No current work item covers re-running or extending the tests. When an open decision is made, ask 04 for its criteria before planning the work. |
| 08 Detailed Design | LB-004 and the LB-004 screen scenario give an outdated row order; the code shows circle, square, code, name. Say whether LB-007 should mention the Assistant link. On the Gherkin scenarios, 04 proposes retiring them as executable specifications: the criteria here state the behavior, and Playwright tests named with criterion IDs check it. Pablo decides. |
| 09 Build and Test | Fix the taxonomy path in `e2e/app.spec.ts` and the two scripts. Stop test runs from writing screenshots into the old `docs/09-…` folders. Make skipped Assistant checks visible in the gate. Re-run all suites on a supported Node version and record the results. Consider putting criteria IDs in test titles. |
| 10 Review and Release | No sprint has had an independent reproduction. Sprint 001's handoff is still pending. |
| 00 Governance | Test code writes into the old `docs/` tree, as well as reading `taxonomy.json` from it. Any plan to retire or move old folders must account for both. |

## Open questions for the owner

1. Do these criteria describe what you expect of LifeBuckets? They stay proposals until you review them.
2. Should the Assistant's replies be judged at all, and if so, on what: usefulness, accuracy, tone, cost?
3. Are the screenshots that tests produce evidence to keep, or regenerated output that belongs outside `docs/`? Until that is settled, two pages here link to them in place, so a test run changes what those pages show.
4. Do Safari, Firefox or your phone need to be checked before the next release?
