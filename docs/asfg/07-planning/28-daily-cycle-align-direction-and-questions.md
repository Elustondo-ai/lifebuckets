# Daily-cycle align brief, part 2: direction, constraints and questions

This is part 2 of the one brief for the daily-cycle sprint align. [Part 1](27-daily-cycle-align-brief.md) has the snapshot and the 17 commitment IDs. This page gives Pablo's direction as it is recorded, the constraints every reviewer works within, the question for each stage, and the tensions Planning already sees, which the reviewers check rather than assume.
**Status.** Written by ASFG-07 on 8 December 2026, at 00 Governance's request. The quotes below are word for word from the records named, which are 08's and 00's notes of Pablo's answers, not his own transcript.

```mermaid
flowchart LR
    d1["1 Dec · 02 page 07<br/>with no day open,<br/>the app opens the date"] -. "reversed by<br/>the proposal" .-> d8
    d4["4 Dec · release<br/>only from main"] --> d6["6 Dec · a push to dev<br/>or main deploys"] --> d8["8 Dec · colors, taps,<br/>Close gate, MVC,<br/>Assistant answers"]
```

*Figure: Pablo's direction by date. Newer explicit direction outranks older direction. Whether the tap-to-open rule is an explicit decision is one of 02's questions.*

## Pablo's direction, 8 December 2026

- **Colors and taps**, 08's page 29, question 2: "*Answered by Pablo on 8 December.* An Action square that is white is not planned; red, yellow or green is planned and still open; blue is done. A tap moves a square from white to yellow, green, then blue. Close's "Not today" writes green, and only red and yellow squares block Close day".
- **GQ-13:** "white goes to yellow, then green, then blue. Blue is final: a tap does nothing. Red only from the palette for now, which can always set any color". **GQ-14**, on whether Status circles step too: "both, in the same order". **GQ-03:** "the whole map. Page 02's row layout must follow".
- **GQ-06:** "C, green. It stays planned, and the UI model needs no change". **GQ-15:** "yes, only red and yellow need an outcome". **GQ-07:** "yes, the review is the confirmation".
- **MVC**, 08's UI model page 10: "Pablo set the rule on 8 December: every functional change follows MVC. The view sends an event, the model changes, and the change propagates to the screens."
- **Assistant, GQ-11:** "keep it, for a full chat. Also add a thin Assistant bar, a text field and a mic, to every screen". **GQ-17:** "only answer for now; acting needs its own design". **GQ-10:** "yes, hidden on every screen until a source exists".
- **00's relay, 8 December:** "Screens only send requests, and the tracker's answer changes them. The Assistant bar only answers."
- **Not recorded as Pablo's words:** rule 2, "A day opens only when the user taps "Open today" on New day", comes from page 29, which is "based on Pablo's spoken description". The UI model's questions 2 to 5 and Planning's decisions D1 to D4 are open.
- **Earlier direction still in force:** releases come only from `main`, Pablo's decision of 4 December (Sprint 006 closeout). A push to `dev` or `main` deploys with no approval click (SPRINT-008's objective). Sprint 006's carry-forward items are open.

## Constraints

- The proposal is not an active sprint. SPRINT-008 stays active, and nobody starts, stops or edits a sprint.
- The first pass is read-only. Each stage writes only in its own `docs/asfg/` folder and commits nothing.
- The tracker stays the only store, reached by the server as its runtime identity with no user OAuth (S006-AC11). Colors keep OD-01's numbers: 2 blue, 1 green, 0 white, -1 yellow, -2 red.
- The sprint branch is cut from `dev`. Work reaches production through `dev`, then `main`.
- Every changed source keeps its companion page. Pages stay within 50 lines, with no email address or token.

## The question for each stage

- **02 Purpose:** does a phased day serve the purpose, with a tap to open, a plan, a Do list and a gated Close, and does it keep the boundaries? Does the 8 December direction outrank 02's record of 1 December, "With none open, the app opens the User's local date and stores it"?
- **03 Use Cases:** do the actors, scenarios and exceptions hold? The exceptions are an older day left open, a stale device, offline, a double tap, and cancelling Feel. Which use cases change: UC-02, UC-07, UC-08, the new ones, and SC-01, SC-03 and SC-07?
- **04 Evaluation:** are S009-AC01 to AC15 observable, with a method each? AC06 to AC08 have no DC scenario. Do they replace S006-AC06 and AC07 without weakening them?
- **05 Architecture:** does `POST /api/tracker/cycle` hold, with the A1:B7 block write, the revision, 409 and 410 answers, migration, the per-sheet lock and quota? So do re-reading when the page is shown and the server not checking Close's conditions. Is it unknown whether Sheets writes a block all at once?

## Tensions Planning already sees

- **Opening a day.** 02's record of 1 December has the app open the date by itself. The proposal reverses that, on the strength of a rule that is not quoted from Pablo.
- **Status circles.** GQ-14 makes circles step to blue, "done". Yet 02's outcome 2 keeps condition apart from the day's action.
- **"Only structural change".** S006-AC01 allows one structural change, creating the tab. Writing labels in A2 to A7 is new content in that tab, which 04 and 05 should confirm.
- **The Assistant.** 02 lists AI automation among the non-goals. The bar and the cards are deferred by D2, and the bar only answers.
- **The check-in.** It collects mood data with no agreed store or purpose, which is decision D1.

Report as [part 1](27-daily-cycle-align-brief.md) says. State the reviewed baseline, the IDs covered, the sources and hashes used, the gaps, the amendments or an evidenced no-change finding, and the downstream effects. Finish before reading the others' new conclusions.
