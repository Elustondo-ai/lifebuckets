# New day when an older day is still open

Sometimes the user goes to bed without closing the day, or skips LifeBuckets for a few days. The next time they open the app, New day shows today's date and says which older day is still open and how long ago it was. Today can't be opened until that day is closed. This is the UI model's `day-left-open` view; like New day, it shows no map.

**Status.** Updated on 10 December 2026 for v2.1, on Pablo's choices of that day ([v2 page 06](v2/06-decisions.md)). Updated on 11 December 2026 for SPRINT-012: the switchover closes into a copy. Sprint 010 built the earlier version; Git keeps it, last at `7a338b8`. This is a GUI Specs proposal: not reviewed, and v2.1 isn't built. Only the frame and the button labels change.

<a href="images/04-older-day-open.png"><img src="images/04-older-day-open.png" width="300" alt="MOCKUP. Header, the date Tuesday, Dec 8 and the chip New day · not open yet, then an amber card: Saturday, Dec 5 is still open. That was 3 days ago. Close it first, then open today. At the bottom, a white ← Dec 5 button and a dark Review and close Dec 5 button."></a>

*Figure: MOCKUP, not the live app: Sprint 009's mockup, rendered in Chrome on 9 December 2026. In v2.1 the header and action bar follow [page 02](02-shared-layout-and-states.md): ☰, the sync chip and the command bar ([page 01](01-navigation.md), row 5), with "‹ Dec 5" in place of "← Dec 5".*

## Elements

The header, date and chip are as on [New day](03-new-day.md). Commitments stay hidden ([GQ-10](11-open-questions.md)).

| # | Element | Exact text | Accessible name | Notes |
| --- | --- | --- | --- | --- |
| 1 | Warning card, amber | **{Day} is still open.** That was {n} days ago. / Close it first, then open today. | Section "{Day} is still open" | One day old: "That was yesterday." The stored date, not the opening time, is what is old |
| 2 | Back slot, outlined | ‹ Dec 5 | "Go back to Saturday, Dec 5" | A `step` to that day's stored phase, at its first step. It writes nothing, and the next load asks again |
| 3 | Forward, dark | Review and close Dec 5 | "Review and close Saturday, Dec 5" | Sends `review`, then shows [Close](09-close.md) for that day. If its stored phase is already Close, it is a `step` that only shows Close |
| 4 | Command bar | "Tell LifeBuckets…" | As on [page 01](01-navigation.md), row 5 | As everywhere ([page 12](12-assistant-bar.md)) |

{Day} uses `displayDay` ("Saturday, Dec 5"); the buttons use the short form ("Dec 5"), so both fit beside the microphone at 375 px.

## After "‹ Dec 5"

The stored phase's screen shows the old day's date as its heading, with this notice under the steps bar: "Saturday, Dec 5 is still open, 3 days ago. Close it to start today." It has a 44 px "Review and close" link button, which sends `review`. Every button works as usual for that day. Closing it needs the same checks as today (07's D4).

## States

| State | What changes |
| --- | --- |
| Offline | Today's offline notice. "‹ Dec 5" still works, because it writes nothing; "Review and close" is disabled with "Closing needs a connection." |
| Review failed | "Dec 5 did not move to Close. Try again." |
| Changed elsewhere | If another device closed Dec 5, the 409 `changed` notice shows and the page becomes [New day](03-new-day.md) for today |
| Changes waiting for Dec 5 | They stay in the queue and are sent as usual. Close's first check waits for them ([page 09](09-close.md)) |

A day left open under the old layout never shows here: the first Open today closes it into a copy ([New day](03-new-day.md)). After the old day is closed, the user lands on New day for the device's today. The days in between aren't created ([UI model page 06](../ui-model/06-what-opens-on-load.md)).
