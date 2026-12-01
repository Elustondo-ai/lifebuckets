# Sprint 006 review: evidence and method

This page supports the [Sprint 006 review](sprint-006-review.md). It lists the suites re-run, the code read and probed for each security concern 00 Governance named, and what the review did not cover. Both passes were on 30 November 2026: the first found the issues, and the second checked 09's fixes.

```mermaid
flowchart LR
    code["Code read: server,<br/>browser, release script"] --> sec["Six security<br/>focus areas"]
    suites["Seven suites, re-run<br/>on Node 22 twice"] --> sec
    sec --> f["Findings M1, L1 to L5, N1;<br/>five fixed, two open"]
    probes["Scratch probes of<br/>gaps, then of fixes"] --> f
    classDef ev fill:#e0f2fe,stroke:#0369a1,color:#1f2937
    class code,suites,probes ev
```

*Figure: Three kinds of evidence. Probes confirmed M1, L1, L3 and L4, then the M1, L1 and L3 fixes. The rest rests on reading the code and its tests.*

## Suites re-run

Both passes used Node 22.23.5 and OpenJDK 21 against the simulated Google, with no live Google or cloud call. Every result matches 09's report.

| Suite | Command | First pass | After fixes |
| --- | --- | --- | --- |
| Typecheck | `npm run typecheck` | Pass | Pass |
| Unit | `npm run test:unit` | 32 of 32 | 32 of 32 |
| Python | `server/.venv/bin/python -m pytest server/tests -q` | 176 of 176 | 194 of 194 |
| Production configuration | `node --test e2e/chatkit/production-config.test.mjs` | 3 of 3 | 3 of 3 |
| Rules | `npm run test:rules` | 4 of 4 | 4 of 4 |
| Build and browser | `npm run test:e2e` | 27 passed, 1 skipped | 28 passed, 1 skipped |

The skipped test is `e2e/chatkit/hosted.spec.ts`, which needs the hosted app. This machine's default Node is 26, outside the project's supported `>=22.12 <25`, and the emulator suites fail without Java on the PATH. Both were set by hand.

## Security focus areas, current tree

| Area | Result | Evidence |
| --- | --- | --- |
| Ownership check | Holds; L1 fixed | `owns()` (`server/tracker.py:670`) needs a Sheets file with exactly one owner whose email matches, ignoring case, with the `permissions.list` fallback. `sharingUser` appears nowhere, and shared drives fail for lack of owners. `server/app.py:104` needs a verified email from Google sign-in in production. Tests refuse six kinds of sheet, a second account with the same email, and unverified or password sign-ins. |
| Browser cannot choose the sheet | Holds | After linking, the uid alone picks the sheet (`server/tracker.py:690`). Bodies must have exactly the listed fields, and query strings are refused (`server/app.py:112`, `:158`). Tests send another sheet ID, range, column and value. |
| Production refuses simulations | Holds | In production, `configured_app` (`server/app.py:355`) requires the Google tracker, the Firestore link store and a service-account address, and refuses emulator settings. Other runs refuse real Google. The test-only routes exist only with the simulation. |
| No token or tracker data leaks | Holds; L3, N1 fixed | Google errors keep a status and at most a reason code (`server/tracker.py:84`), and no answer carries a Google body. The log line has the route, code and status only. A canary test covers responses and logs, and a browser test scans storage. The Assistant route is unchanged and gets no rows. |
| Write guards | Holds; M1 fixed | Each write reads afresh under the sheet's lock, held until every call on the sheet ends (`server/tracker.py:641`). The row is found by Item ID, and an unknown, stale or missing cell answers 409. Colors go in as numbers with `RAW`, and Google must report exactly that cell. Close day re-checks the header and open day, clears `F2:F1000`, then B1. |
| Firestore grant | Holds in code | The link store refuses any database but `lifebuckets-links` (`server/tracker.py:521`). The release script grants `roles/datastore.user` on a condition naming that database, in the form Google documents. Its rules deny all browser access, and the rules test proves it. The live project is not yet checked. |

## 09's notes and the limits of this review

09's notes: the gate and the rules test each load the link rules themselves (1, confirmed); the rules deploy has never run (2) and the real Google client has met only fakes (3), both under "Before release"; the late write (4) is fixed as M1; the removed tests (5) covered the old Firestore cache; and the deviations (6) change no security property.
Residual risk: a Google call that never ends now holds its sheet's lock, so later writes to that sheet wait. That is the safe side of M1.
The probes were throwaway scripts outside the repository, run against the tracker module. The browser UI was not inspected visually, and the 26 companion Markdown files were checked only against the 50-line limit. Nothing ran against real Google, the hosted app or a cloud project.
