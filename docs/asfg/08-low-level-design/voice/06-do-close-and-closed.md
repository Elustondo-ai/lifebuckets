# Do, Close and Closed by voice

Do lists today's planned buckets, each with its square and a Done button. Close reviews the day, and Close day ends it with a copy of the tracker. Closed offers tomorrow ([GUI pages 08, 09 and 10](../gui-specs/README.md); `DoList.tsx`, `CloseDay.tsx`). Close day can't be undone, so its yes names the day: "Say yes to close Tuesday, Dec 8. It can't be undone."

![Do, a mockup: "1 of 12 done", each planned bucket with its square and a Done button, then "‹ Back to Plan" and "Go to Close".](../gui-specs/v2/images/10-do.png)

*Figure 1: Do. This is a GUI v2.1 mockup, not a screenshot. It draws "‹ Back to Plan" outlined, but GUI page 08 and the code make it dark, because it moves the day. Close has no v2.1 mockup; its only mockup predates the three For today choices.*

## Do (`do`)

| What you can say | What it does | Moves the day | Undo |
| --- | --- | --- | --- |
| "Mind is done", "done with Health", "mark Mind done" | `do.done:{itemId}` works the row's "Done", which writes blue | no | The earlier color |
| "mark Health yellow", "Body is bad if missed" | `square:{itemId}`, as on [page 01](01-every-screen.md). Do shows no circles. | no | The earlier color |
| "open Mind's page" | `name:{itemId}` opens the bucket's page as a view | no | Do |
| "back to Plan", "I need to replan" | `do.back-to-plan` works the dark "‹ Back to Plan": `back`, landing at thinking's list end. Its own words work it ([page 56.1](../../07-planning/56.1-sprint-015-align-conditions-and-live-check.md), C6). It asks first and is disabled offline. | **yes**, asks first | The day back in Do (asks first) |
| "I'm finished", "let's review", "go to Close" | `do.go-to-close` works the dark "Go to Close": `next`. It asks first and is disabled offline. "Go to Close" may only open Close as a view instead, because "go to" means looking (R2); either way is safe ([page 07](07-differences-and-questions.md)). | **yes**, asks first | The day back in Do (asks first) |

## Close (`close`)

| What you can say | What it does | Moves the day | Undo |
| --- | --- | --- | --- |
| "Mind is done", "not today for Health", "Body is still to do" | `today:{itemId}` on a row to resolve, as on [page 05](05-thinking-workspace-and-tree.md) | no | The earlier choice and color |
| "sync now" | `frame.sync-now`: the first check's "Sync now", when sync is paused | no | none |
| "reload", "check again" | `close.reload` works the check's "Reload", reading the tracker again | no | none |
| "back to Do" | `close.back-to-do` works the dark "‹ Back to Do": `back`. Its own words work it (C6). It asks first and is disabled offline. | **yes**, asks first | The day back in Close (asks first) |
| "close the day", "close day", "I'm done for today" | `close.close-day` works the dark "Close day", only once every check passes: the waiting changes go first, then a fresh read, then `close`. It asks first. | **yes**, asks first | none: Close day is final |

## Closed (`closed`)

| What you can say | What it does | Moves the day | Undo |
| --- | --- | --- | --- |
| "plan tomorrow", "open Wednesday now" | `closed.plan-tomorrow` works the dark "Plan {date} now": `open` for tomorrow, landing on Awareness. It asks first and is disabled offline. | **yes**, asks first | Undo opening, while the day has no colored square and no reflection |
| "open the copy", "show it in Google Sheets" | **Tap only**, `closed.open-copy` ("Open in Google Sheets ↗"), because it opens a new tab | – | – |
