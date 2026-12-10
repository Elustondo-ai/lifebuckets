# Close: check that nothing is left over, then close the day

Close is the review before the day ends, usually at night. The LifeBuckets user sees how many luckets were planned, done and still open, and a short list of checks. Close day stays disabled until every check passes, so a day never closes with loose ends or numbers that disagree with the tracker. Closing saves the day in the tracker's History tab, clears today's Action squares and returns to New day. It is final.

**Status.** Updated on 10 December 2026 for v2.1, on Pablo's choices of that day ([v2 page 06](v2/06-decisions.md)): Close waits for the queue (choice 3). Pablo hasn't reviewed Close, so everything else is kept as Sprint 009 built it; Git keeps that version, last at `d237d84`. This is a GUI Specs proposal: not reviewed, and v2.1 isn't built.

<a href="v2/images/19-close-shared.png"><img src="v2/images/19-close-shared.png" width="640" alt="MOCKUP. Close as Sprint 009 specified it, beside panels listing what v2.1 adds: the menu and sync chip in the header, the round microphone in the action bar, and Close day waiting for an empty queue."></a>

*Figure: MOCKUP, not the live app. Close keeps its behavior and gains only the shared controls; rendered in Chrome on 9 December 2026.*

## Elements

| # | Element | Exact text | Accessible name | Notes |
| --- | --- | --- | --- | --- |
| – | Heading, `<h2>` | Review Tuesday, Dec 8 | The same | The open day, which may be an older one |
| 1 | Tiles, `<dl>` | {n} planned · {d} done · {o} still open | "Planned 5, done 3, still open 2" | Action squares, with waiting changes counted. Planned: red, yellow, green or blue; done: blue; open: red, yellow or green |
| 2 | Checks card | Ready to close?, then one line per check with ✓, ◷ or ✕ | Each line starts "Passed:", "Waiting:" or "Not yet:" | Icons are `aria-hidden` |
| 3 | Open lucket row | {code} {name} · Done · Not today | "Mark A34 Family done", "A34 Family: not today" | Buttons 44 px tall. Done writes blue and Not today writes green, fine to miss ([GQ-06](11-open-questions.md)). Both change at once and queue |
| 4 | Reason line | Resolve the {k} open luckets to close the day. | Linked to Close day | Names the first failing check; {k} counts only red and yellow, since green may stay |
| 5 | Back slot | ‹ Back to Do | "Back to Do" | Sends `back` to `do`; the steps bar reaches Plan or Opening |
| 6 | Forward, dark | Close day | "Close day, Tuesday, Dec 8" | `aria-disabled` until every check passes or waits; then sends `close` (T8). No dialog ([GQ-07](11-open-questions.md)) |
| 7 | History line, under the buttons | Close day saves today, with its check-in and reflections, in your tracker's History tab, then clears today's Action squares. | Linked to Close day | Always shown |
| 8 | Header and microphone | ☰ · sync chip · round microphone | As on [page 02](02-shared-layout-and-states.md) | They replace the Assistant link. The assistant reads and answers here; it never resolves a lucket |

## Checks

| Check | Passes when | Otherwise |
| --- | --- | --- |
| Your tracker has every change made today. | The queue is empty and the last batch worked | ◷ "3 changes are waiting. Close day sends them first." If sync is paused: ✕ "Sync is paused. 3 changes are kept on this device." with Sync now |
| The numbers match the Daily tab. | A fresh read gives the same tiles | "Your tracker changed elsewhere. Reload to see it." with Reload |
| Every planned lucket has an outcome. | No Action square is red or yellow; green may stay ([GQ-15](11-open-questions.md)) | The open lucket rows (element 3) |

## Close day with changes waiting

One tap does it all ([UI model page 13](../ui-model/13-v2.1-saving-at-once.md)). Close day reads "Saving 3 changes…" while the queue is sent, then "Checking…" while the checks run on the fresh rows the batch answer carries. If every check passes, it sends `close` and reads "Saving to History and closing…". A refused change stops it: the row shows "Not saved. Your tracker shows {color}.", and the checks show what is left. The UI model confirmed the one tap ([page 07](../ui-model/07-api-proposal.md)).

## States

| State | What changes |
| --- | --- |
| Nothing planned | Tiles 0 · 0 · 0 and "Nothing was planned today."; the other checks still apply |
| Close failed | 502 `close_incomplete`: "Close day did not finish. Nothing changed, and the day is still open. Try again." The History rows, the clear and the end of the day land together or not at all |
| History tab in the way | 422 `history_layout`: "Your tracker's History tab already holds rows under other headings. Rename that tab, then close the day." Nothing is written |
| Still open | 409 `still_open`: "A planned lucket is still red or yellow. Resolve it, then close." The page reads the tracker again |
| Offline, trusted device | Done and Not today still change and queue; Close day is disabled with "Closing needs a connection." |

Close day can't be undone (Pablo, 9 December). After closing today, the user sees [Closed](10-closed.md); after closing an older day, [New day](03-new-day.md) for the device's today.
