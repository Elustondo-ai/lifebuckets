# Proposed sprint: the daily cycle, open items before the align

The daily-cycle sprint proposed on [page 24](24-daily-cycle-sprint-proposal.md) cannot start until a few decisions are made and some owners have updated their documents. This page lists them: Pablo's decisions so far and the choices still open, the work other stages must finish before the start, and the use-case and criteria changes 03 and 04 still need to make.
**Status.** Planning's draft of 8 December 2026, for 00's sprint align, updated on 8 and 9 December with decisions Pablo gave in 00's chat. Nothing else is decided here. Recommendations are Planning's.

```mermaid
flowchart LR
    p["Pablo's decisions:<br/>all in, 9 Dec"] --> al{"00's sprint<br/>align"}
    s3["03: use cases"] --> al
    s4["04: criteria"] --> al
    s5["05: the cycle API<br/>and History"] --> al
    s8["08: task table,<br/>reviewed specs"] --> al
    al --> c["06 tests the close;<br/>commit the pages"] --> st["Sprint start<br/>from dev"]
```

*Figure: What has to happen before the start. Each stage updates its own documents, and the align checks them together.*

## Decisions for Pablo

Pablo gave two answers in 00's chat on 8 December. As 00 quotes him: "yes, i want to user to be asked about this feeliungs etc after he decides to start in the monring 9BU DEFAULT)".
- **Opening a day: decided.** DCY-OPEN-BY-TAP is confirmed. A day opens only when the user taps Open today, never by itself. This replaces his 1 December rule on 02's page 07, UC-11 (g) and S006-AC06.
- **D1, the check-in: kept, and saved in the tracker.** After Open today, Feel always asks the check-in, as GUI pages 05 and 06 draw it. Planning's earlier recommendation to defer it is withdrawn. On 9 December, Pablo said where the answers live (page 29, question 4): in the tracker, for that day, as quoted below. GUI page 06 makes every question skippable, and there is no setting to turn the check-in off: Pablo answered "as it is" in 08's chat on 9 December, and in GUI Specs' chat "always, more measures of feeling are better than less".
- **The day's data and Close day: decided 9 December.** As 00 quotes him: "all data from a day anseer and information provided by usres will have to go to speqdsheet for that day. My vision is that hte whole sopreadsheet representat inforasmtion for the current day.. when we close the day, we will backup the current day with a finle name with the timestemp and reset action status in the curretn day". The tracker represents the current day. Close day keeps the day, then resets the action statuses; how it keeps it is below.
- **This reverses DCY-CLEAR-NO-SNAPSHOT**, S006-AC07's "no snapshot is taken" and 02's record of 1 December, "without saving the old values". It is newer, explicit direction, so it outranks them.
- **Where the map shows: decided 9 December**, closing 03's question 1. As 00 quotes him: "for new the whole life buckets tree is shown only during planning. then we only show the specific life bucklets that were select with non white". The whole tree appears only in Plan, and New day and Closed show no read-only map. Feel's red Status list stays before Plan: Pablo confirmed it in GUI Specs' chat on 9 December, "the reds are reality, and we need to test feeling based on reality".
- **D2, the Assistant bar and the Assistant's cards: decided 9 December.** As 00 quotes him: "ok wait for the assitance". They wait for a later sprint, once 05 has designed how the bar reaches the Assistant, so this sprint covers only the daily cycle and the colors. This matches Planning's recommendation.
- **D3, Sprint 006's carry-forward: decided 9 December.** As 00 quotes him: "Retire it: drop the old check. Sprint 009 gets its own test of a full day: tap to open, check in, plan, do, close, then confirm the backup exists and the statuses are reset." The day steps of S006-AC15 are retired, as Planning recommended. 04's S009-AC14 now covers that full day. The other carry-forward items, S006-AC16 to AC19 and the second account, are unaffected.
- **D4, the UI model's questions** ([page 09](../08-low-level-design/ui-model/09-criteria-changes-and-questions.md)). In effect, GQ-08 settles question 1 and GQ-09 settles question 6. **Questions 2 to 5: decided 9 December.** Pablo replied to 08's four defaults with "Accept all", as 00 relays it. So a day planned ahead resumes where it was left, an older open day must pass the same checks to close, and offline shows only the last saved phase, with no changes. Pablo then replaced the default for a day open at the update, in 08's chat: "let artificially and silentyl close the day.. is an anomality. let start the next day from scratch clean". At the switchover it closes silently, with no checks, the Day column is cleared, and the app starts at New day. The UI model and 05 are designing it, including whether that day goes to History. 08 proposes AC12's wording for 04's page 16, the one list: "an old tab's open day reads as no day open and is closed silently by the first open". 05 still chooses between the first open and the first read, and whether the old day goes to History. If it is the first read, AC05's "No day opens or closes on load" changes too.
- **Closing today by mistake: decided 9 December.** As 00 quotes him: "is ok for now, close is close." Close day cannot be undone. After it, only tomorrow can be opened, and today's timestamped backup remains. All of Pablo's decisions for this align are now in.

## Needed before the start

- **08:** a task table with exact files, to confirm or correct page 24's 39 paths. The row layout on page 02 for 44 px tap areas (GQ-03). A human review of the UI model and GUI specs, which nobody has reviewed. Done on 9 December: 02's A-DCY1, 05's A1 and A2, the one-request close, rows 8 to 10 and DC-20 to DC-22.
- **05:** reviewed the cycle route and decided that the server refuses Close day while a Day cell is red or yellow, `still_open` (its pages 18 and 20). It rechecks 04's AC09, AC16 and AC17 against its page 20.
- **06, the one experiment:** on the dev copy, as the runtime identity, does the one-request close append to History as one edit, and what does it do with Pablo's existing History header (05's page 20)? Moves other than Close make no atomicity claim (05's A2).
- **Release path:** SPRINT-008 closed unfinished on 9 December. A push to `dev` deploys dev (S008-AC03 passed), so AC14 can run there. Production push-to-deploy (S008-AC04) is deferred, and AC15 waits for it.
- **A clean start:** 08's pages and this proposal are uncommitted, and a sprint starts only from a clean tree, so they are committed first.
- **The backup, decided: one History tab.** In 08's chat on 9 December, Pablo first accepted a dated tab per day ("A tab is fine"), then replaced it: "I AM NOT SURE I WANT TO SEE A SPREADSEET WITH 365 Tabs", then "Yes, History tab". Close day appends the day's rows, with the check-in and a date column, to one History tab, in one all-or-nothing request: append, clear the Day squares, end the day. It needs no new scope, and the server cannot own a separate file (05's page 20).
- **Pablo's existing History tab: decided 9 December.** In 08's chat: "The cdurretn history tbas is the precursosr of current idea, pleasde fix it to accomodate current idea". LifeBuckets adopts and fixes it. 08 proposes the columns Day, Closed at, Daily's 13 columns, then Energy, Moods and Note, and 05 is confirming them. The first Close rewrites a header with no rows under it; 422 `history_layout` stays only for a different header with data. 06 still reads the header on the dev copy.
- **The backup, in 02 and 04:** 02's page 09 widens its D2 for one backup per Close day, kept where the user can open it, which History meets. 04's AC14, AC17 and AC20 now use History.

## For 03, the use cases

- UC-02, review the life map, becomes the Plan phase, the only phase that shows the whole map.
- UC-07, choose the first open day, becomes opening a day from New day, including the evening before. UC-08, close the day, takes the Close phase, its checks and the older-day case.
- New use cases: start the day, check in (asked by default after Open today), work the plan, and go back to an earlier phase.
- UC-11 (g), "the first visit opens today", gives way to the tap that Pablo confirmed on 8 December. Close day, in UC-08 and UC-11, now backs up the day before it resets it.
- SC-01, the morning review, becomes New day, then Feel. SC-03 still holds, now with the phase. The 409 rule answers SC-07's stale device, and nothing is queued, so UC-09 stays out.
- UC-03 still says colors are saved only in this browser. Since Sprint 006, they are written to the tracker.

## For 04, the criteria

- Done: 04 adopted Planning's draft as S009-AC01 to AC20 on its [page 16](../04-benchmarks-and-eval-strategy/16-daily-cycle-criteria.md), each with a method; [page 25](25-daily-cycle-sprint-criteria.md) now points there.
- Done there too: S006-AC06 and AC07 are marked replaced, and AC08, AC09, AC12 and AC19 are restated, as the UI model's smaller changes asked.
- Page 14's status now records Pablo's approval of the Sprint 006 criteria and what page 16 replaces. The new criteria need his approval at the sprint start.
- **From D3, done:** page 16 retires the day steps of S006-AC15, and its AC14 covers every step Pablo named, with History holding the day.
