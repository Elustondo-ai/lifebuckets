# Evidence kept from Sprints 001 and 002

These screenshots and logs show the life map as the September 2026 sprints left it, running against synthetic accounts on the local emulators. They are kept so the record survives after the old folders are deleted.
Each file is an exact copy taken at commit `5737a9b`. The Build and Test stage holds its own copies of a few others ([`docs/asfg/09-build-and-test-cycle/`](../09-build-and-test-cycle/README.md)).

![Sprint 001 life map at 1440 pixels wide on a dark green theme. Categories A Life and C Work are expanded. Each lucket row shows its code, a colored square, a colored circle and its name. Collapsed rows show a lucket count and a chevron.](evidence/sprint-001/expanded-1440.png)

*Sprint 001, desktop, expanded, synthetic account with sample colors. This is the early design: dark green, counts and chevrons, and condition drawn as the square, which Sprint 003 later reversed ([design origins](16-life-map-design-origins.md)). Copied from `docs/09-build-and-test/sprint-001-evidence/expanded-1440.png`.*

![Sprint 002 life map reopened offline after a browser restart, on the same dark theme. Category C Work is expanded with blank square and circle outlines. The footer reads "Offline · previously loaded data" and "Remembered on this trusted device".](evidence/sprint-002/offline-restart.png)

*Sprint 002, offline reopen on a trusted device, synthetic account with no colors recorded. Copied from `docs/09-build-and-test/sprint-002-evidence/offline-restart.png`.*

## The rest of the set

| File in [`evidence/`](evidence/) | What it shows |
| --- | --- |
| `sprint-001/expanded-320.png` | Expanded map at 320 px, the narrowest width checked |
| `sprint-001/offline-restart.png` | Offline reopen; the test report called it "the actual cached view" |
| `sprint-001/browser-run.log.txt` | `npm run test:e2e`: 11 Playwright tests passed in 13.5 s |
| `sprint-001/rules-run.log.txt` | `npm run test:rules`: the 3 Firestore ownership and write-denial tests passed |
| `sprint-001/runtime-audit.json` | `npm audit --omit=dev`: 0 vulnerabilities across 95 production dependencies (970 in total) |
| `sprint-002/collapsed-420.png`, `expanded-320.png`, `expanded-1440.png` | The map after local color editing arrived |
| `sprint-002/browser-run.log.txt` | 18 Playwright tests passed in 18.7 s |
| `sprint-002/rules-run.log.txt` | The same 3 rules tests passed again |
| `production-config/browser-run.log.txt` | After the production configuration change on 2026-09-11, 18 tests passed in 18.9 s |

The `.log` files were renamed to `.log.txt` because the ownership check accepts only that form. Their content is unchanged.

## Limits

These are records of runs on one machine in September 2026, written by the implementing agent. They are not re-runs.
All of these screenshots predate Sprint 003's matrix, gray theme and shape swap, and none of them shows the Assistant link.
Sources: `docs/09-build-and-test/sprint-001-test-report.md`, `sprint-002-report.md` and `production-config-progress.md` at commit `5737a9b`.
