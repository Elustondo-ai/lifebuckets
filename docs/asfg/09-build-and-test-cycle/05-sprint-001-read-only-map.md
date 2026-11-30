# Sprint 001: the read-only life map

Sprint 001 gave the owner their first screen: a read-only map of seven life categories and 49 luckets, each lucket carrying a condition and an action color, for one explicit business day.
It had to work offline on a trusted device and leave no personal data behind after sign-out. This page summarizes how that was tested on 10–11 September 2026.

<img src="images/sprint-001-collapsed-420.png" width="260" alt="LifeBuckets at 420 pixels wide: a dark green header with the date Wednesday, Sep 9 and a P avatar, seven collapsed category rows A Life to G Fun with lucket counts, and three status lines at the bottom.">

*Figure: The collapsed map at 420 px, captured by the Sprint 001 browser test from synthetic emulator data. Colors are illustrative. The current app looks different: Sprint 003 replaced the counts with status matrices and the green theme with gray. Copy of `docs/09-build-and-test/sprint-001-evidence/collapsed-420.png` at commit `5737a9b`.*

## The run

Implementer tests ran against an uncommitted working tree on base `b967e41`, with every tested file hashed in a [source manifest](evidence/sprint-001-source-sha256.txt). That base is not in this repository.

Environment: local emulators under `demo-lifebuckets`, loopback only, Node 24.19.0, Chromium 153 through Playwright 1.63.

Results: typecheck passed, 7 unit tests, 3 rules suites and 11 browser tests in 13.5 seconds. The runtime audit found nothing; the full audit found 9 moderate issues in local tooling ([details](evidence/sprint-001-dependency-audit.json)).

## What the acceptance gates checked

| Gate | Observed by the implementer |
| --- | --- |
| S1-01 Content | Codes, names, order and counts; several categories open at once |
| S1-02 Layout | 320 and 1440 px without horizontal overflow; long text wraps |
| S1-03 Keyboard | Expansion by keyboard, separate accessible labels, visible outlines |
| S1-04 Business day | An older explicit date survives offline restart, time-zone change and a later clock |
| S1-05 Offline | A new browser process with the same profile reopens the map offline |
| S1-06 Failures | Empty data, missing day, malformed rows, evicted cache, no IndexedDB, session-only reload |
| S1-07 Ownership | Own reads succeed; other owners, anonymous reads and all writes denied |
| S1-08 Sign-out | Multi-tab sign-out removes the map; a held IndexedDB blocks switching until cleanup retries |
| S1-09 Delivery | Pinned dependencies, setup guide, local gate and evidence present |

## Corrections found by testing

- Cache eviction could wait forever while the browser reported a connection; a bounded "cache unavailable" state fixed it.
- Unavailable storage was not reliably reported; explicit storage probing fixed it.
- A failed read could be overwritten by a later listener; read failures are now latched.

## Limits the record states

No Safari, Firefox or physical phone, no live deployment and no personal data. Cached data is a convenience, not encrypted storage, and server-side revocation cannot be detected while offline.
Sources at commit `5737a9b`: `docs/09-build-and-test/sprint-001-delivered-scope.md` and `sprint-001-test-report.md`; the raw logs and offline screenshot are in `docs/09-build-and-test/sprint-001-evidence/`.
