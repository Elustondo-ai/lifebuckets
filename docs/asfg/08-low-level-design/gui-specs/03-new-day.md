# New day: a quiet start before the day is open

New day is what the LifeBuckets user sees when no day is open, usually first thing in the morning. It is deliberately clean: today's date, the state "new", and one button that opens the day. It shows no map, read-only or otherwise. It is the UI model's `new-day` view.

**Status.** GUI Specs proposal, ASFG-08, 8 December 2026, from [storyboard screen 1](../28-daily-cycle-storyboard.md); updated on 9 December for Pablo's decisions as 07 records them ([page 24](../../07-planning/24-daily-cycle-sprint-proposal.md)). Not reviewed; nothing is built.

<a href="images/03-new-day.png"><img src="images/03-new-day.png" width="320" alt="MOCKUP. LifeBuckets header with the Assistant link and avatar P, the date Tuesday, Dec 8, a grey chip New day · not open yet, empty space, and a dark Open today button at the bottom."></a>

*Figure: MOCKUP, not the live app. Static HTML at 390 px, rendered in Chrome on 9 December 2026.*

## Elements

| # | Element | Exact text | Accessible name | Notes |
| --- | --- | --- | --- | --- |
| 1 | Header | LifeBuckets · avatar | Avatar: "Account" | As today, with today's owner-only "Assistant ↗" link. No steps bar: no day is open |
| 2 | Date, `<h2>` with `<time>` | Tuesday, Dec 8 | The same | The device's today, 36 px |
| 3 | State chip | New day · not open yet | The same | Grey pill |
| 4 | Next | Open today → | "Open today, Tuesday, Dec 8" | The only way a day opens (S009-AC01). Sends `open` with the device's date, then shows [Feel](05-feel.md) once the tracker answers. No Back |

## Deferred from this sprint

Pablo also asked for one message from the Assistant about the user's own life, and for the commitments before 10:00. Both wait. The Assistant's cards are deferred to a later sprint (07's decision D2), and commitments have no source yet ([GQ-10](11-open-questions.md)). New day uses their "No Assistant" and "no commitments source" states, so it shows neither. When they return, the message card goes under the chip and the commitments card under it, as the [storyboard](../28-daily-cycle-storyboard.md) draws them.

## States

| State | What changes |
| --- | --- |
| Offline | Today's offline notice; Open today disabled with "Opening a day needs a connection." |
| Opening | Open today reads "Opening…", disabled, until the tracker answers |
| Open failed | 502 `close_incomplete` or `google_unavailable`, nothing changed: "Today did not open. Try again." above the button. 502 `unconfirmed` shows today's message and the page reads the tracker again; a 400 `invalid_date` shows today's message |
| History tab in the way | 422 `history_layout`: "Your tracker's History tab already holds rows under other headings. Rename that tab, then open the day." Nothing is written |
| Already closed | 409 `already_closed`, from a stale page after another device closed today: "That day is already closed." The page reads the tracker again and shows [Closed](10-closed.md) |

At the switchover to this design, a day still open under the old layout shows nothing special: the user sees New day, and the first Open today closes it silently in Close day's single batch: the old day goes to History, the Day cells are cleared, and the new day opens at Feel. No checks run and no Close screen shows (Pablo, 9 December; [UI model page 06](../ui-model/06-what-opens-on-load.md)).
A user who taps Back on Feel before marking anything returns here, and the day is not open ([UI model T6](../ui-model/02-transitions-and-back.md)).
Variants: an older day still open is [page 04](04-new-day-older-day-open.md), and the evening after Close day is [Closed](10-closed.md).
