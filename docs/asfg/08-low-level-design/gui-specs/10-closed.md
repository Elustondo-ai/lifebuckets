# Closed: the evening after Close day

After the user closes today, LifeBuckets returns to its not-yet-open state. It shows today's date marked as closed, a line saying the day was saved in History, and an optional offer to plan tomorrow tonight. No day is open, so normally the user rests and opens the next day in the morning ([GQ-09](11-open-questions.md)). The screen shows no map. This is the UI model's `day-closed` view; after midnight it becomes the next date's [New day](03-new-day.md).

**Status.** Updated on 10 December 2026 for v2.1, on Pablo's choices of that day ([v2 page 06](v2/06-decisions.md)). Sprint 009 built the earlier version; Git keeps it, last at `d237d84`. This is a GUI Specs proposal: not reviewed, and v2.1 isn't built. Only the frame, the button's weight and where it lands change.

<a href="images/10-closed.png"><img src="images/10-closed.png" width="300" alt="MOCKUP. Header, the date Tuesday, Dec 8, a green chip Closed at 22:41, the line This day is saved in your tracker's History tab., then at the bottom a white outlined button Plan Wednesday, Dec 9 now and the line Or rest. After midnight this page shows Wednesday as a new day."></a>

*Figure: MOCKUP, not the live app: Sprint 009's mockup, rendered in Chrome on 9 December 2026. In v2.1 the header and action bar follow [page 02](02-shared-layout-and-states.md), and the button is dark, since it sends a phase event.*

## Elements

The header and date are as on [New day](03-new-day.md). There is no steps bar and no back button: Close is final, so a closed day can't be reopened.

| # | Element | Exact text | Accessible name | Notes |
| --- | --- | --- | --- | --- |
| 1 | State chip, green | Closed at 22:41 | "Closed at 22:41" | The tab's Closed at, in the device's time and 24-hour form |
| 2 | History line | This day is saved in your tracker's History tab. | Plain text | True whenever this screen shows: the History rows and the end of the day land together |
| 3 | Forward, dark | Plan Wednesday, Dec 9 now | The same | Optional. Sends `open` with tomorrow's date, then shows [Awareness](17-awareness.md) for Wednesday, with the chip "Planned ahead". Today is never offered again |
| 4 | Rest line, under the button | Or rest. After midnight this page shows Wednesday as a new day. | Plain text | Linked to the button by `aria-describedby` |
| 5 | Round microphone | (icon) | "Ask the assistant" | [Page 12](12-assistant-bar.md) |

The Assistant's evening summary and tomorrow's commitments stay deferred (07's D2, [GQ-10](11-open-questions.md)). The menu leaves out the tree and the day's screens, since no day is open.

## States

| State | What changes |
| --- | --- |
| Opening tomorrow | The button reads "Opening…" and is disabled until the tracker answers |
| Open failed | "Wednesday did not open. Try again."; a 400 `invalid_date` shows today's message |
| Already closed | 409 `already_closed`: "That day is already closed." The page reads the tracker again |
| Offline | Today's offline notice; the button is disabled with "Opening a day needs a connection." |
| After midnight | The next load or visit shows [New day](03-new-day.md) for the new date |

If the user planned Wednesday tonight, the morning load resumes Wednesday at the phase they left it (07's D4).
