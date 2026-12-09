# Daily-cycle sprint align: 04's first pass

This is 04 Benchmarks' independent first pass on the daily-cycle sprint that Planning proposes as SPRINT-009. 04's question: is each of S009-AC01 to AC15 observable, with a method, and do they replace S006-AC06 and AC07 without weakening them? It was written before reading any other stage's new report.
**Status.** ASFG-04, 8 December 2026. Read-only against the brief: it changes no criterion, sprint or source, and nobody has reviewed it.

```mermaid
flowchart LR
    a6["S006-AC06<br/>the day opens itself,<br/>stays open, stale refused"]
    a7["S006-AC07<br/>Close day clears<br/>the Day column"]
    a8["S006-AC08<br/>trusted offline view"]
    a1["S006-AC01<br/>linking creates the tab,<br/>Open day in A1"]
    n1["S009-AC01, AC02,<br/>AC04, AC05"]
    n9["S009-AC09"]
    n11["S009-AC11"]
    n12["S009-AC12"]
    a6 -- "keeps storage and 409;<br/>keep the local-date test" --> n1
    a7 -- "drops: the page says<br/>Close day did not finish" --> n9
    a8 -- "drops: sign-out<br/>removes the copy" --> n11
    a1 -- "contradicts: seven labels,<br/>yet AC01 listed unchanged" --> n12
    classDef warn fill:#fef3c7,stroke:#b45309,color:#1f2937
    class n9,n11,n12 warn
```

*Figure: Where the S006 criteria go in the draft, and what it loses. Amber needs rewording before 04 adopts the rows.*

## Reviewed baseline

- Brief pages 27 to 30 (SHA-256 `1569e574c0a7`, `aad330b30025`, `01bde10d6993`, `315456aefa51`), snapshot 2026-12-09T02:20:25Z at `f21ce92`. All 50 sources on pages 29 and 30 still match their hashes. HEAD is now `c27b671`, which changes only `.asfg/sprint.json` (to the brief's hash) and SPRINT-008's workflow files. Also relied on, unchanged since `f21ce92`: `e2e/tracker/tracker.spec.ts` (`a198b5d76864`), `scripts/fixtures/seed.mjs` (`bf3a7befaa8c`), `playwright.config.ts` (`24a7e1f66c48`), `server/tracker.py` (`864eeea709df`) and the 2 December closeout `0809b0be` (`8db672e23a04`).
- **The 17 IDs.** Hold as drafted: DCY-PHASES, DCY-OLDER-DAY, DCY-HOSTED. Need a method: DCY-TAP-STEP, DCY-COLORS. Need rewording: DCY-BACK-KEEPS, DCY-CLEAR-NO-SNAPSHOT, DCY-REQUEST-ONLY, DCY-STALE-REFUSED, DCY-OFFLINE, DCY-MIGRATION, DCY-SUITES. Wait on a decision: DCY-OPEN-BY-TAP, DCY-CLOSE-GATE, DCY-DEFERRED (D1). No criterion needed now: DCY-ASSISTANT-ANSWERS (deferred by D2) and DCY-SCOPE.

## Observable, and with a method?

- **Observable:** all 15 name what a test or a person sees. AC01 to AC05 and AC09 to AC15 have methods in 08's DC-01 to DC-19; 04 restates each as an evidence method.
- **No method yet: AC06 to AC08** (DCY-TAP-STEP, DCY-COLORS). 04 proposes:
  - **AC06:** unit tests of the next color over blank, 0, plus or minus 1 and 2, and unknown values. A browser test shows that one tap on a square, and on a circle, sends one write with the next number. The mark changes only after a delayed answer, blue and unknown marks send nothing, the palette opens on a long press, Shift+Enter and More colors, and every mark measures at least 44 by 44 px at phone width.
  - **AC07 and AC08:** browser tests with fixture rows. Plan shows every Daily row, white squares on a new day and counts by color, and Next works with nothing planned. Feel lists all 30 red-Status luckets of a fixture, read-only. Do lists only non-white rows in sheet order with d of n done, and Done writes 2 to that cell alone.
- **Harness** (*code shows*): Playwright runs everything under `./e2e`, and `setTabs` seeds any LifeBuckets state with dates relative to the real UTC day, as the Kiritimati test does. So no test path is missing from page 24's 39 (*inferred*).

## Required amendments, all 04's own

1. **AC09** keeps S006-AC07's message: a failed clear leaves the day open *and the page says Close day did not finish*. If ending the day fails after the clear, Close day can be repeated (DC-16).
2. **AC11** keeps S006-AC08's clause that signing out removes the saved copy.
3. **S006-AC01 changes too**, although page 25 lists it as unchanged: it creates the tab with Open day in A1, and its test expects exactly that (`tracker.spec.ts` line 34). On the tension Planning raised, 04's reading is that labels in A2 to A7 of the app's own tab are content, not structure. "The only structural change" still holds while no tab, row or column is added; AC14's version history observes it.
4. **DCY-REQUEST-ONLY:** AC03 must say the page shows a new phase only after the tracker confirms; only AC06 says so, for marks.
5. **The unconfirmed move** (DC-08's 502) has no criterion, and S006-AC12 says a failed write "was not saved". AC04 should say the page reports that it could not confirm, reads again and shows what is stored, with no retry of its own.
6. **AC04** keeps S006-AC06's general rule, that a Day color for a day no longer open is refused. AC01's method keeps the time-zone test: Open today stores the local date where it differs from UTC.
7. **AC03:** "any earlier phase" means Feel to Do; Back to New day answers 400, apart from Feel's cancel. **AC13:** the suites cover each DC at page 08's level, since 7 of the 19 are Python only.
8. **Adoption:** 04 writes the rows in its `| ID | criterion | evidence method |` format, with no quotes or backticks, and marks S006-AC06 and AC07 as replaced. It also fixes page 14's status: Pablo approved its 19 criteria with "Approve restart" on 2 December.

## Decisions the criteria waited on, answered below

- **Close gate, 05 then Pablo.** The server does not repeat Close's checks (UI model page 07), and the revision counts only phase moves (page 03). So a square turned yellow on another device after Close's fresh read would be blanked (*inferred*). Either the server refuses that close, which AC09 tests with a direct request, or AC09 states the gate as browser-only, with that race.
- **Opening by tap, Pablo.** AC01 reverses S006-AC06, which Pablo approved, on a rule not quoted from Pablo (02's question).
- **D1:** a check-in shown without saving needs a criterion that its answers are neither kept nor sent. Deferring it needs Feel's Next to go to Plan. **D2:** a bar needs a no-write criterion, and S006-AC11 sends no tracker row to the Assistant. **D3:** retiring S006-AC15's day steps weakens nothing if AC14 adds that every Day cell is blank after Close day. **D4:** AC05, AC10 and AC12 encode 08's defaults.

**First-pass verdict: CHANGE_REQUIRED.** All 15 are observable, but three lack a method, two drop an S006 guarantee, S006-AC01 is wrongly listed as unchanged, and two behaviours lack a criterion: a phase shown only once confirmed, and an unconfirmed move. The fixes are 04's; the Close gate, opening by tap and D1 to D4 need their owners.

## Correction round, 9 December 2026

- **Pablo's answers, as 00 relayed them:** opening only by tap, reversing S006-AC06; a check-in asked after Open today and kept in the tracker; the day kept at Close before the reset, first as a timestamped backup and then, on 9 December, in one History tab, reversing DCY-CLEAR-NO-SNAPSHOT; the full tree only in Plan; the Assistant deferred; S006-AC15's day steps retired; three of 08's four D4 defaults accepted, while the fourth, that a day open at the update shows as Plan, was replaced on 9 December by the silent switchover; and a closed day is final. 05 adds a server refusal of Close day while a Day cell is red or yellow (its A1), and designs History and the check-in on its page 20, which this round read.
- **Applied:** all eight amendments, in [page 16](16-daily-cycle-criteria.md)'s S009-AC01 to AC20, each with an evidence method. New rows are AC16 for the check-in, AC17 for History then the reset, AC18 for the tree only in Plan and AC19 for a final close, and AC20 restates S006-AC01 to admit History. AC09 tests 05's refusal with a direct request (DC-22). Every DCY commitment now has a criterion and a method, apart from DCY-ASSISTANT-ANSWERS (deferred) and DCY-SCOPE. Page 14's status now records Pablo's approval and what page 16 replaces.
- **Conditions:** Pablo chose to adopt the existing History tab, so the first close rewrites its header while no data lies below; 05 is confirming that rule. 07 copies page 16 word for word into page 25. 06 checks that a close lands as one edit. AC15 also needs production push-to-deploy (S008-AC04), carried forward when SPRINT-008 closed unfinished on 9 December.

**Correction verdict: ALIGNED.** All 20 criteria are observable with a method, and none weakens an S006 guarantee that Pablo did not reverse. No product decision is open for 04; 05's confirmation of the header rule and 07's copy into page 25 remain.
