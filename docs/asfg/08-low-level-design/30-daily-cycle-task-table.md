# The daily cycle: task table for 09

This page is 08's task table for the proposed daily-cycle sprint. It checks the scope Planning derived on [page 24](../07-planning/24-daily-cycle-sprint-proposal.md) against today's code, names the files inside its two new folders, and says which spec and scenario each task builds to. The criteria are 04's S009-AC01 to AC20 on its [page 16](../04-benchmarks-and-eval-strategy/16-daily-cycle-criteria.md).
**Status.** ASFG-08, 9 December 2026, at Pablo's request. Nothing is built. It confirms page 24's 57 paths, adds one it missed, `app/features/life-map/README.md`, and names the 20 files inside the two new folders: 58 files in all, 38 that exist and 20 new. An independent review on 9 December found the fixes below; see [page 31](31-daily-cycle-spec-review.md).

```mermaid
flowchart LR
    um["UI model<br/>pages 02 to 08"] --> t1["T1 server<br/>tracker.py, app.py"]
    um --> t2["T2 browser data<br/>client.ts, model.ts"]
    gs["GUI specs<br/>pages 01 to 10"] --> t3["T3 screens<br/>daily-cycle/, life-map/"]
    t1 --> t2 --> t3 --> t4["T4 browser journeys<br/>e2e/daily-cycle/"]
    dc["DC-01 to DC-22"] -.-> t1 & t4
    gsx["GS scenarios"] -.-> t4
```

*Figure: Which specs feed which task. The server comes first, because every screen only sends a request and shows the tracker's answer.*

## What the code check found

- **All 37 existing paths on page 24 exist**, with their companion pages. The two new folders, `app/features/daily-cycle/` and `e2e/daily-cycle/`, don't exist yet.
- **Nothing else opens or closes a day.** A search of `app/`, `server/` and `e2e/` for the day routes, `openDay` and Close day finds only page 24's files, plus `app/data/local-colors.ts`, which is legacy: `client.ts` only calls its `clearLocalColors`, so it stays unchanged. The review found one more: `app/features/life-map/README.md` says the folder closes the day, so it joins T3.
- **No new scope or setting.** `server/tracker.py` already holds the `spreadsheets` scope that History's batchUpdate needs (line 27). Its date comes from `utc_today()`, which the `Tracker` reaches through `self.today`, so tests can fix it.
- **Unchanged:** `server/auth.py`, `firebase.json`, the rules, `.github/workflows/`, `app/shell/`, `app/features/assistant/`, `app/routes/assistant.tsx`, and the hosted and chat checks (`e2e/chatkit/hosted.spec.ts`, `server/tests/test_chat.py`, `server/tests/test_hosted.py`), none of which reads the map.

## The tasks

| # | Done when | Builds to | Exact paths |
| --- | --- | --- | --- |
| T1 | The cycle route, the block A1:B10, the switchover, History and the 409, 410 and 422 answers work against the simulated tracker; the DC scenarios that UI model page 08 marks Python pass | UI model 02 to 04, 07, 08 | Page 24's six `server/` paths |
| T2 | `view.cycle` comes only from `read`; one cycle action replaces `closeDay` and the automatic open; the next color for a tap; the saved copy holds the cycle; unit tests, including GS-03, pass | UI model 05, 06, 10; GUI 02 | Page 24's ten `app/data/` paths |
| T3 | Every screen matches its spec: the steps and action bars, the whole map only in Plan, tap-to-step and the palette, 44 × 44 px marks, and Close day gone from the account panel | GUI 01 to 10, 13 | Page 24's ten life-map, home and features paths, `app/features/life-map/README.md`, and the 16 below |
| T4 | Browser journeys cover the DC scenarios that UI model page 08 marks browser, and the GS scenarios, and the five existing suites reach the map through New day, Feel and Plan | UI model 08; GUI 14 to 16 | Page 24's eleven existing `e2e/` paths, and the four below |

**Inside `app/features/daily-cycle/`**, one component per screen group, each with its companion page: `README.md`; `DailyCycle.tsx` and `.md`, which picks the phase from `view.cycle` and draws the steps and action bars (GUI 01, 02); `NewDay.tsx` and `.md` (GUI 03, 04); `Feel.tsx` and `.md`, with the check-in (GUI 05, 06); `Plan.tsx` and `.md`, the counter around `LifeMap` (GUI 07); `DoList.tsx` and `.md` (GUI 08); `CloseDay.tsx` and `.md`, Close and Closed (GUI 09, 10); `cycle.css`; and `cycle.test.ts` and `.md`.
**Inside `e2e/daily-cycle/`:** `cycle.spec.ts` and `.md` for the browser DC scenarios, and `screens.spec.ts` and `.md` for GS-01, GS-02 and GS-04 to GS-14, which test S009-AC06 to AC08 and AC18; GS-03 is a unit test in T2's `model.test.ts` ([GUI 14](gui-specs/14-browser-scenarios.md)). Every lucket row on every screen carries `data-code` for these tests.

## Order and what is still open

T1, then T2, then T3, then T4, as page 24 says. The 44 px row layout is on [GUI 13](gui-specs/13-map-row-layout.md), and GUI 14 records the six small gaps between 04's wording and the specs, settled on 9 December. 06's checks on the dev copy, one edit per close and the History header, are the only hosted unknowns left.
