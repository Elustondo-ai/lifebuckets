# Sprint 010 R1: evidence and method

This page supports the [R1 review](sprint-010-r1-review.md). It lists the suites ASFG-10 repeated, how the code was read, and what the review did not cover. Everything ran on 10 December 2026 on this machine, with the simulated Google, tracker and provider. No Google, OpenAI or cloud call was made, and nothing was pushed.

```mermaid
flowchart LR
    run["10 repeats the seven suites<br/>on Node v24.23.0, logs kept"] --> grade["Grades for<br/>the 31 criteria"]
    srv["10 reads the server:<br/>batch, History, ask route"] --> grade
    help["Two read-only helpers:<br/>device queue and screens"] --> chk["10 checks each finding<br/>in the code"] --> grade
    classDef ev fill:#e0f2fe,stroke:#0369a1,color:#1f2937
    class run,srv,help,chk ev
```

*Figure: Three sources of evidence. A helper's finding counts only after 10 has confirmed it in the code.*

## Suites repeated

The run was 19:58 to 20:01 UTC at `e02b05a`, with a clean tree, Node v24.23.0, npm 11.21.3, OpenJDK 21.0.13.1, Python 3.13.18 and Playwright 1.63.0. Every tracked file hashed the same before and after, and the tree stayed clean.

| Suite | Command | Result |
| --- | --- | --- |
| Typecheck and build | `npm run typecheck`, `npm run build` | Both exit 0 |
| Unit | `npm run test:unit` | 104 passed, 8 files |
| Production configuration | `node --test e2e/chatkit/production-config.test.mjs` | 5 passed |
| Python | `server/.venv/bin/python -m pytest server/tests -q` | 339 passed |
| Rules | `npm run test:rules` | 4 passed |
| Browser | `npm run test:e2e`, as written, with Playwright's Chromium in `.cache/browsers` | 82 passed, 1 skipped |

The skipped test is `e2e/chatkit/hosted.spec.ts`, which is opt-in and needs a hosted environment. These counts match 09's [final run](../09-build-and-test-cycle/evidence/sprint-010/t5-t9-final-run.md). The [logs](evidence/sprint-010-r1/README.md) are kept unedited, except that the home folder is shortened to `~`.

## How the code was read

- **The server**, read by 10: `cycle()`, `changes()`, `history_rows` and `_end_day` in `server/tracker.py`, and in `server/app.py` the batch and ask routes, their checks and what they log.
- **Coverage**: every DC scenario at the level 08's page names, and every GS id in the GUI pages, matched to test names. Only DC-30's browser parts fall short (L2).
- **The device queue and the screens** were read by two helper agents, with no edits and no runs. I confirmed M1, M2, M3, L1, L2, L3 and L4 in the code myself. L5 is inferred from the code and was not run.
- **Not graded, passed to 09 unverified:**
  - Detailed thinking's list isn't rebuilt after Back from Do.
  - "A–G planning ✓" always opens category G.
  - A deselected `?item=` still opens its step.
  - Text typed while dictating can be overwritten.
  - After Return, focus doesn't go back to the control that opened the view.
  - "Planned ahead" appears twice on Do and Close.
  - A send that landed unconfirmed and was then retapped can show a false Not saved.
  - Two trusted tabs can overwrite each other's saved queue.

## Limits

- **Independence.** The reviewer is the same ASFG-10 chat that reviewed Sprints 006 and 009, an AI agent that wrote none of this code.
- **No real services.** Nothing ran against real Google Sheets, a phone or dev, so AC14, AC15 and AC33 stay unverified.
- **Layout.** The screens were not inspected visually; sizes rest on GS-07's measurements.
- **Sprint state.** It reached Git after T5 to T9, so Git can't show when the sprint was started.
- **Pablo's real History.** The rule that a 15-column History with no rows below its header becomes 20 columns comes from 05's page 22 and the code; it was not checked against the real tracker.
