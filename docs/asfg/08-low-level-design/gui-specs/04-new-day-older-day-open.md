# New day when an older day is still open

Sometimes the user goes to bed without closing the day, or skips LifeBuckets for a few days. The next time they open the app, New day shows today's date but says which older day is still open and how long ago it was. Today can't be opened until that day is closed. This is the UI model's `day-left-open` view; like New day, it shows no map.

**Status.** GUI Specs proposal, ASFG-08, 8 December 2026, from [storyboard screen 2](../28-daily-cycle-storyboard.md) and [UI model page 06](../ui-model/06-what-opens-on-load.md); updated on 9 December. Not reviewed; nothing is built.

<a href="images/04-older-day-open.png"><img src="images/04-older-day-open.png" width="320" alt="MOCKUP. Header, the date Tuesday, Dec 8 and the chip New day · not open yet, then an amber card: Saturday, Dec 5 is still open. That was 3 days ago. Close it first, then open today. At the bottom, a white ← Dec 5 button and a dark Review and close Dec 5 button."></a>

*Figure: MOCKUP, not the live app. Static HTML at 390 px, rendered in Chrome on 9 December 2026.*

## Elements

The header, date and chip are as on [New day](03-new-day.md). Commitments stay hidden ([GQ-10](11-open-questions.md)).

| # | Element | Exact text | Accessible name | Notes |
| --- | --- | --- | --- | --- |
| 1 | Warning card, amber | **{Day} is still open.** That was {n} days ago. / Close it first, then open today. | Section "{Day} is still open" | One day old: "That was yesterday." The stored date, not the opening time, is what is old |
| 2 | Back | ← Dec 5 | "Go back to Saturday, Dec 5" | Shows that day at its stored phase and writes nothing; the next load asks again |
| 3 | Next | Review and close Dec 5 → | "Review and close Saturday, Dec 5" | Sends `review`, then shows [Close](09-close.md) for that day. If its stored phase is already Close, it only shows it |

{Day} uses `displayDay` ("Saturday, Dec 5"); the buttons use the short form ("Dec 5") so both fit at 390 px.

## After "Go back"

The stored phase's screen shows the old day's date as its heading, with this notice under the steps bar: "Saturday, Dec 5 is still open, 3 days ago. Close it to start today." and a "Review and close" link button, 44 px tall, which sends `review`. Next and Back work as usual for that day. Closing it needs the same checks as today (Pablo's default, 07's D4).

## States

| State | What changes |
| --- | --- |
| Offline | Today's offline notice. "← Dec 5" still works, because it writes nothing; "Review and close" is disabled with "Closing needs a connection." |
| Review failed | "Dec 5 did not move to Close. Try again." |
| Changed elsewhere | If another device closed Dec 5, the 409 `changed` notice shows and the page becomes [New day](03-new-day.md) for today |

A day left open under the old layout never shows here: it is saved to History by the first Open today ([New day](03-new-day.md)). After the old day is closed, the user lands on New day for the device's today; the days in between are not created ([UI model page 06](../ui-model/06-what-opens-on-load.md)).
