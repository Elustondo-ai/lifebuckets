# Detailed thinking: each selected bucket, one at a time

After coloring A to G, the LifeBuckets user can think through each selected bucket before doing anything. First comes the ordered list, then one step per bucket. Each step has the bucket's marks, a field for today's engagement, and three optional choices. A reflection can be the day's work: Done for today says so. Writing alone changes no color.

**Status.** Updated on 11 December 2026 for SPRINT-012 (R6), on Pablo's D1 to D8 ([07 page 40](../../07-planning/40-sprint-012-decisions-and-scope.md)): one choice selected, and Not today as a white square with a stored outcome (D5). Sprint 010 built the earlier version; Git keeps it, last at `7a338b8`. This is a GUI Specs proposal: not reviewed, and not built. Skip to Do waits for the sprint after. The text is saved through the queue, as on [page 20](20-bucket-workspace.md).

<a href="v2/images/09a-thinking-order.png"><img src="v2/images/09a-thinking-order.png" width="280" alt="MOCKUP. Your 12 selected buckets, in A to G order: 1 A0 Awareness, 2 A1 Mind, A2 Body not selected so not visited, 3 A21 Fasting, 4 A22 Walk, 5 A3 We, 6 A34 Family, 7 A4 Plan, then B, C and G collapsed; the action bar with ‹ A–G planning and Start: A0 Awareness."></a> <a href="v2/images/09-detailed-thinking.png"><img src="v2/images/09-detailed-thinking.png" width="280" alt="MOCKUP. Selected bucket 2 of 12 with Skip; A1 Mind done; What is today's engagement? with a reflection; For today: Done for today selected, Still to do today, Not today; the line Done for today made the square blue. Status stays red; the action bar with ‹ Previous and Next: A21 Fasting."></a>

*Figure: MOCKUP, not the live app. The list and step 2, rendered in Chrome on 9 December 2026 on v2.1's example data.*

## The list

| # | Element | Exact text | Accessible name | Notes |
| --- | --- | --- | --- | --- |
| 1 | Heading, `<h2>` | Your {n} selected buckets | The same | Under it: "In A to G order. A parent comes before its selected children; a child whose parent isn't selected takes the parent's place." |
| 2 | Bucket row, a button 48 px tall | {i} {code} {name}; a child is indented 20 px | "Go to A21 Fasting, 3 of 12" | Jumps to that step |
| 3 | Unselected parent, grey, not a button | A2 Body · not selected, so not visited | Plain text | Shown above its selected children |
| 4 | Other categories, disclosures | 8–9 B · Things · 2 | "B · Things, 2 selected", `aria-expanded` | The first category with a selected bucket starts open; the others start closed |
| 5 | Back slot | ‹ A–G planning | "Back to A–G planning" | `step` to `planning` at G |
| 6 | Forward | Start: {first}, such as "Start: A0 Awareness", outlined; at the end, **Start Do** | The label | `step` to the first bucket; at the end, `next` |

**Selected** means a Day cell that is red, yellow or green: planned and still open. In the example that makes 12, nine buckets and three sub-buckets. The list is built when thinking is entered, and a bucket colored on the way keeps its place. **The list's end** is the same list, reached by Skip or by ‹ Back to Plan from Do; its forward button is Start Do.

## A bucket's step

| # | Element | Exact text | Accessible name | Notes |
| --- | --- | --- | --- | --- |
| 7 | Position and Skip | Selected bucket {i} of {n}; Skip, a 44 px text button | "Skip the rest and see the list" | Skip is a `step` to the list's end, where Start Do is |
| 8 | Crumb | A-Life › A2 Body › A21 Fasting · Body isn't selected, so Fasting comes in its place | Plain text | The reason appears only when the parent isn't selected |
| 9 | Bucket row, as on A to G | Circle · {code} {name} · meaning · square | As on [page 19](19-planning-a-to-g.md) | The name opens the workspace as a view, with "‹ Return to Detailed thinking" |
| 10 | Question and field | What is today's engagement? / Write or dictate… | Label "Today's engagement with {name}" | The workspace's reflection field, same text, with its microphone ([page 25](25-dictation.md)) |
| 11 | For today, a radio group of three buttons 44 px tall | Done for today · Still to do today · Not today | Group "For today, {name}"; each `aria-checked` | Exactly one is selected, read from the square ([page 02](02-shared-layout-and-states.md)). Done for today writes blue; Not today writes white with its outcome and the earlier color (D5); Still to do today reopens either. Each queues |
| 12 | Help line, 13 px grey | Writing here saves the text and changes no color. Done for today writes blue. | Plain text | After Done for today: "Done for today made the square blue. Status stays {color}: today's work never changes how {name} is." |
| 13 | Back slot | ‹ Previous; on the first step, ‹ The list | The label | `step` |
| 14 | Forward | Next: {next bucket}, outlined; on the last, **Start Do** | The label | `step`; on the last, `next` |

The step carries the bucket's Item ID, not its position, so a reload comes back to the same bucket, as the UI model confirmed. 
## States

| State | What changes |
| --- | --- |
| Nothing selected | "Nothing is selected for today." and "Go back to A–G to choose." Forward is **Start Do** |
| Back from a detour | Return lands on the same step, such as step 3 of 12, at the same scroll |
| Changes waiting, refused, or offline | As on [page 02](02-shared-layout-and-states.md); offline, only Start Do is disabled |
