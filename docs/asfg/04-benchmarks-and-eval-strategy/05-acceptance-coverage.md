# Acceptance coverage

This page compares the criteria with the tests in the repository and with the results last recorded for them.
Subject: the LifeBuckets application at commit `5737a9b`. Tests: *code shows*, read on 30 November 2026. Results: *documents report*, from September 2026. Nothing was re-run.

```mermaid
flowchart LR
    m["Map, rows, header"] --> app["e2e/app.spec.ts"]
    x["Category matrix"] --> mx["e2e/matrix.spec.ts"]
    d["Open day, offline,<br/>sign-out"] --> app
    d --> unit["Vitest: 18 unit tests"]
    own["Ownership"] --> rules["tests/rules: 3 tests"]
    e["Local editing"] --> col["e2e/colors.spec.ts"]
    e --> unit
    c["Assistant, dictation"] --> py["server/tests: pytest"]
    c --> ck["e2e/chatkit: skipped<br/>unless a chat server runs"]
    c --> live["Live and hosted checks<br/>by people, once"]
    u["Usefulness"] --> none["No evidence"]
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef risk fill:#fef3c7,stroke:#b45309,color:#1f2937
    classDef manual fill:#e0e7ff,stroke:#4338ca,color:#1f2937
    classDef gap fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    class mx,unit,rules,col,py ok
    class app,ck risk
    class live manual
    class none gap
```

*Figure: Which tests check which criteria. Green: automated and last reported passing. Amber: automated, but likely to fail or be skipped today. Blue: done by people. Red: nothing.*

| Criteria | What checks them (code shows) | Last recorded result (documents report) | Gaps |
| --- | --- | --- | --- |
| Map, expansion, narrow screens, header | `app.spec.ts`: taxonomy, keyboard, 320 and 1440 px overflow | Passed in Sprints 003–005 | The test reads `taxonomy.json` from a folder that no longer exists, so it would fail now (*inferred*) |
| Row order | No assertion of the order inside a row was found | Visual check in Sprint 003 | Not automated |
| Condition and action | `colors.spec.ts`, `map.test.ts`, `app.spec.ts` labels | Passed | — |
| Category matrix | `matrix.spec.ts`: 0, 1, 10 and 11 luckets, order, states, alignment | Passed in Sprint 003 | — |
| Open day | `app.spec.ts` restart with a later clock and another time zone; `model.test.ts` | Passed | Midnight passing while the app stays open is not simulated |
| Offline and sign-out | `app.spec.ts`: restart, eviction, unsupported storage, session-only, tabs, blocked cleanup | Passed | Only Chromium; no Safari, Firefox or physical phone |
| Ownership | `tests/rules/ownership.test.mjs` on the emulator | 3 passed | Production rules were not inspected here |
| Local editing | `colors.spec.ts` (7) and `local-colors.test.ts` (7) | Passed | Long-suspended tabs and combined storage faults untested |
| Assistant | `test_chat.py`, `test_hosted.py`; `assistant.spec.ts`, `hosted.spec.ts` | 33 Python tests and the browser check passed (Sprint 005); live GPT once, hosted once | The browser checks skip unless a chat server is running |
| Dictation | Python dictation tests; microphone visible in `assistant.spec.ts` | Passed with the simulated provider; one live desktop transcription | Phone check pending; no accessible name |

## Intended, actual and planned

- **Intended.** The criteria on the previous pages. None is approved, so the baseline is a proposal.
- **Actual.** Every automated criterion was last reported passing in September 2026, by the implementing agent. The taxonomy folder was renamed at some point before this repository's history begins (3 November 2026). Whether the suites pass at `5737a9b` is unknown; the browser suite probably fails while seeding (*inferred*).
- **Planned.** No current Stage 07 work item covers re-running or extending the tests. Planning's [delivery gaps](../07-planning/02-delivery-gaps.md) record the broken gate and the missing independent review as gaps, without a scheduled work item. Unknown.
