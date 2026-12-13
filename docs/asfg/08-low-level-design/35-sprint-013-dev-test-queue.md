# SPRINT-013: where the dev-test queue goes

This page is 08's recommendation on where the findings from SPRINT-012's dev test belong: inside SPRINT-013 or after it. There are five findings from Pablo and the team (F1 to F5) and nine comments from the first tester (R1 to R9). Pablo wants the sprint to be "primarily about improving the security & privacy experience", so the test for each item is whether it serves that goal or only polishes the daily screens. Pablo chooses at sprint planning.

**Status.** Proposed by ASFG-08, 13 December 2026, for 07's [SPRINT-013 brief](../07-planning/44-sprint-013-planning-brief.md). Sizes are 09's, from its reading of the code at `e7eb7f9` (09's feasibility note "02-sizes", 13 December): S is up to 2 hours, M half a day, L a day or more, tests included. Nothing is decided or built. Each item's evidence, cause and spec answer are in 08's note "asfg-08-sprint-012-dev-test-feedback" in Team 001's shared notes. GUI 27 row 3a (F3) is already written; the other spec changes wait for scope.

```mermaid
flowchart LR
    q["Dev-test queue"] --> t["Inside SPRINT-013:<br/>trust lane and quick fixes"]
    q --> d["Next sprint:<br/>daily screens"]
    q --> p["Parked for planning:<br/>product ideas"]
    t --- t1["F1 · F2 · F3 with R1 · F5 · F4a<br/>R2 · R4 · R7"]
    d --- d1["R3 with R6 · R8a"]
    p --- p1["R5 · R8b · R9"]
```

*Figure: 08's pick, option B. Control, honesty and credentials go in, with the first tester's three quickest fixes; the larger screen work waits.*

## The items

| ID | What | Why it fits SPRINT-013, or doesn't | 09's size | Redone by the hybrid work? |
| --- | --- | --- | --- | --- |
| F1 | Register by an existing member shows "You already have an account…" | Honest account messaging, and the new registration must be idempotent too | S | No |
| F2 | A way to sign out, or reach the account panel, from ☰ | "Meaningful control": Disconnect is being redesigned for two permissions, so its entry point should be findable | M | No: the panel's Disconnect item changes later, not this row |
| F3, R1 | No Sync now in local mode; Connect only when allowed and online | An honest Connect invitation. The button and its gate stay; only the screen it opens becomes the four steps | S | No |
| F5 | OAuth codes in Cloud Run request logs | §9.5: no credentials in logs. The callback already redirects to a clean URL; the code shows only in Cloud Run's own request log, so the fix is 11's log exclusion, plus one test by 09 | S | No: drive.file keeps the callback |
| F4a | A log reason where the upload resume gives up | Diagnostics for Connect's upload | S (M if the reason must reach the server log) | No |
| R7 | Close's rows as a full-width list | Daily usability; Close is used every evening, and it looks broken on a phone | M | No |
| R3, R6 | Marks name their bucket; "hold for more colors" | Usability and accessibility (GUI 08's existing pattern). About 13 callers must pass the bucket name | L | No |
| R2 | One line in ☰ when no day is open | Usability; the first tester read the menu as broken | S | No |
| R4 | A "what to do" line on the overview | Usability | S | No |
| R8a | The day's final counts on Closed | A small new piece, not a fix: the counts must survive the close and a reload | M | No |
| R5, R8b, R9 | Starter names ("Things"), analytics across days, planning ahead | Product decisions for 02, 03 and 07 | – | – |

## Options for Pablo

Nothing here waits on the hybrid gate (experiments A to G), so whatever Pablo takes in can go first or run alongside it. The whole queue is about 3 to 4 days.
- **A. The trust lane only.** F1, F2, F3 with R1, F5 and F4a, about 1.5 days. Everything else goes into the next sprint.
- **B. A, plus the first tester's quickest fixes (Rec.).** Adds R2 and R4 (S each) and R7 (M), about 2.5 days in all. The sprint stays primarily security and privacy. The first tester's most visible problems are fixed while the experiments run. R3 with R6 (L) and R8a (M, a new piece) wait for the next sprint.
- **C. Everything.** About 3 to 4 days, with R3 with R6 being the largest. It dilutes the sprint's focus most.

R5, R8b and R9 stay parked in every option: they are product questions, not fixes. 08 writes the spec changes for whatever Pablo takes in: GUI 22 for F2 and R2, GUI 18 for R4, GUI 09 for R7, GUI 02 for R3 and R6, GUI 10 for R8a. They go in 08's SPRINT-013 task table. F5's log exclusion is 11's.
