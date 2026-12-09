# Close: check that nothing is left over, then close the day

Close is the review before the day ends, usually at night. The LifeBuckets user sees how many luckets were planned, done and still open, and a short list of checks. Close day stays disabled until every check passes, so a day never closes with loose ends or numbers that disagree with the tracker. Closing saves the day in the tracker's History tab, clears today's Action squares and returns to New day. It is final.

**Status.** GUI Specs proposal, ASFG-08, 8 December 2026, from Pablo's description that day and [storyboard screen 7](../28-daily-cycle-storyboard.md); updated on 9 December for his decisions as 07 records them ([page 24](../../07-planning/24-daily-cycle-sprint-proposal.md), S009-AC09 and AC10). Not reviewed; nothing is built. Pablo chose the History tab over a dated backup tab; 05 designed it ([UI model page 04](../ui-model/04-writing-a-transition.md)).

<a href="images/09-close.png"><img src="images/09-close.png" width="320" alt="MOCKUP. Steps bar with Close current, the heading Review Tuesday, Dec 8, three tiles 5 planned, 3 done, 2 still open, a Ready to close? card with two green ticks and one red cross for 2 planned luckets with no outcome, each with Done and Not today buttons, the reason Resolve the 2 open luckets to close the day, a greyed Close Tuesday, Dec 8 button beside ← Back, and under them the line Close day saves today in your tracker's History tab, then clears today's Action squares."></a>

*Figure: MOCKUP, not the live app. Static HTML at 390 px, rendered in Chrome on 9 December 2026. The counts and luckets are samples.*

## Elements

| # | Element | Exact text | Accessible name | Notes |
| --- | --- | --- | --- | --- |
| – | Heading, `<h2>` | Review Tuesday, Dec 8 | The same | The open day, which may be an older one |
| 1 | Tiles, `<dl>` | {n} planned · {d} done · {o} still open | "Planned 5, done 3, still open 2" | Action squares only. Planned: red, yellow, green or blue; done: blue; open: red, yellow or green |
| 2 | Checks card | Ready to close?, then one line per check with ✓ or ✕ | Each line starts "Passed:" or "Not yet:" | Icons are `aria-hidden` |
| 3 | Open lucket row | {code} {name} · Done · Not today | "Mark A34 Family done", "A34 Family: not today" | Buttons 44 px tall. Done asks for blue; Not today asks for green, fine to miss ([GQ-06](11-open-questions.md)) |
| 4 | Reason line | Resolve the {k} open luckets to close the day. | Linked to the Close button | Names the first failing check; {k} counts only red and yellow, since green may stay |
| 5 | Back | ← Back | "Back to Do" | Sends `back` to Do; the steps bar reaches Plan or Feel |
| 6 | Close button | Close Tuesday, Dec 8 | The same | `aria-disabled` until every check passes; then sends `close` (T8). No dialog ([GQ-07](11-open-questions.md)) |
| 7 | History line, under the buttons | Close day saves today in your tracker's History tab, then clears today's Action squares. | Linked to the Close button by `aria-describedby` | Always shown, enabled or not (02's note on page 08) |

## Checks

| Check | Passes when | Otherwise |
| --- | --- | --- |
| Your tracker has every change made today. | No color write is pending or failed | "1 change was not saved. Try again." and Try again |
| The numbers match the Daily tab. | A fresh read gives the same tiles | "Your tracker changed elsewhere. Reload to see it." and Reload |
| Every planned lucket has an outcome. | No Action square is red or yellow; green may stay ([GQ-15](11-open-questions.md)) | The open lucket rows (element 3) |

An older open day passes the same checks (07's D4).

## States

| State | What changes |
| --- | --- |
| Checking | Each check shows "Checking…"; the button is disabled |
| Nothing planned | Tiles 0 · 0 · 0 and "Nothing was planned today."; the other checks still apply |
| Closing | The button reads "Saving to History and closing…" until the tracker answers |
| Close failed | 502 `close_incomplete`: "Close day did not finish. Nothing changed, and the day is still open. Try again." Close day is one request: the History rows, the clear and the end of the day land together or not at all |
| History tab in the way | 422 `history_layout`, only when History already holds rows under other headings: "Your tracker's History tab already holds rows under other headings. Rename that tab, then close the day." Nothing is written; the day stays open. An empty History tab with other headings is fixed by the first Close itself |
| Still open | 409 `still_open`, the server's own check: "A planned lucket is still red or yellow. Resolve it, then close." The page reads the tracker again |
| Offline | Today's offline notice; the button disabled with "Closing needs a connection." |

Close day cannot be undone (Pablo, 9 December). After closing today, the user sees [Closed](10-closed.md); after closing an older day, [New day](03-new-day.md) for the device's today.
