# Close: check that nothing is left over, then close the day

Close is the review before the day ends, usually at night. The LifeBuckets user sees how the planned luckets ended: done, under control, not today, or still to resolve. A short list of checks follows. Close day stays disabled until every check passes, so a day never closes with loose ends or numbers that disagree with the tracker. Closing saves a copy of the whole tracker, in Google Drive or in this browser, then clears today's Action squares and returns to New day. It is final.

**Status.** Updated on 11 December 2026 for SPRINT-012 (R3, R6), on Pablo's D1 to D8 ([07 page 40](../../07-planning/40-sprint-012-decisions-and-scope.md)): the copy replaces the History tab (D2, D3), and Not today is a white square with an outcome (D5). Sprint 010 built the earlier version; Git keeps it, last at `7a338b8`. This is a GUI Specs proposal: not reviewed, and not built. What happens after the Close day tap is on [page 29](29-close-copy-and-recovery.md). Updated on 14 December 2026 for SPRINT-013: the rows to resolve as one list, after the dev test's R7, which Pablo took in with Q3 ([07 page 46](../../07-planning/46-sprint-013-pablos-decisions.md)), **Proposed** by 08.

<a href="v2/images/19-close-shared.png"><img src="v2/images/19-close-shared.png" width="640" alt="MOCKUP. Close as Sprint 009 specified it, beside panels listing what v2.1 added: the menu and sync chip in the header, the round microphone in the action bar, and Close day waiting for an empty queue."></a>

*Figure: MOCKUP, not the live app: v2.1's Close, rendered in Chrome on 9 December 2026. SPRINT-012 changes its tiles, its rows' choices and the line under Close day, as below. Its round microphone is now the command bar ([page 01](01-navigation.md), row 5).*

## Elements

| # | Element | Exact text | Accessible name | Notes |
| --- | --- | --- | --- | --- |
| – | Heading, `<h2>` | Review Tuesday, Dec 8 | The same | The open day, which may be an older one |
| 1 | Tiles, `<dl>` | {n} planned · {d} done · {g} under control · {t} not today · {u} to resolve | "Planned 12, done 3, under control 2, not today 7, to resolve 0" | Each planned item counts once, from its square and outcome: blue done, green under control, white with the outcome not today, red or yellow to resolve. Zero tiles stay, so the sum is visible. **Confirmed by Pablo**, green's own count included ([07 page 41](../../07-planning/41-sprint-012-backlog.md)) |
| 2 | Checks card | Ready to close?, then one line per check with ✓, ◷ or ✕ | Each line starts "Passed:", "Waiting:" or "Not yet:" | Icons are `aria-hidden` |
| 3 | Row to resolve | {code} {name}, then the For today group: Done for today · Still to do today · Not today | Group "For today, A34 Family" | Every red or yellow item, in map order. Still to do starts selected. Done writes blue; Not today writes white with the outcome (D5). The row stays in place after a choice, so it can be changed back ([page 02](02-shared-layout-and-states.md)) |
| 4 | Reason line | {u} to resolve. Choose Done or Not today for each to close the day. | Linked to Close day | Names the first failing check; only red and yellow count, since green may stay |
| 5 | Back slot | ‹ Back to Do | "Back to Do" | Sends `back` to `do`; the steps bar reaches Plan or Opening |
| 6 | Forward, dark | Close day | "Close day, Tuesday, Dec 8" | `aria-disabled` until every check passes or waits. Then it runs [page 29](29-close-copy-and-recovery.md)'s steps. No dialog ([GQ-07](11-open-questions.md)) |
| 7 | Copy line, under the buttons | In Drive: "Close day saves a copy of your whole tracker in the History folder in your Google Drive, then clears today's Action squares." Local: "Close day saves today in this browser, then clears today's Action squares." | Linked to Close day | Always shown. A linked user with no folder adds "First, you'll choose where saved days go." (D3). No History-tab wording remains |
| 8 | Risk line, 12 px grey, Drive only | Avoid editing your tracker in Google Sheets while Close day runs. | Plain text | The brief's residual risk between the copy and the clearing |
| 9 | Header and command bar | ☰ · sync chip · the command bar | As on [page 02](02-shared-layout-and-states.md) and [page 01](01-navigation.md), row 5 | In the code a command can't resolve a lucket here; SPRINT-015 adds that, and Close day after a yes ([voice catalog](../voice/06-do-close-and-closed.md)) |

The brief's example: with 12 planned, 3 done and the other 9 marked Not today, the tiles read 12 · 3 · 0 · 9 · 0 and Close day is enabled. With 8 marked Not today and 1 still yellow, they read 12 · 3 · 0 · 8 · 1, and Close day stays disabled.

**The rows to resolve are one full-width list (R7).** Each row is at least 76 px tall, with a 1 px rule between rows, and rows never sit side by side. "{code} {name}" fills the first line, at 15 px. Under it, the For today group is one segmented control of three equal parts, 44 px tall, each label on one line; exactly one shows as selected ([page 02](02-shared-layout-and-states.md)). At 320 px the visible labels shorten to "Done · Still to do · Not today", and each keeps its full words as its accessible name. Close shows no help line under its rows: that line belongs to [page 21](21-detailed-thinking.md). In the dev test, each row was a narrow column with tall stacked buttons and the help text wrapping word by word.

## Checks

| Check | Passes when | Otherwise |
| --- | --- | --- |
| Your tracker has every change made today. | The queue is empty and the last batch worked | ◷ "3 changes are waiting. Close day sends them first." If sync is paused: ✕ "Sync is paused. 3 changes are kept on this device." with Sync now |
| The numbers match your tracker. | A fresh read gives the same tiles | "Your tracker changed elsewhere. Reload to see it." with Reload |
| Every planned lucket has an outcome. | No Action square is red or yellow; green and Not today may stay ([GQ-15](11-open-questions.md)) | The rows to resolve (element 3) |

## States

| State | What changes |
| --- | --- |
| Nothing planned | Tiles 0 · 0 · 0 · 0 · 0 and "Nothing was planned today."; the other checks still apply |
| A choice saving or refused | The newest choice shows; a refusal reads "Not saved. Your tracker shows {choice}." |
| Still open | 409 `still_open`: "A planned lucket is still red or yellow. Resolve it, then close." The page reads the tracker again |
| Copy or clearing failed | [Page 29](29-close-copy-and-recovery.md)'s recovery states; the day stays open until the clearing is done |
| Offline, trusted device | The choices still change and queue; Close day is disabled with "Closing needs a connection." In local mode, Close day works offline |

Close day can't be undone (Pablo, 9 December). After closing today, the user sees [Closed](10-closed.md); after closing an older day, [New day](03-new-day.md) for the device's today.
