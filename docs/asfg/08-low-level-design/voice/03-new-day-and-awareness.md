# New day, an older day still open, and Awareness by voice

These screens come before and at the start of a day. New day opens today. An older day still open must be closed first. Awareness is Opening's first step, which shows what needs attention and is read-only ([GUI pages 03, 04 and 17](../gui-specs/README.md); `NewDay.tsx`, `Awareness.tsx`). Its marks aren't buttons, so "mark Mind red" there answers "You can't change that color on this screen."

![Awareness, a mockup: two cards, "Time-critical today" and "In poor condition now", with counts by category and a link to show the red areas.](../gui-specs/v2/images/02a-awareness-summary.png)

*Figure 1: Awareness's summary. This is a GUI v2.1 mockup, not a screenshot; the bar is drawn as it was before SPRINT-014. It draws "Continue: Feel" dark, but in the code it's an outlined step, and it draws "Undo opening" outlined. Pablo decided on 17 December that Undo opening becomes dark, because it moves the day ([page 07](07-differences-and-questions.md), D1), and SPRINT-015 built it.*

## New day (`new-day`)

| What you can say | What it does | Moves the day | Undo |
| --- | --- | --- | --- |
| "open today", "start my day", "let's begin" | `new-day.open-today` works the dark "Open today": `open` with the device's date, landing on Awareness. It asks first and is disabled offline. | **yes**, asks first | Undo opening, while the day has no colored square and no reflection |

## An older day still open (`day-left-open`)

| What you can say | What it does | Moves the day | Undo |
| --- | --- | --- | --- |
| "go back to Saturday", "show me Dec 5" | `day-left-open.go-back` works "‹ Dec 5", which shows the old day at its stored phase and writes nothing | no | This screen |
| "review and close Dec 5", "close the old day" | `day-left-open.review` works the dark "Review and close Dec 5": `review`, landing on Close. It asks first and is disabled offline. | **yes**, asks first | The day back in its earlier phase (asks first) |

## Awareness (`awareness`)

| What you can say | What it does | Moves the day | Undo |
| --- | --- | --- | --- |
| "show the red areas", "what's in poor condition?" | `awareness.show-reds` works "Show the {n} areas ›". It is there only when an area is red. | no | The summary |
| "open Things", "collapse Life" | `awareness.group:{categoryId}` opens or closes one category's red areas | no | The group as it was |
| "add a note for Mind", "I want to write about Health" | `awareness.note:{itemId}` works "Add a note", which opens the bucket's page as a view with its reflection field ready | no | Awareness |
| "back to the summary" | `awareness.summary` works "‹ Summary", or the header's "‹ The {n} areas" | no | The red areas |
| "continue", "go to Feel" | `awareness.continue` works "Continue: Feel" | no | Awareness |
| "undo opening", "I didn't mean to open today" | `awareness.undo-opening` works "Undo opening": `cancel`, back to New day. It is there only while no square is colored and no reflection or outcome is kept, and it asks first. | **yes**, asks first | none: say "open today" again |

The Awareness rows are the same on the red-areas list, which is part of this step.
