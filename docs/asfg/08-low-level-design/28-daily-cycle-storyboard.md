# The daily cycle: storyboard

LifeBuckets is meant to be used once a day, in phases. When the user opens the app in the morning, they see a quiet **New day** page, then open the day. Next they check how they feel (**Feel**), choose which luckets to attend (**Plan**), and work through only those (**Do**). At night they review the day and close it (**Close**), which returns them to New day. Weekly and monthly reviews come later and are not covered here.
This page shows the eight screens of that cycle as phone mockups. [Page 29](29-daily-cycle-phases-and-rules.md) states the phases, the rules between them, what the tracker stores, and Pablo's answers.

**Status.** ASFG-08 drew this on 8 December 2026 from Pablo's spoken description of the same day, and updated it on 9 December with his answers. It is a proposal: nobody has reviewed it, nothing is built, and 03 updates the use cases in the sprint align. Cards marked LATER, the Assistant's messages and the commitments, wait for a later sprint; both are invented samples. Bucket names and Status colors come from the DEV tracker.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> NewDay
    NewDay --> Feel: Open today
    Feel --> Plan: Check in, or skip
    Plan --> Do: Continue
    Do --> Close: Continue
    Close --> NewDay: Close day backs up, then resets
    Plan --> Feel: back
    Do --> Plan: back
    Close --> Do: back
    NewDay --> Close: an older day is still open
```

*Figure: The daily cycle. A day is open from "Open today" until "Close day". While it is open, the user can go back to any phase already visited. If an older day is still open, New day sends the user to close it first.*

## The screens

![All eight screens side by side, from New day through Feel, Plan, Do and Close, and back to New day.](images/daily-cycle-storyboard/overview.png)

| Mockup | Screen | What it shows |
| --- | --- | --- |
| <a href="images/daily-cycle-storyboard/1-new-day.png"><img src="images/daily-cycle-storyboard/1-new-day.png" width="110" alt="Tuesday, Dec 8, not open yet, with an Open today button. The Assistant's message and two commitments are marked LATER."></a> | [1 · New day](images/daily-cycle-storyboard/1-new-day.png) | No day is open. Today's date and Open today, with no map. The Assistant's message and the commitments come later. |
| <a href="images/daily-cycle-storyboard/2-day-left-open.png"><img src="images/daily-cycle-storyboard/2-day-left-open.png" width="110" alt="Tuesday, Dec 8, with a warning that Saturday, Dec 5 is still open, and a button to review and close it."></a> | [2 · A day left open](images/daily-cycle-storyboard/2-day-left-open.png) | An older day is still open, one or more days old. The user closes it first, or goes back to it. |
| <a href="images/daily-cycle-storyboard/3-feel.png"><img src="images/daily-cycle-storyboard/3-feel.png" width="110" alt="Feel step: three luckets with a red Status circle, and today's commitments marked LATER."></a> | [3 · Feel](images/daily-cycle-storyboard/3-feel.png) | The day is open. Before any planning, it lists the luckets marked urgent, read-only. |
| <a href="images/daily-cycle-storyboard/4-check-in.png"><img src="images/daily-cycle-storyboard/4-check-in.png" width="110" alt="Check-in: an energy scale from 1 to 5, mood choices and an optional note."></a> | [4 · Check-in](images/daily-cycle-storyboard/4-check-in.png) | Asked by default after Open today: energy, mood, and an optional note, each skippable. The answers are saved in the tracker for that day. |
| <a href="images/daily-cycle-storyboard/5-plan.png"><img src="images/daily-cycle-storyboard/5-plan.png" width="110" alt="Plan step: a dark bar saying 5 planned today, above today's map with a few Action squares in yellow or red."></a> | [5 · Plan](images/daily-cycle-storyboard/5-plan.png) | Today's busy map, the only phase that shows it. Every Action square starts white. A bar counts what is planned. |
| <a href="images/daily-cycle-storyboard/6-do.png"><img src="images/daily-cycle-storyboard/6-do.png" width="110" alt="Do step: 2 of 5 done, with the five planned luckets in map order, two of them blue."></a> | [6 · Do](images/daily-cycle-storyboard/6-do.png) | Only the planned luckets, in map order, each with its Current Focus. A tap moves a square to its next color; blue means done. |
| <a href="images/daily-cycle-storyboard/7-close-review.png"><img src="images/daily-cycle-storyboard/7-close-review.png" width="110" alt="Close step: 5 planned, 3 done, 2 still open, a checklist with one failing check, a disabled Close button and a line about History."></a> | [7 · Close](images/daily-cycle-storyboard/7-close-review.png) | The review before closing. The numbers, the checks, and a Close button that works only once every check passes. Close day copies the day into the History tab, then clears the Action squares. |
| <a href="images/daily-cycle-storyboard/8-closed.png"><img src="images/daily-cycle-storyboard/8-closed.png" width="110" alt="Tuesday, Dec 8, closed at 22:41, saved to History, and a button to plan Wednesday now. The Assistant's summary is marked LATER."></a> | [8 · Closed](images/daily-cycle-storyboard/8-closed.png) | Back to New day after closing, which is final. The day is saved in History. The user can rest, or open tomorrow early to plan it tonight. |

The mockups are static HTML in the app's colors and type, rendered in Chrome at 390 px wide with 2× pixels. The rendering files were kept only in the session's scratch space.
