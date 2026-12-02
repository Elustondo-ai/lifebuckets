# Sprint 006 screen fixes review: evidence and method

This page supports the [Sprint 006 screen fixes review](sprint-006-screen-fixes-review.md). It lists the suites re-run, the probes of the new service worker, and what the review did not cover. Everything ran on 2 December 2026 on this machine, against the simulated Google, with no Google, Hosting or cloud call.

```mermaid
flowchart LR
    code["Diff read against<br/>08's page 27"] --> c["Five concerns<br/>from 00"]
    suites["Seven suites<br/>on Node 24"] --> c
    probes["Worker sandbox and<br/>three-tab browser probe"] --> c
    c --> f["Findings L1, N1, N2;<br/>none blocks a commit"]
    classDef ev fill:#e0f2fe,stroke:#0369a1,color:#1f2937
    class code,suites,probes ev
```

*Figure: Three kinds of evidence. The probes cover fix 5, the one change the suites check least.*

## Suites re-run

Node 24.23.0, which the project's `>=22.12 <25` supports, with OpenJDK 21 for the emulators. The 37 files hashed the same before and after the runs.

| Suite | Command | Result |
| --- | --- | --- |
| Typecheck | `npm run typecheck` | Pass |
| Build | `npm run build` | Pass; worker version `0423644b7d60c822` |
| Unit | `npm run test:unit` | 35 of 35 |
| Python | `server/.venv/bin/python -m pytest server/tests -q` | 198 of 198 |
| Production configuration | `node --test e2e/chatkit/production-config.test.mjs` | 3 of 3 |
| Rules | `npm run test:rules` | 4 of 4 |
| Browser | `npm run test:e2e` | 32 passed, 1 skipped |

The skipped test is `e2e/chatkit/hosted.spec.ts`, which needs the hosted app. The suites include every new test page 27 names, and the earlier AC01 to AC15 tests pass unchanged.

## Probes

- **The worker in a sandbox.** The generated `build/client/sw.js` ran in a Node VM with fake caches and fetch, and passed 21 checks. Install precaches and skips waiting. Successive activations keep exactly the current and the previous release, starting from the old worker's cache. Pages try the network with `no-cache`. A hung network falls back to the saved shell after 3,004 ms, and offline or a 503 also fall back. `/api/tracker`, `/api/chatkit`, `/assistant`, `/sw.js`, POST and other origins are not intercepted. Assets come from either kept release, and nothing is cached at fetch time.
- **Three tabs in Chromium.** On one trusted profile, release 2 removed the Assistant file from the server. The reloaded tab showed release 2, and the other two showed the Reload notice. After 5 more seconds, one of them still had its page, so it had not reloaded itself. That tab, still on release 1, opened the Assistant from release 1's kept files. No cache held an `/api/` address. Release 3 then dropped release 1's files, and the third tab hit N2: a 404, then React Router reloaded it onto release 3's map. The build files were restored and re-hashed afterwards.
- **The earlier review's list.** All 54 hashes in [the November list](evidence/sprint-006-reviewed-files-sha256.txt) match commits `14558e7` and `c272413`. So the released code is the code reviewed then.

## Limits

The probes were throwaway scripts outside the repository. The screens were not inspected visually, so the numbered steps and the Copy button rest on the browser test's measurements. The 18 changed companion pages were checked only against the 50-line limit, and all pass. On Hosting, a dropped file returns `index.html` through the catch-all rewrite rather than a 404, so N2's failed load looks different there, but it is likely recovered the same way (*inferred*). The release that ships this fix was not probed, because that would need the old build.
