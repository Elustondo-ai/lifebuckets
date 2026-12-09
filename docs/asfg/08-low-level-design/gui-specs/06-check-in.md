# Check-in: how the user feels, in under a minute

The check-in is the second screen of Feel, and Feel always asks it after Open today, with no setting to turn it off: "more measures of feeling are better than less" (Pablo, 9 December). Pablo asked for a couple of mood questions: how energetic the user is, whether they are sad, how they feel. Two taps are enough and every question can be skipped. The answers are saved in the user's own tracker for that day, so they come back after Back and on another device.

**Status.** GUI Specs proposal, ASFG-08, 8 December 2026, from Pablo's description that day and [storyboard screen 4](../28-daily-cycle-storyboard.md); updated on 9 December, when Pablo placed the answers in the tracker (07's D1, S009-AC16). Not reviewed; nothing is built. Where in the tracker they live is the [UI model's](../ui-model/README.md): LifeBuckets rows 8 to 10, still to be agreed with 05.

<a href="images/06-check-in.png"><img src="images/06-check-in.png" width="320" alt="MOCKUP. Header, steps bar with Feel current, the heading How are you today?, an Energy card with buttons 1 to 5 and 3 selected, labelled Drained and Full of energy, a Mood card with six chips where Calm and Tired are selected, an optional text box under Anything weighing on you?, and an action bar with ← Back and Next: Plan."></a>

*Figure: MOCKUP, not the live app. Static HTML at 390 px, rendered in Chrome on 9 December 2026. The selections are samples.*

## Elements

| # | Element | Exact text | Accessible name | Notes |
| --- | --- | --- | --- | --- |
| 1 | Heading, `<h2>` | How are you today? | The same | Not "this morning": the check-in may happen at any hour |
| 2 | Energy, single choice | Energy · 1 2 3 4 5 · Drained … Full of energy | Radio group "Energy, from 1 drained to 5 full of energy"; options "1, drained" to "5, full of energy" | Five buttons about 62 × 48 px; tapping the chosen one again clears it |
| 3 | Mood, any number | Mood · pick any · Calm, Happy, Tired, Anxious, Sad, Irritated | Group "Mood"; each a toggle with `aria-pressed` | Chips 44 px tall, wrapping |
| 4 | Note, optional | Anything weighing on you? (optional) · placeholder "A few words…" | Label is the question | Up to 280 characters; three lines tall |
| 5 | Back | ← Back | "Back to Feel" | Shows Feel's first screen. No event; choices not yet sent stay on screen |
| 6 | Next | Next: Plan → | "Next: Plan" | Sends `checkIn` = {energy 1 to 5 or null, moods, note or null} with the move to Plan (`next`, T2); a skipped question goes as null or an empty list. Always enabled |

Choices are screen-only until Next; the saved answers are model data ([UI model page 10](../ui-model/10-component-architecture.md)).

## States

| State | What changes |
| --- | --- |
| First visit, or every question skipped | Nothing selected and the note empty; the two look the same, by design |
| Answered before | Coming back from Plan, or on another device, shows `cycle.checkIn` as read from the tracker; answering again replaces it |
| Saving | Next reads "Saving…"; the choices are disabled until the tracker answers |
| Not saved | Any failure, including 400 `invalid_request`: "Your check-in was not saved. Try again." The choices stay on screen, and the phase stays Feel |
| Offline | Today's offline notice; the saved answers show read-only; choices, note and Next are disabled, with "Saving a check-in needs a connection." |

Pablo confirmed the questions on 8 December ([GQ-01](11-open-questions.md)). The Assistant is deferred to a later sprint and does not use the answers in this one.
