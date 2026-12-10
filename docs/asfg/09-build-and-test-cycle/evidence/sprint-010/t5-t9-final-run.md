# Sprint 010: final run of every suite, T5 to T9

ASFG-09's run of every suite after T5 to T9 (the batch route, the ask route, the queue and assistant calls, the v2.1 screens and the browser journeys), before any commit. The simulated tracker and provider stand in for Google and OpenAI; no live call was made. 10's Sprint 009 review asked for the Node version and the logs; both are here.

| Item | Value |
| --- | --- |
| Date (UTC) | 2026-12-10T19:38:03Z |
| Branch | `codex/sprint-010-daily-cycle-v2-1` |
| Base commit | `274240a`, with T5 to T9 uncommitted |
| Node, npm | v24.23.0, 11.21.3 (`/opt/homebrew/opt/node@24/bin`) |
| Java, for the emulators | openjdk version "21.0.13.1" 2026-11-17 (`/opt/homebrew/opt/openjdk@21`, put on PATH for this run) |
| Python | Python 3.13.18 |
| Browser | First the installed Google Chrome, through a Playwright config outside the repository that adds `channel: 'chrome'`. Then, after Pablo allowed the download on 10 December, Playwright's own Chromium 1243 with `npm run test:e2e` as written; see the last section. |

| Suite | Command | Result |
| --- | --- | --- |
| Python | `server/.venv/bin/python -m pytest server/tests -q` | 339 passed |
| Typecheck | `npm run typecheck` | Clean |
| Unit | `npm run test:unit` | 104 passed, 8 files |
| Build | `npm run build` | Clean |
| Production configuration | `node --test e2e/chatkit/production-config.test.mjs` | 5 passed |
| Rules | `npm run test:rules` | 4 passed |
| Browser | `e2e/inside.mjs browser` under `firebase emulators:exec`, in Chrome | 82 passed, 1 skipped |

**Skipped:** `e2e/chatkit/hosted.spec.ts`, the hosted recovery check, which runs only when opted in against a hosted environment.

**Browser history.** The browser suites took four rounds with GUI — React. The first run found test errors, which 09 fixed, and app gaps, which GUI — React fixed:
- a page left on an old step after a 409 or a read that showed the phase had changed elsewhere;
- Done for today losing its thinking step;
- leaving the app not sending the queue;
- no Sign in again button after a 401;
- mark buttons in the read-only tree;
- Close day blocked for good after one refused change.

The run below is the last, on a fresh build.

## Python

```text
........................................................................ [ 21%]
........................................................................ [ 42%]
........................................................................ [ 63%]
........................................................................ [ 84%]
...................................................                      [100%]
=============================== warnings summary ===============================

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
339 passed, 4 warnings in 2.95s
```

## Unit

```text
Test Files  8 passed (8)
      Tests  104 passed (104)
   Duration  223ms (transform 66%, tests 19%, import 13%, worker 2%)
```

## Production configuration and rules

```text
✔ production gate refuses missing or localhost ChatKit domain key (210.67725ms)
✔ production gate refuses wrong project and API override (134.546042ms)
✔ public configuration syntax passes without claiming domain registration (69.006583ms)
✔ dev target accepts only the dev project and its own sign-in domains (219.301958ms)
✔ production target refuses the dev project, and unknown targets are refused (207.192375ms)
ℹ tests 5
ℹ suites 0
ℹ pass 5
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 872.709667
```

```text
✔  firestore: Firestore Emulator was started in standard edition.
✔  firestore: Firestore Emulator UI websocket is running on 9150.
✔ owner reads its profile and filtered hierarchy (420.015792ms)
✔ cross-owner and unauthenticated reads fail (31.383166ms)
✔ all business-data writes denied even to the owner (126.021292ms)
✔ browsers cannot read or write the tracker link database (3197.604209ms)
ℹ tests 4
ℹ suites 0
ℹ pass 4
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 3969.291583
✔  Script exited successfully (code 0)
```

## Browser

```text
✓   1 e2e/app.spec.ts:65:1 › the tree is the Daily tab in sheet order, with its marks, code and name per row, and collapsible buckets (1.3s)
  ✓   2 e2e/app.spec.ts:102:1 › a change made in the sheet appears after a reload, at the stored phase (785ms)
  ✓   3 e2e/app.spec.ts:115:1 › session-only sign-in does not survive reload and keeps nothing on the device (492ms)
  ✓   4 e2e/app.spec.ts:121:1 › a trusted device opens the last tracker offline at its phase, with phase events disabled (1.6s)
  ✓   5 e2e/app.spec.ts:154:1 › a new release shows after one reload while another tab stays open (4.2s)
  ✓   6 e2e/app.spec.ts:188:1 › an unreachable server without a saved copy says so and shows no rows (727ms)
  ✓   7 e2e/app.spec.ts:198:1 › sign-out clears all tabs and allows a different account (928ms)
  ✓   8 e2e/app.spec.ts:205:1 › a cleanup blocked by an old tab still removes the saved tracker first (5.4s)
  ✓   9 e2e/app.spec.ts:221:1 › unsupported persistence gives an actionable error (315ms)
  ✓  10 e2e/chatkit/assistant.spec.ts:6:1 › Assistant real ChatKit greeting, follow-up, new chat and map preservation (6.7s)
  ✓  11 e2e/chatkit/help.spec.ts:40:1 › GS-26: the round microphone opens a read-only assistant that sees only what this screen shows (801ms)
  ✓  12 e2e/chatkit/help.spec.ts:66:1 › GS-27: the field microphone types into its own field and never reaches the assistant (525ms)
  -  13 e2e/chatkit/hosted.spec.ts:3:1 › hosted recovery copy, expired thread and New chat work with real ChatKit UI
  ✓  14 e2e/colors.spec.ts:40:1 › a palette color shows at once and reaches its own cell, and the palette offers all five (6.1s)
  ✓  15 e2e/colors.spec.ts:63:1 › a tap steps a mark to its next color at once, and blue sends nothing (3.0s)
  ✓  16 e2e/colors.spec.ts:73:1 › a cell that changed in the sheet refuses the change, keeps the sheet value and says Not saved (3.0s)
  ✓  17 e2e/colors.spec.ts:82:2 › a Google failure keeps the change on the device, marked, and the chip says it will retry (6.8s)
  ✓  18 e2e/colors.spec.ts:82:2 › a lost connection keeps the change on the device, marked, and the chip says it will retry (6.8s)
  ✓  19 e2e/colors.spec.ts:97:1 › an unknown value sends nothing and offers no palette (3.6s)
  ✓  20 e2e/colors.spec.ts:109:1 › Close day is not in the account panel; it lives on the Close screen (613ms)
  ✓  21 e2e/daily-cycle/cycle.spec.ts:67:1 › DC-01: a whole day writes only the LifeBuckets block, then Close day saves it to History in one request (761ms)
  ✓  22 e2e/daily-cycle/cycle.spec.ts:85:1 › DC-02: with no day open, loading shows New day and writes nothing, after reloads and on a second device (756ms)
  ✓  23 e2e/daily-cycle/cycle.spec.ts:95:1 › DC-03: a day left open yesterday is reviewed and closed next morning, then today opens at Awareness (603ms)
  ✓  24 e2e/daily-cycle/cycle.spec.ts:108:1 › DC-04: an open day three days old says so; Go back writes nothing, and after its Close day only today opens (665ms)
  ✓  25 e2e/daily-cycle/cycle.spec.ts:122:1 › DC-05: after Close day only tomorrow is offered; a day planned ahead resumes next morning at its phase (685ms)
  ✓  26 e2e/daily-cycle/cycle.spec.ts:138:1 › DC-06 and DC-07: another device shows the move once shown again, and a stale move is refused with no write (1.3s)
  ✓  27 e2e/daily-cycle/cycle.spec.ts:159:1 › DC-09: Back from Do to Plan writes only the phase, lands at the end of thinking, and keeps every done mark (548ms)
  ✓  28 e2e/daily-cycle/cycle.spec.ts:172:1 › DC-11: Undo opening on Awareness cancels the day only while no Day cell is colored (487ms)
  ✓  29 e2e/daily-cycle/cycle.spec.ts:183:1 › DC-12: a trusted device offline keeps its saved phase, disables every phase event, and shows the stored phase back online (1.4s)
  ✓  30 e2e/daily-cycle/cycle.spec.ts:209:1 › DC-13: a device not marked trusted makes no change offline, says it cannot reach the server, and keeps nothing (395ms)
  ✓  31 e2e/daily-cycle/cycle.spec.ts:223:1 › DC-17: a Done from a device still on Do after another closed the day is refused, and it shows Closed (3.2s)
  ✓  32 e2e/daily-cycle/cycle.spec.ts:238:1 › DC-20: the four sliders and the note are stored with the move to Plan, as text, and every device shows them (1.1s)
  ✓  33 e2e/daily-cycle/cycle.spec.ts:263:1 › DC-21: Close day with the check-in and a reflection creates a 20-column History and offers only tomorrow (494ms)
  ✓  34 e2e/daily-cycle/cycle.spec.ts:281:1 › Close day that does not finish keeps the day open and says why (GUI page 09) (462ms)
  ✓  35 e2e/daily-cycle/cycle.spec.ts:297:1 › a move the server cannot confirm says so and shows what the tracker holds, with no retry (S010-AC04) (427ms)
  ✓  36 e2e/daily-cycle/cycle.spec.ts:309:1 › the switchover: an old tab still holding a day shows New day, and Open today ends that day silently (S010-AC12) (419ms)
  ✓  37 e2e/daily-cycle/guided.spec.ts:86:1 › DC-23: Open today shows Awareness, read-only; the step to Feel and a reload write nothing, and keep the step (966ms)
  ✓  38 e2e/daily-cycle/guided.spec.ts:109:1 › DC-24 and GS-21: a chain of views returns one step at a time, to Do at the same scroll, and writes nothing (711ms)
  ✓  39 e2e/daily-cycle/guided.spec.ts:133:1 › GS-20: Feel offers four sliders that start unset, set at 5, move by arrow keys and clear (580ms)
  ✓  40 e2e/daily-cycle/guided.spec.ts:151:1 › GS-22: detailed thinking lists the selected buckets in tracker order, keeps its step on reload, and other devices start Plan (1.0s)
  ✓  41 e2e/daily-cycle/guided.spec.ts:170:1 › GS-23: a reflection changes no color; Done for today writes blue and the circle stays as it was (AC24, AC30) (2.9s)
  ✓  42 e2e/daily-cycle/guided.spec.ts:192:1 › GS-24: A · Life shows its nine pairs at 375 px on the overview and in the tree (415ms)
  ✓  43 e2e/daily-cycle/guided.spec.ts:203:1 › GS-25: names drop their repeated code on screen only (598ms)
  ✓  44 e2e/daily-cycle/guided.spec.ts:214:1 › GS-29: Undo opening shows only while the day has no marks (3.0s)
  ✓  45 e2e/daily-cycle/queue.spec.ts:71:1 › DC-25 and GS-15: eighteen quick taps show at once and go in at most three batches, 4 s apart, with no 429 (3.4s)
  ✓  46 e2e/daily-cycle/queue.spec.ts:88:1 › DC-26 and GS-16: a change whose cell moved elsewhere is refused, the tracker wins, and it is never retried (8.9s)
  ✓  47 e2e/daily-cycle/queue.spec.ts:106:1 › DC-27 and GS-19: Close day sends the queue first, then checks, then closes (630ms)
  ✓  48 e2e/daily-cycle/queue.spec.ts:120:1 › DC-27: a refused change stops Close day at Not saved, and a yellow left after the batch answers still_open (874ms)
  ✓  49 e2e/daily-cycle/queue.spec.ts:147:1 › DC-28: five failed batches retry at 5, 10, 20, 40 and 80 s, then pause; Sync now resumes and nothing is dropped (971ms)
  ✓  50 e2e/daily-cycle/queue.spec.ts:164:1 › GS-18 and DC-28: a 429 waits 60 s, Sync now waits too, and three in a row pause (2.6s)
  ✓  51 e2e/daily-cycle/queue.spec.ts:186:1 › DC-28: a 401 refreshes the sign-in once, then pauses with Sign in again; a 422 pauses with the server message (4.6s)
  ✓  52 e2e/daily-cycle/queue.spec.ts:204:1 › DC-29 and GS-17: a trusted device keeps making marks offline, survives a reload, and sends them in one batch back online (1.3s)
  ✓  53 e2e/daily-cycle/queue.spec.ts:238:1 › AC27: a device not marked trusted keeps no queue, makes no change offline, and sends its taps on leaving the app (579ms)
  ✓  54 e2e/daily-cycle/screens.spec.ts:85:1 › GS-01: a tap on a white square shows yellow at once with a dot, then the batch saves it (2.8s)
  ✓  55 e2e/daily-cycle/screens.spec.ts:101:1 › GS-02: a tap on a red circle asks for yellow and plans nothing (2.8s)
  ✓  56 e2e/daily-cycle/screens.spec.ts:112:1 › GS-04: two taps within 2 s merge into one change, sent once (4.6s)
  ✓  57 e2e/daily-cycle/screens.spec.ts:128:1 › GS-05: blue and unknown marks send nothing (3.5s)
  ✓  58 e2e/daily-cycle/screens.spec.ts:141:1 › GS-06: a long press, Shift+Enter and "More colors" each open the palette with all five colors (3.6s)
  ✓  59 e2e/daily-cycle/screens.spec.ts:162:1 › GS-07: every mark, row, toggle and Done button has a tap area of at least 44 x 44 px, and nothing scrolls sideways (1.0s)
  ✓  60 e2e/daily-cycle/screens.spec.ts:183:1 › GS-08: after Open today come Awareness, Feel with four unset sliders, then a white overview and A to G at A (555ms)
  ✓  61 e2e/daily-cycle/screens.spec.ts:204:1 › GS-09: the planned counts follow each tap, on A to G and on the overview (1.3s)
  ✓  62 e2e/daily-cycle/screens.spec.ts:223:1 › GS-10: with nothing planned, thinking says so, and Do then says to go back to Plan (513ms)
  ✓  63 e2e/daily-cycle/screens.spec.ts:237:1 › GS-11: Awareness counts all 30 reds and its drill-down lists every one, read-only (403ms)
  ✓  64 e2e/daily-cycle/screens.spec.ts:249:1 › GS-12: Do lists only the four colored luckets in map order, with progress and Current Focus (365ms)
  ✓  65 e2e/daily-cycle/screens.spec.ts:259:1 › GS-13: Done writes blue at once, and the progress follows (2.8s)
  ✓  66 e2e/daily-cycle/screens.spec.ts:272:1 › GS-14: each phase lists only its rows; the tree is a view, read-only outside Plan, and absent without a day (1.3s)
  ✓  67 e2e/daily-cycle/screens.spec.ts:293:1 › GS-28: a blue circle is the best condition and plans nothing (3.0s)
  ✓  68 e2e/matrix.spec.ts:5:1 › matrix boundaries, semantic states, ordering and responsive alignment (797ms)
  ✓  69 e2e/tracker/tracker.spec.ts:44:1 › a user with no tracker sees how to link one, and linking adds the LifeBuckets tab (425ms)
  ✓  70 e2e/tracker/tracker.spec.ts:65:1 › refused links say why, and nothing is stored or created (632ms)
  ✓  71 e2e/tracker/tracker.spec.ts:79:1 › Copy puts the share address on the clipboard (2.7s)
  ✓  72 e2e/tracker/tracker.spec.ts:92:1 › the avatar shows each user’s own initial and never the email (717ms)
  ✓  73 e2e/tracker/tracker.spec.ts:105:1 › the round microphone and the full assistant page show only to an allowed user, and the microphone only online (652ms)
  ✓  74 e2e/tracker/tracker.spec.ts:135:1 › a sign-in without a verified email cannot use a tracker (257ms)
  ✓  75 e2e/tracker/tracker.spec.ts:141:1 › two users see only their own trackers, and linking the other one’s is refused (1.4s)
  ✓  76 e2e/tracker/tracker.spec.ts:162:1 › Open today opens the device’s own date, another device shows that day and phase, and a mark after it closed elsewhere is refused (3.8s)
  ✓  77 e2e/tracker/tracker.spec.ts:200:1 › a tracker no longer shared with LifeBuckets ends the link and shows no rows (456ms)
  ✓  78 e2e/tracker/tracker.spec.ts:215:2 › a changed Daily header is named, with no rows and no write (320ms)
  ✓  79 e2e/tracker/tracker.spec.ts:215:2 › a lost Daily tab is named, with no rows and no write (324ms)
  ✓  80 e2e/tracker/tracker.spec.ts:215:2 › an unreadable open day is named, with no rows and no write (318ms)
  ✓  81 e2e/tracker/tracker.spec.ts:215:2 › an unreadable phase is named, with no rows and no write (270ms)
  ✓  82 e2e/tracker/tracker.spec.ts:223:1 › a lost LifeBuckets tab asks for the link again, which restores it (337ms)
  ✓  83 e2e/tracker/tracker.spec.ts:230:1 › no Google token reaches the browser, and the canary row stays out of storage on an untrusted device (607ms)
  1 skipped
  82 passed (2.4m)
```

## `npm run test:e2e` as written

Pablo allowed the download on 10 December 2026, in 00's chat ("Allow the download"). `PLAYWRIGHT_BROWSERS_PATH=.cache/browsers npx playwright install chromium` ran once. It put Chromium 1243, its headless shell and ffmpeg in the git-ignored `.cache/browsers`, 557 MB on disk, which is where `e2e/run.mjs` looks. Then `npm run test:e2e` ran unchanged, with the project's own `playwright.config.ts`: it built the app and ran every browser suite under the emulators, on 2026-12-10T19:53:29Z with Node v24.23.0. It exited 0.

```text
  ✓   1 e2e/app.spec.ts:65:1 › the tree is the Daily tab in sheet order, with its marks, code and name per row, and collapsible buckets (4.3s)
  ✓   2 e2e/app.spec.ts:102:1 › a change made in the sheet appears after a reload, at the stored phase (711ms)
  ✓   3 e2e/app.spec.ts:115:1 › session-only sign-in does not survive reload and keeps nothing on the device (442ms)
  ✓   4 e2e/app.spec.ts:121:1 › a trusted device opens the last tracker offline at its phase, with phase events disabled (1.2s)
  ✓   5 e2e/app.spec.ts:154:1 › a new release shows after one reload while another tab stays open (3.9s)
  ✓   6 e2e/app.spec.ts:188:1 › an unreachable server without a saved copy says so and shows no rows (504ms)
  ✓   7 e2e/app.spec.ts:198:1 › sign-out clears all tabs and allows a different account (823ms)
  ✓   8 e2e/app.spec.ts:205:1 › a cleanup blocked by an old tab still removes the saved tracker first (5.4s)
  ✓   9 e2e/app.spec.ts:221:1 › unsupported persistence gives an actionable error (278ms)
  ✓  10 e2e/chatkit/assistant.spec.ts:6:1 › Assistant real ChatKit greeting, follow-up, new chat and map preservation (6.6s)
  ✓  11 e2e/chatkit/help.spec.ts:40:1 › GS-26: the round microphone opens a read-only assistant that sees only what this screen shows (655ms)
  ✓  12 e2e/chatkit/help.spec.ts:66:1 › GS-27: the field microphone types into its own field and never reaches the assistant (533ms)
  -  13 e2e/chatkit/hosted.spec.ts:3:1 › hosted recovery copy, expired thread and New chat work with real ChatKit UI
  ✓  14 e2e/colors.spec.ts:40:1 › a palette color shows at once and reaches its own cell, and the palette offers all five (6.1s)
  ✓  15 e2e/colors.spec.ts:63:1 › a tap steps a mark to its next color at once, and blue sends nothing (3.0s)
  ✓  16 e2e/colors.spec.ts:73:1 › a cell that changed in the sheet refuses the change, keeps the sheet value and says Not saved (3.0s)
  ✓  17 e2e/colors.spec.ts:82:2 › a Google failure keeps the change on the device, marked, and the chip says it will retry (6.8s)
  ✓  18 e2e/colors.spec.ts:82:2 › a lost connection keeps the change on the device, marked, and the chip says it will retry (6.8s)
  ✓  19 e2e/colors.spec.ts:97:1 › an unknown value sends nothing and offers no palette (3.6s)
  ✓  20 e2e/colors.spec.ts:109:1 › Close day is not in the account panel; it lives on the Close screen (595ms)
  ✓  21 e2e/daily-cycle/cycle.spec.ts:67:1 › DC-01: a whole day writes only the LifeBuckets block, then Close day saves it to History in one request (786ms)
  ✓  22 e2e/daily-cycle/cycle.spec.ts:85:1 › DC-02: with no day open, loading shows New day and writes nothing, after reloads and on a second device (671ms)
  ✓  23 e2e/daily-cycle/cycle.spec.ts:95:1 › DC-03: a day left open yesterday is reviewed and closed next morning, then today opens at Awareness (560ms)
  ✓  24 e2e/daily-cycle/cycle.spec.ts:108:1 › DC-04: an open day three days old says so; Go back writes nothing, and after its Close day only today opens (607ms)
  ✓  25 e2e/daily-cycle/cycle.spec.ts:122:1 › DC-05: after Close day only tomorrow is offered; a day planned ahead resumes next morning at its phase (591ms)
  ✓  26 e2e/daily-cycle/cycle.spec.ts:138:1 › DC-06 and DC-07: another device shows the move once shown again, and a stale move is refused with no write (1.2s)
  ✓  27 e2e/daily-cycle/cycle.spec.ts:159:1 › DC-09: Back from Do to Plan writes only the phase, lands at the end of thinking, and keeps every done mark (518ms)
  ✓  28 e2e/daily-cycle/cycle.spec.ts:172:1 › DC-11: Undo opening on Awareness cancels the day only while no Day cell is colored (458ms)
  ✓  29 e2e/daily-cycle/cycle.spec.ts:183:1 › DC-12: a trusted device offline keeps its saved phase, disables every phase event, and shows the stored phase back online (1.1s)
  ✓  30 e2e/daily-cycle/cycle.spec.ts:209:1 › DC-13: a device not marked trusted makes no change offline, says it cannot reach the server, and keeps nothing (263ms)
  ✓  31 e2e/daily-cycle/cycle.spec.ts:223:1 › DC-17: a Done from a device still on Do after another closed the day is refused, and it shows Closed (3.1s)
  ✓  32 e2e/daily-cycle/cycle.spec.ts:238:1 › DC-20: the four sliders and the note are stored with the move to Plan, as text, and every device shows them (925ms)
  ✓  33 e2e/daily-cycle/cycle.spec.ts:263:1 › DC-21: Close day with the check-in and a reflection creates a 20-column History and offers only tomorrow (378ms)
  ✓  34 e2e/daily-cycle/cycle.spec.ts:281:1 › Close day that does not finish keeps the day open and says why (GUI page 09) (386ms)
  ✓  35 e2e/daily-cycle/cycle.spec.ts:297:1 › a move the server cannot confirm says so and shows what the tracker holds, with no retry (S010-AC04) (389ms)
  ✓  36 e2e/daily-cycle/cycle.spec.ts:309:1 › the switchover: an old tab still holding a day shows New day, and Open today ends that day silently (S010-AC12) (354ms)
  ✓  37 e2e/daily-cycle/guided.spec.ts:86:1 › DC-23: Open today shows Awareness, read-only; the step to Feel and a reload write nothing, and keep the step (885ms)
  ✓  38 e2e/daily-cycle/guided.spec.ts:109:1 › DC-24 and GS-21: a chain of views returns one step at a time, to Do at the same scroll, and writes nothing (652ms)
  ✓  39 e2e/daily-cycle/guided.spec.ts:133:1 › GS-20: Feel offers four sliders that start unset, set at 5, move by arrow keys and clear (549ms)
  ✓  40 e2e/daily-cycle/guided.spec.ts:151:1 › GS-22: detailed thinking lists the selected buckets in tracker order, keeps its step on reload, and other devices start Plan (911ms)
  ✓  41 e2e/daily-cycle/guided.spec.ts:170:1 › GS-23: a reflection changes no color; Done for today writes blue and the circle stays as it was (AC24, AC30) (2.8s)
  ✓  42 e2e/daily-cycle/guided.spec.ts:192:1 › GS-24: A · Life shows its nine pairs at 375 px on the overview and in the tree (396ms)
  ✓  43 e2e/daily-cycle/guided.spec.ts:203:1 › GS-25: names drop their repeated code on screen only (570ms)
  ✓  44 e2e/daily-cycle/guided.spec.ts:214:1 › GS-29: Undo opening shows only while the day has no marks (2.9s)
  ✓  45 e2e/daily-cycle/queue.spec.ts:71:1 › DC-25 and GS-15: eighteen quick taps show at once and go in at most three batches, 4 s apart, with no 429 (3.4s)
  ✓  46 e2e/daily-cycle/queue.spec.ts:88:1 › DC-26 and GS-16: a change whose cell moved elsewhere is refused, the tracker wins, and it is never retried (8.8s)
  ✓  47 e2e/daily-cycle/queue.spec.ts:106:1 › DC-27 and GS-19: Close day sends the queue first, then checks, then closes (507ms)
  ✓  48 e2e/daily-cycle/queue.spec.ts:120:1 › DC-27: a refused change stops Close day at Not saved, and a yellow left after the batch answers still_open (805ms)
  ✓  49 e2e/daily-cycle/queue.spec.ts:147:1 › DC-28: five failed batches retry at 5, 10, 20, 40 and 80 s, then pause; Sync now resumes and nothing is dropped (1.1s)
  ✓  50 e2e/daily-cycle/queue.spec.ts:164:1 › GS-18 and DC-28: a 429 waits 60 s, Sync now waits too, and three in a row pause (2.5s)
  ✓  51 e2e/daily-cycle/queue.spec.ts:186:1 › DC-28: a 401 refreshes the sign-in once, then pauses with Sign in again; a 422 pauses with the server message (4.5s)
  ✓  52 e2e/daily-cycle/queue.spec.ts:204:1 › DC-29 and GS-17: a trusted device keeps making marks offline, survives a reload, and sends them in one batch back online (1.1s)
  ✓  53 e2e/daily-cycle/queue.spec.ts:238:1 › AC27: a device not marked trusted keeps no queue, makes no change offline, and sends its taps on leaving the app (456ms)
  ✓  54 e2e/daily-cycle/screens.spec.ts:85:1 › GS-01: a tap on a white square shows yellow at once with a dot, then the batch saves it (2.7s)
  ✓  55 e2e/daily-cycle/screens.spec.ts:101:1 › GS-02: a tap on a red circle asks for yellow and plans nothing (2.7s)
  ✓  56 e2e/daily-cycle/screens.spec.ts:112:1 › GS-04: two taps within 2 s merge into one change, sent once (4.6s)
  ✓  57 e2e/daily-cycle/screens.spec.ts:128:1 › GS-05: blue and unknown marks send nothing (3.6s)
  ✓  58 e2e/daily-cycle/screens.spec.ts:141:1 › GS-06: a long press, Shift+Enter and "More colors" each open the palette with all five colors (3.6s)
  ✓  59 e2e/daily-cycle/screens.spec.ts:162:1 › GS-07: every mark, row, toggle and Done button has a tap area of at least 44 x 44 px, and nothing scrolls sideways (933ms)
  ✓  60 e2e/daily-cycle/screens.spec.ts:183:1 › GS-08: after Open today come Awareness, Feel with four unset sliders, then a white overview and A to G at A (508ms)
  ✓  61 e2e/daily-cycle/screens.spec.ts:204:1 › GS-09: the planned counts follow each tap, on A to G and on the overview (1.3s)
  ✓  62 e2e/daily-cycle/screens.spec.ts:223:1 › GS-10: with nothing planned, thinking says so, and Do then says to go back to Plan (484ms)
  ✓  63 e2e/daily-cycle/screens.spec.ts:237:1 › GS-11: Awareness counts all 30 reds and its drill-down lists every one, read-only (377ms)
  ✓  64 e2e/daily-cycle/screens.spec.ts:249:1 › GS-12: Do lists only the four colored luckets in map order, with progress and Current Focus (337ms)
  ✓  65 e2e/daily-cycle/screens.spec.ts:259:1 › GS-13: Done writes blue at once, and the progress follows (2.7s)
  ✓  66 e2e/daily-cycle/screens.spec.ts:272:1 › GS-14: each phase lists only its rows; the tree is a view, read-only outside Plan, and absent without a day (1.3s)
  ✓  67 e2e/daily-cycle/screens.spec.ts:293:1 › GS-28: a blue circle is the best condition and plans nothing (2.9s)
  ✓  68 e2e/matrix.spec.ts:5:1 › matrix boundaries, semantic states, ordering and responsive alignment (761ms)
  ✓  69 e2e/tracker/tracker.spec.ts:44:1 › a user with no tracker sees how to link one, and linking adds the LifeBuckets tab (323ms)
  ✓  70 e2e/tracker/tracker.spec.ts:65:1 › refused links say why, and nothing is stored or created (530ms)
  ✓  71 e2e/tracker/tracker.spec.ts:79:1 › Copy puts the share address on the clipboard (2.6s)
  ✓  72 e2e/tracker/tracker.spec.ts:92:1 › the avatar shows each user’s own initial and never the email (554ms)
  ✓  73 e2e/tracker/tracker.spec.ts:105:1 › the round microphone and the full assistant page show only to an allowed user, and the microphone only online (602ms)
  ✓  74 e2e/tracker/tracker.spec.ts:135:1 › a sign-in without a verified email cannot use a tracker (231ms)
  ✓  75 e2e/tracker/tracker.spec.ts:141:1 › two users see only their own trackers, and linking the other one’s is refused (1.3s)
  ✓  76 e2e/tracker/tracker.spec.ts:162:1 › Open today opens the device’s own date, another device shows that day and phase, and a mark after it closed elsewhere is refused (3.6s)
  ✓  77 e2e/tracker/tracker.spec.ts:200:1 › a tracker no longer shared with LifeBuckets ends the link and shows no rows (380ms)
  ✓  78 e2e/tracker/tracker.spec.ts:215:2 › a changed Daily header is named, with no rows and no write (229ms)
  ✓  79 e2e/tracker/tracker.spec.ts:215:2 › a lost Daily tab is named, with no rows and no write (230ms)
  ✓  80 e2e/tracker/tracker.spec.ts:215:2 › an unreadable open day is named, with no rows and no write (232ms)
  ✓  81 e2e/tracker/tracker.spec.ts:215:2 › an unreadable phase is named, with no rows and no write (233ms)
  ✓  82 e2e/tracker/tracker.spec.ts:223:1 › a lost LifeBuckets tab asks for the link again, which restores it (305ms)
  ✓  83 e2e/tracker/tracker.spec.ts:230:1 › no Google token reaches the browser, and the canary row stays out of storage on an untrusted device (542ms)
  1 skipped
  82 passed (2.4m)
```

## Pablo's confirmations, 10 December 2026

Asked in 00's chat, Pablo chose the recommended answer to both:
- **Asking the assistant waits for the queue:** asking sends the device's queue first and waits up to 10 s for it, "as Close day does" (05's page 23): "Yes (Rec.)".
- **Where "Planned ahead" shows:** only on screens that name the day, such as Awareness and Do, and not on the overview, which shows no date: "Yes (Rec.)".
