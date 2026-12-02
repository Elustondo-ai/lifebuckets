# Actual: logs reach production; usage and spend unmeasured

![Slide 2: five signals at the snapshot, from seen on release 1 to not measured.](slide.svg)

What can we show works today? One real improvement since September: the server's own log lines now reach production.

In November I inferred that the server's log lines were being dropped, because no log level was set. Sprint 006 fixed that. The LifeBuckets loggers now write at INFO, and 10's review lists the fix as finding L3. On release 1, the hosted record says the logs show seven single-cell writes to Pablo's sheet. That comes from 00's report. Neither 11 nor I read Cloud Logging, and nobody has reported the chat duration line yet.

Failures are now named on screen. AC12 passes in the simulated test suites: each failure gets one named message, nothing is written, and nothing is queued for later. No failure has been seen on the hosted app, so we don't know yet how often they happen.

Pablo is still the main source of feedback. His hosted walk-through, AC15, is half done on release 1: linking, the map, a color written to the sheet, and a sheet edit showing after a reload. Version history, the overnight step, Close day, offline and a second account are still to do.

One signal I asked to watch is gone: the count of unsent edits. Sprint 006 saves colors in the user's own tracker sheet, and the footer now says so. The new code reads the old local store only to clear it at sign-out. Whether September's 18 unsent edits still exist on that device is unknown.

Nothing yet measures latency, error rates, usage or spend, and there is no budget alert. 11 flagged the same gap.

My own pages 01 to 04 describe the September baseline, so they are stale on logging and unsent edits.

## Fine print

- **Logger.** [`server/app.py`](../../../../../../../server/app.py), lines 35 to 44 at `7a92fb4`, added in `14558e7`. *Current; code reading.*
- **Review finding L3.** 10's [Sprint 006 review](../../../../../10-document-review-and-release/sprint-006-review.md): "Fixed", probed under uvicorn's settings. *Current; an AI reviewer that did not build the change.*
- **Release 1 log lines.** 11's [page 16](../../../../../11-operational-reality-devops-and-user-acceptance/16-sprint-006-tracker-release.md), AC15 step 2, as 00 reports; 11 inspected nothing live. *Reported; ASFG-12 did not observe it.*
- **AC12 and AC15.** 00's [Sprint 006 review](../../../../../00-governance/01-sprint-006-sprint-review.md), uncommitted at the snapshot: AC12 PASS on the suites, AC15 UNVERIFIED. *Current; draft.*
- **Footer.** [`app/routes/home.tsx`](../../../../../../../app/routes/home.tsx), lines 61 to 64; the old store is cleared in [`app/data/client.ts`](../../../../../../../app/data/client.ts), line 126. *Code reading. What happened to the 18 edits is inferred, not checked.*
- **Unmeasured.** 11's [risk F](../../../../../11-operational-reality-devops-and-user-acceptance/07-operational-risks.md) and its [handoff to 12](../../../../../11-operational-reality-devops-and-user-acceptance/09-open-questions-and-handoffs.md). *Current.*
- **Stale pages.** Stage 12's [observability today](../../../../01-observability-today.md) (log lines) and [lesson L3](../../../../03-lessons-delivery-and-verification.md#l3--unsent-edits-pile-up-with-no-path-to-the-server), both against `5737a9b`. *Stale.*
- **Limits.** ASFG-12 inspected no live service, log or billing account.
