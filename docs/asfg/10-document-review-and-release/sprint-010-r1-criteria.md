# Sprint 010 R1: the 31 criteria

This page grades each SPRINT-010 criterion for the [R1 review](sprint-010-r1-review.md). The exact texts are in `.asfg/sprint.json` (SHA-256 `b631feec…`) and on 04's [page 19](../04-benchmarks-and-eval-strategy/19-sprint-010-criteria.md). A PASS needs two things: the named tests passed when 10 ran them at `e02b05a` on Node v24.23.0 ([logs](evidence/sprint-010-r1/README.md)), and the code read against the criterion agrees. "Py" is the Python suite, "Br" the browser suite and "Unit" the unit suite.

```mermaid
flowchart LR
    pass["PASS 20<br/>AC01–06, 08, 10–12, 16, 17,<br/>19–22, 24, 25, 30, 32"]
    fail["FAIL 8<br/>AC09, 13, 23, 26–29, 31"]
    unv["UNVERIFIED 3<br/>AC14, 15, 33"]
    all["31 criteria"] --> pass & fail & unv
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef bad fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    classDef wait fill:#fef3c7,stroke:#b45309,color:#1f2937
    class pass ok
    class fail bad
    class unv wait
```

*Figure: The 31 criteria by result. Each FAIL is one of the review's findings; each UNVERIFIED needs Pablo on dev or a release.*

| Criterion | Result | Evidence | Gap |
| --- | --- | --- | --- |
| AC01 New day, Open today | PASS | Py DC-02; Br DC-02, DC-23, GS-08; `NewDay.tsx:17-18` opens the device's date at Awareness | — |
| AC02 Rows 1 to 1012 | PASS | `BLOCK_RANGE` A1:B13, revision + 1 in `cycle()` (`tracker.py:1135`); `changes()` leaves the revision alone (`:1199`); Py DC-01, DC-09, DC-30; Br DC-06/07 | — |
| AC03 Phase events only | PASS | Server branches in `cycle()`; Undo refused with marks or a kept reflection; Py DC-10, DC-11; Br DC-09, DC-11, GS-29 | — |
| AC04 Stale moves, no retry | PASS | 409 `changed`; `moveDay` online only, never queued (`client.ts:380-403`); Py DC-07, DC-08, DC-17; Br DC-06/07, DC-17, unconfirmed move | No unit test of `client.ts` |
| AC05 Page on load | PASS | `model.ts:83-95`; Unit page-06 cases; Py DC-04, DC-05; Br DC-03 to DC-05 | — |
| AC06 Tap to step, 44 px | PASS | `ColorPicker.tsx:51-61`; first `from` kept (`queue.ts:48`); Br GS-01, 02, 04 to 07; Unit GS-03 | — |
| AC08 Do list | PASS | `DoList.tsx`; Br GS-12, GS-13 | — |
| AC09 Close checks | FAIL | Order right (save, read, close drains again); Py DC-22; Br DC-27 | M1: the counts check is skipped when changes waited |
| AC10 Closed, tomorrow, window | PASS | `invalid_request` with a day open (`tracker.py` else branch), `invalid_date` outside the window; Py DC-04, DC-05; Br DC-05, DC-21 | — |
| AC11 Trusted, offline, sign-out | PASS | Queue and copy saved only when trusted (`client.ts:212`); sign-out drains, then asks (`:406-412`); Br DC-12, DC-13, DC-29 | L2: no sign-out test; L5 |
| AC12 Old tab switchover | PASS | Old A1:B1 path in `cycle()`; Py DC-14, DC-15, DC-18; Br switchover | — |
| AC13 Suites and coverage | FAIL | All seven suites pass on Node v24.23.0; every DC at 08's level and every GS-01 to GS-29 is named by a test | L2: DC-30's browser parts partly unasserted |
| AC14 Pablo's day on dev | UNVERIFIED | Not run: needs Pablo on dev after R2 | 11's record |
| AC15 Production after AC14 | UNVERIFIED | `main` is unchanged | Waits for AC14 |
| AC16 Check-in privacy | PASS | Rows 8 to 12 as text; sent to the help only on Feel (`valid_ask`, `app.py:215`); logs carry codes only; Py DC-20, canary test; Br DC-20 | — |
| AC17 History, 20 columns | PASS | `history_rows` (`tracker.py:395`), one batch in `_end_day` (`:1301`), orphan reflection row; Py DC-16, DC-21; Br DC-21, unfinished close | — |
| AC19 A closed day is final | PASS | 409 `already_closed`; Py DC-05; Br DC-05, DC-21 | — |
| AC20 Tabs and rows | PASS | Py DC-19, `test_s009_ac20_…` allows only addSheet, updateCells, appendCells, appendDimension | N1: the grid grows for reflections |
| AC21 Awareness | PASS | `Awareness.tsx:10-63`, never trimmed, "No reason recorded"; Br DC-23, GS-11, GS-29 | — |
| AC22 Sliders and note | PASS | 0 to 10 whole numbers or null (`app.py:155`); migration kept before the note (`tracker.py:285`); Br GS-20, DC-20; Py DC-31 | — |
| AC23 A to G and meanings | FAIL | Meanings and "p of c planned"; no parent color (`Plan.tsx:32-72`); Br GS-09, GS-24 | L1: no color key on the tree |
| AC24 Detailed thinking | PASS | Order and orphan naming (`Thinking.tsx:9-17`); no Not today in a workspace (`Workspace.tsx`); Py DC-30; Br GS-22, GS-23 | No test that a workspace lacks Not today |
| AC25 Same workspace | PASS | `Workspace.tsx:62-92`; Br GS-21/DC-24 | Sizes not measured |
| AC26 Steps and views | FAIL | Steps in the address, views with Return only; Br DC-23, DC-24, GS-22 | M2: a step inside a view breaks Return |
| AC27 Queue and chip | FAIL | Timing, 25 changes or 16 KB, one in flight, 4 s apart (`queue.ts:55-69`); Unit timing tests; Br DC-25, DC-29, AC27 untrusted | L3: chip count; L2: weak storage check |
| AC28 Retries and refusals | FAIL | 5/10/20/40/80 s then Paused; 429 waits 60 s; 401 refresh; resend counts as saved (`tracker.py` `changes()`); Br DC-26, DC-28 | L4: Sync now after the third 429 |
| AC29 Close sends first | FAIL | "Saving n changes…", an unseen refusal stops Close (`client.ts:385-391`); Br DC-27 ×2 | M1: checks skipped after a send |
| AC30 Circle meanings | PASS | Counts use the Day cell only; done-but-red line (`Workspace.tsx:84-85`); Br GS-23, GS-28 | — |
| AC31 Assistant bar and help | FAIL | Owner-only, read-only, 8 KB, `store=False`, no Google token; one bar; field mics stay in their field; Py `test_chat.py`; Br GS-26, GS-27 | M3: data the screen doesn't show |
| AC32 What each phase lists | PASS | Tree only as a view from the menu or address; Br GS-14; Unit GS-14 | — |
| AC33 20 taps on dev | UNVERIFIED | Br DC-25 shows batches with no 429 under simulation only | Pablo on dev after R2 |
