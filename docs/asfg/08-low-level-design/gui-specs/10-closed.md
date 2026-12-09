# Closed: the evening after Close day

After the user closes today, LifeBuckets returns to its not-yet-open state: today's date marked as closed, a line saying the day was saved in History, and an optional offer to plan tomorrow tonight. No day is open, so normally the user rests and opens the next day in the morning ([GQ-09](11-open-questions.md)). The screen shows no map. This is the UI model's `day-closed` view; after midnight it becomes the next date's [New day](03-new-day.md).

**Status.** GUI Specs proposal, ASFG-08, 8 December 2026, from [storyboard screen 8](../28-daily-cycle-storyboard.md) and [UI model page 06](../ui-model/06-what-opens-on-load.md); updated on 9 December for Pablo's decisions as 07 records them ([page 24](../../07-planning/24-daily-cycle-sprint-proposal.md), S009-AC10). Not reviewed; nothing is built.

<a href="images/10-closed.png"><img src="images/10-closed.png" width="320" alt="MOCKUP. Header, the date Tuesday, Dec 8, a green chip Closed at 22:41, the line This day is saved in your tracker's History tab., then at the bottom a white outlined button Plan Wednesday, Dec 9 now and the line Or rest. After midnight this page shows Wednesday as a new day."></a>

*Figure: MOCKUP, not the live app. Static HTML at 390 px, rendered in Chrome on 9 December 2026.*

## Elements

The header and date are as on [New day](03-new-day.md). There is no steps bar and no Back: Close is final, so a closed day cannot be reopened.

| # | Element | Exact text | Accessible name | Notes |
| --- | --- | --- | --- | --- |
| 1 | State chip, green | Closed at 22:41 | "Closed at 22:41" | The tab's Closed at, in the device's time and 24-hour form |
| 2 | History line | This day is saved in your tracker's History tab. | Plain text | True whenever this screen shows: the History rows and the end of the day land together |
| 3 | Plan ahead, outlined | Plan Wednesday, Dec 9 now | The same | Optional. Sends `open` with tomorrow's date, then shows [Feel](05-feel.md) for Wednesday, labelled "Planned ahead". Today is never offered again |
| 4 | Rest line | Or rest. After midnight this page shows Wednesday as a new day. | Plain text | Linked to the button by `aria-describedby` |

The plan-ahead button is outlined, not dark, because resting is the usual choice. The Assistant's evening summary and tomorrow's commitments are deferred (07's D2, [GQ-10](11-open-questions.md)).

## States

| State | What changes |
| --- | --- |
| Opening tomorrow | The button reads "Opening…", disabled, until the tracker answers |
| Open failed | "Wednesday did not open. Try again."; a 400 `invalid_date` shows today's message |
| Already closed | 409 `already_closed`: "That day is already closed." The page reads the tracker again |
| Offline | Today's offline notice; the button disabled with "Opening a day needs a connection." |
| After midnight | The next load or visit shows [New day](03-new-day.md) for the new date |

If the user planned Wednesday tonight, the morning load resumes Wednesday at the phase they left it (07's D4).
