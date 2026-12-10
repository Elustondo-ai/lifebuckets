# Sprint 010: R1 fixes and their run

ASFG-09's run of every suite after fixing 10's R1 findings for SPRINT-010 (`docs/asfg/10-document-review-and-release/sprint-010-r1-review.md`). Pablo chose "Fix all 7 (Rec.)" in 00's chat on 10 December 2026. The simulated tracker and provider stand in for Google and OpenAI; no live call was made.

| Item | Value |
| --- | --- |
| Date (UTC) | 2026-12-10T20:47:15Z |
| Branch | `codex/sprint-010-daily-cycle-v2-1` |
| Base commit | `e02b05a`, with the R1 fixes uncommitted |
| Node, npm | v24.23.0, 11.21.3 |
| Java, for the emulators | openjdk version "21.0.13.1" 2026-11-17 |
| Python | Python 3.13.18 |
| Browser | Playwright's Chromium 1243, through `npm run test:e2e` as written, with the project's own config |

## What changed, by finding

| Finding | Fix | Who | Test |
| --- | --- | --- | --- |
| M1, AC09 and AC29 | After the drain, Close always compares the counts shown at the tap with the fresh rows, and stops without `close` when they differ | GUI — React | Unit `closeDecision`; browser "R1 M1" in `queue.spec.ts` |
| M2, AC26 | A step inside a view keeps the view and its Return chain. Return restores the origin's scroll: the menu no longer moves the page, and focus no longer scrolls it | GUI — React | Unit `stepWithin`; browser "R1 M2" in `guided.spec.ts` |
| M3, AC31 | The ask body names its own `item`. The server sends Current Focus for every row only on Do; Current Focus and the reflection only for the workspace's own item; and the reflection only for a thinking step's item | 09 (server), GUI — React (page) | Python `test_ask_sends_focus_reflections_and_the_check_in_only_for_the_rows_that_show_them` and `test_ask_refuses_an_item_that_is_not_on_the_screen`; browser "R1 M3" in `help.spec.ts` |
| L1, AC23 | The tree view shows the color key | GUI — React | Browser "R1 L1" in `guided.spec.ts` |
| L2, AC13 | DC-30's second device and refused reflection are asserted; the untrusted-storage check looks for the saved queue's real key and shape; signing out with unsent changes is tested online and offline | 09 | Browser "DC-30" in `guided.spec.ts`, and "AC27" and "R1 L2" in `queue.spec.ts` |
| L3, AC27 | While a refusal is unseen, the chip shows both counts, such as "1 not saved · 2 waiting" | GUI — React | Browser "R1 L3" in `queue.spec.ts` |
| L4, AC28 | Every 429 sets the 60 s wait, the third included, and Sync now waits it out. Phase events never lift a pause; Close day with a paused queue stops at its first check | GUI — React | Unit tests in `queue.test.ts`; browser "R1 L4" in `queue.spec.ts` |
| L5, AC11 | Back online, a batch that doesn't save within 15 s is followed by a fresh read, so the page leaves its offline copy | GUI — React | Browser "R1 L5" in `queue.spec.ts` |

N1, on AC20's wording, is 04's to restate, as 10 proposed; no code changed for it.

## Results

| Suite | Result |
| --- | --- |
| Python | 340 passed |
| Typecheck, build | Clean |
| Unit | 110 passed |
| Production configuration | 5 passed |
| Rules | 4 passed |
| Browser, `npm run test:e2e` | 91 passed, 1 skipped |

**Skipped:** `e2e/chatkit/hosted.spec.ts`, which runs only when opted in.

**Earlier rounds.** The first browser round of the fixes found two of 09's own test errors and one app gap, M2's scroll after the menu, which took two app passes to fix. This log is the last round, on a fresh build.

## Browser

```text
✓   1 e2e/app.spec.ts:65:1 › the tree is the Daily tab in sheet order, with its marks, code and name per row, and collapsible buckets (1.4s)
  ✓   2 e2e/app.spec.ts:102:1 › a change made in the sheet appears after a reload, at the stored phase (730ms)
  ✓   3 e2e/app.spec.ts:115:1 › session-only sign-in does not survive reload and keeps nothing on the device (473ms)
  ✓   4 e2e/app.spec.ts:121:1 › a trusted device opens the last tracker offline at its phase, with phase events disabled (1.2s)
  ✓   5 e2e/app.spec.ts:154:1 › a new release shows after one reload while another tab stays open (3.9s)
  ✓   6 e2e/app.spec.ts:188:1 › an unreachable server without a saved copy says so and shows no rows (509ms)
  ✓   7 e2e/app.spec.ts:198:1 › sign-out clears all tabs and allows a different account (806ms)
  ✓   8 e2e/app.spec.ts:205:1 › a cleanup blocked by an old tab still removes the saved tracker first (5.4s)
  ✓   9 e2e/app.spec.ts:221:1 › unsupported persistence gives an actionable error (281ms)
  ✓  10 e2e/chatkit/assistant.spec.ts:6:1 › Assistant real ChatKit greeting, follow-up, new chat and map preservation (6.7s)
  ✓  11 e2e/chatkit/help.spec.ts:40:1 › GS-26: the round microphone opens a read-only assistant that sees only what this screen shows (787ms)
  ✓  12 e2e/chatkit/help.spec.ts:66:1 › GS-27: the field microphone types into its own field and never reaches the assistant (453ms)
  ✓  13 e2e/chatkit/help.spec.ts:93:1 › R1 M3: on a workspace the page names its own item, and on the thinking list it names none (783ms)
  -  14 e2e/chatkit/hosted.spec.ts:3:1 › hosted recovery copy, expired thread and New chat work with real ChatKit UI
  ✓  15 e2e/colors.spec.ts:40:1 › a palette color shows at once and reaches its own cell, and the palette offers all five (6.1s)
  ✓  16 e2e/colors.spec.ts:63:1 › a tap steps a mark to its next color at once, and blue sends nothing (3.0s)
  ✓  17 e2e/colors.spec.ts:73:1 › a cell that changed in the sheet refuses the change, keeps the sheet value and says Not saved (3.0s)
  ✓  18 e2e/colors.spec.ts:82:2 › a Google failure keeps the change on the device, marked, and the chip says it will retry (6.8s)
  ✓  19 e2e/colors.spec.ts:82:2 › a lost connection keeps the change on the device, marked, and the chip says it will retry (6.8s)
  ✓  20 e2e/colors.spec.ts:97:1 › an unknown value sends nothing and offers no palette (3.6s)
  ✓  21 e2e/colors.spec.ts:109:1 › Close day is not in the account panel; it lives on the Close screen (612ms)
  ✓  22 e2e/daily-cycle/cycle.spec.ts:67:1 › DC-01: a whole day writes only the LifeBuckets block, then Close day saves it to History in one request (735ms)
  ✓  23 e2e/daily-cycle/cycle.spec.ts:85:1 › DC-02: with no day open, loading shows New day and writes nothing, after reloads and on a second device (669ms)
  ✓  24 e2e/daily-cycle/cycle.spec.ts:95:1 › DC-03: a day left open yesterday is reviewed and closed next morning, then today opens at Awareness (571ms)
  ✓  25 e2e/daily-cycle/cycle.spec.ts:108:1 › DC-04: an open day three days old says so; Go back writes nothing, and after its Close day only today opens (607ms)
  ✓  26 e2e/daily-cycle/cycle.spec.ts:122:1 › DC-05: after Close day only tomorrow is offered; a day planned ahead resumes next morning at its phase (538ms)
  ✓  27 e2e/daily-cycle/cycle.spec.ts:138:1 › DC-06 and DC-07: another device shows the move once shown again, and a stale move is refused with no write (1.2s)
  ✓  28 e2e/daily-cycle/cycle.spec.ts:159:1 › DC-09: Back from Do to Plan writes only the phase, lands at the end of thinking, and keeps every done mark (533ms)
  ✓  29 e2e/daily-cycle/cycle.spec.ts:172:1 › DC-11: Undo opening on Awareness cancels the day only while no Day cell is colored (458ms)
  ✓  30 e2e/daily-cycle/cycle.spec.ts:183:1 › DC-12: a trusted device offline keeps its saved phase, disables every phase event, and shows the stored phase back online (1.1s)
  ✓  31 e2e/daily-cycle/cycle.spec.ts:209:1 › DC-13: a device not marked trusted makes no change offline, says it cannot reach the server, and keeps nothing (313ms)
  ✓  32 e2e/daily-cycle/cycle.spec.ts:223:1 › DC-17: a Done from a device still on Do after another closed the day is refused, and it shows Closed (3.1s)
  ✓  33 e2e/daily-cycle/cycle.spec.ts:238:1 › DC-20: the four sliders and the note are stored with the move to Plan, as text, and every device shows them (978ms)
  ✓  34 e2e/daily-cycle/cycle.spec.ts:263:1 › DC-21: Close day with the check-in and a reflection creates a 20-column History and offers only tomorrow (378ms)
  ✓  35 e2e/daily-cycle/cycle.spec.ts:281:1 › Close day that does not finish keeps the day open and says why (GUI page 09) (486ms)
  ✓  36 e2e/daily-cycle/cycle.spec.ts:297:1 › a move the server cannot confirm says so and shows what the tracker holds, with no retry (S010-AC04) (360ms)
  ✓  37 e2e/daily-cycle/cycle.spec.ts:309:1 › the switchover: an old tab still holding a day shows New day, and Open today ends that day silently (S010-AC12) (371ms)
  ✓  38 e2e/daily-cycle/guided.spec.ts:86:1 › DC-23: Open today shows Awareness, read-only; the step to Feel and a reload write nothing, and keep the step (893ms)
  ✓  39 e2e/daily-cycle/guided.spec.ts:109:1 › DC-24 and GS-21: a chain of views returns one step at a time, to Do at the same scroll, and writes nothing (712ms)
  ✓  40 e2e/daily-cycle/guided.spec.ts:133:1 › GS-20: Feel offers four sliders that start unset, set at 5, move by arrow keys and clear (569ms)
  ✓  41 e2e/daily-cycle/guided.spec.ts:151:1 › GS-22: detailed thinking lists the selected buckets in tracker order, keeps its step on reload, and other devices start Plan (904ms)
  ✓  42 e2e/daily-cycle/guided.spec.ts:170:1 › GS-23: a reflection changes no color; Done for today writes blue and the circle stays as it was (AC24, AC30) (2.8s)
  ✓  43 e2e/daily-cycle/guided.spec.ts:192:1 › GS-24: A · Life shows its nine pairs at 375 px on the overview and in the tree (395ms)
  ✓  44 e2e/daily-cycle/guided.spec.ts:203:1 › GS-25: names drop their repeated code on screen only (567ms)
  ✓  45 e2e/daily-cycle/guided.spec.ts:214:1 › GS-29: Undo opening shows only while the day has no marks (2.9s)
  ✓  46 e2e/daily-cycle/guided.spec.ts:231:1 › R1 M2: a step taken inside a view keeps the view and its Return, to the screen and scroll it came from (877ms)
  ✓  47 e2e/daily-cycle/guided.spec.ts:250:1 › R1 L1: the tree view shows the color key, as the overview and A to G do (399ms)
  ✓  48 e2e/daily-cycle/guided.spec.ts:257:1 › DC-30: a reflection reaches a second device, and a refused one keeps its text, marked Not saved (7.5s)
  ✓  49 e2e/daily-cycle/queue.spec.ts:71:1 › DC-25 and GS-15: eighteen quick taps show at once and go in at most three batches, 4 s apart, with no 429 (3.4s)
  ✓  50 e2e/daily-cycle/queue.spec.ts:88:1 › DC-26 and GS-16: a change whose cell moved elsewhere is refused, the tracker wins, and it is never retried (8.8s)
  ✓  51 e2e/daily-cycle/queue.spec.ts:106:1 › DC-27 and GS-19: Close day sends the queue first, then checks, then closes (577ms)
  ✓  52 e2e/daily-cycle/queue.spec.ts:120:1 › DC-27: a refused change stops Close day at Not saved, and a yellow left after the batch answers still_open (805ms)
  ✓  53 e2e/daily-cycle/queue.spec.ts:147:1 › DC-28: five failed batches retry at 5, 10, 20, 40 and 80 s, then pause; Sync now resumes and nothing is dropped (1.1s)
  ✓  54 e2e/daily-cycle/queue.spec.ts:164:1 › GS-18 and DC-28: a 429 waits 60 s, Sync now waits too, and three in a row pause (2.6s)
  ✓  55 e2e/daily-cycle/queue.spec.ts:186:1 › DC-28: a 401 refreshes the sign-in once, then pauses with Sign in again; a 422 pauses with the server message (4.5s)
  ✓  56 e2e/daily-cycle/queue.spec.ts:204:1 › DC-29 and GS-17: a trusted device keeps making marks offline, survives a reload, and sends them in one batch back online (1.1s)
  ✓  57 e2e/daily-cycle/queue.spec.ts:238:1 › AC27: a device not marked trusted keeps no queue, makes no change offline, and sends its taps on leaving the app (548ms)
  ✓  58 e2e/daily-cycle/queue.spec.ts:259:1 › R1 M1: a change made elsewhere while Close day sends the queue stops the close, shows the new counts, and the next tap closes (604ms)
  ✓  59 e2e/daily-cycle/queue.spec.ts:277:1 › R1 L3: while a refusal is unseen, the chip still shows how many changes wait (2.8s)
  ✓  60 e2e/daily-cycle/queue.spec.ts:290:1 › R1 L4: Sync now after the third 429 still waits out the 60 s, and a phase move does not lift a pause (2.8s)
  ✓  61 e2e/daily-cycle/queue.spec.ts:317:1 › R1 L5: back online, a batch refused whole still ends with a fresh read, so the page leaves its offline copy (613ms)
  ✓  62 e2e/daily-cycle/queue.spec.ts:343:1 › R1 L2: signing out sends the queue first, and asks before losing what it cannot send (966ms)
  ✓  63 e2e/daily-cycle/screens.spec.ts:87:1 › GS-01: a tap on a white square shows yellow at once with a dot, then the batch saves it (2.7s)
  ✓  64 e2e/daily-cycle/screens.spec.ts:103:1 › GS-02: a tap on a red circle asks for yellow and plans nothing (2.7s)
  ✓  65 e2e/daily-cycle/screens.spec.ts:114:1 › GS-04: two taps within 2 s merge into one change, sent once (4.6s)
  ✓  66 e2e/daily-cycle/screens.spec.ts:130:1 › GS-05: blue and unknown marks send nothing (3.5s)
  ✓  67 e2e/daily-cycle/screens.spec.ts:143:1 › GS-06: a long press, Shift+Enter and "More colors" each open the palette with all five colors (3.6s)
  ✓  68 e2e/daily-cycle/screens.spec.ts:164:1 › GS-07: every mark, row, toggle and Done button has a tap area of at least 44 x 44 px, and nothing scrolls sideways (877ms)
  ✓  69 e2e/daily-cycle/screens.spec.ts:185:1 › GS-08: after Open today come Awareness, Feel with four unset sliders, then a white overview and A to G at A (507ms)
  ✓  70 e2e/daily-cycle/screens.spec.ts:206:1 › GS-09: the planned counts follow each tap, on A to G and on the overview (1.3s)
  ✓  71 e2e/daily-cycle/screens.spec.ts:225:1 › GS-10: with nothing planned, thinking says so, and Do then says to go back to Plan (449ms)
  ✓  72 e2e/daily-cycle/screens.spec.ts:239:1 › GS-11: Awareness counts all 30 reds and its drill-down lists every one, read-only (377ms)
  ✓  73 e2e/daily-cycle/screens.spec.ts:251:1 › GS-12: Do lists only the four colored luckets in map order, with progress and Current Focus (335ms)
  ✓  74 e2e/daily-cycle/screens.spec.ts:261:1 › GS-13: Done writes blue at once, and the progress follows (2.7s)
  ✓  75 e2e/daily-cycle/screens.spec.ts:274:1 › GS-14: each phase lists only its rows; the tree is a view, read-only outside Plan, and absent without a day (1.3s)
  ✓  76 e2e/daily-cycle/screens.spec.ts:295:1 › GS-28: a blue circle is the best condition and plans nothing (3.0s)
  ✓  77 e2e/matrix.spec.ts:5:1 › matrix boundaries, semantic states, ordering and responsive alignment (776ms)
  ✓  78 e2e/tracker/tracker.spec.ts:44:1 › a user with no tracker sees how to link one, and linking adds the LifeBuckets tab (326ms)
  ✓  79 e2e/tracker/tracker.spec.ts:65:1 › refused links say why, and nothing is stored or created (580ms)
  ✓  80 e2e/tracker/tracker.spec.ts:79:1 › Copy puts the share address on the clipboard (2.6s)
  ✓  81 e2e/tracker/tracker.spec.ts:92:1 › the avatar shows each user’s own initial and never the email (555ms)
  ✓  82 e2e/tracker/tracker.spec.ts:105:1 › the round microphone and the full assistant page show only to an allowed user, and the microphone only online (584ms)
  ✓  83 e2e/tracker/tracker.spec.ts:135:1 › a sign-in without a verified email cannot use a tracker (231ms)
  ✓  84 e2e/tracker/tracker.spec.ts:141:1 › two users see only their own trackers, and linking the other one’s is refused (1.3s)
  ✓  85 e2e/tracker/tracker.spec.ts:162:1 › Open today opens the device’s own date, another device shows that day and phase, and a mark after it closed elsewhere is refused (3.6s)
  ✓  86 e2e/tracker/tracker.spec.ts:200:1 › a tracker no longer shared with LifeBuckets ends the link and shows no rows (381ms)
  ✓  87 e2e/tracker/tracker.spec.ts:215:2 › a changed Daily header is named, with no rows and no write (233ms)
  ✓  88 e2e/tracker/tracker.spec.ts:215:2 › a lost Daily tab is named, with no rows and no write (285ms)
  ✓  89 e2e/tracker/tracker.spec.ts:215:2 › an unreadable open day is named, with no rows and no write (234ms)
  ✓  90 e2e/tracker/tracker.spec.ts:215:2 › an unreadable phase is named, with no rows and no write (286ms)
  ✓  91 e2e/tracker/tracker.spec.ts:223:1 › a lost LifeBuckets tab asks for the link again, which restores it (310ms)
  ✓  92 e2e/tracker/tracker.spec.ts:230:1 › no Google token reaches the browser, and the canary row stays out of storage on an untrusted device (543ms)
  1 skipped
  91 passed (2.6m)
```
