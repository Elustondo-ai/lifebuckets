# Detailed thinking

[Source: Thinking.tsx](Thinking.tsx) visits each selected bucket after A to G (GUI page 21, S010-AC24). Selected means a red, yellow or green square, in map order. The list is built when thinking is entered, from a step, a landing, a link or a reload, and always includes the bucket the address names. So a bucket colored on the way, such as by Done for today, keeps its place and its step.

<img src="../../../docs/asfg/08-low-level-design/gui-specs/v2/images/09a-thinking-order.png" width="260" alt="MOCKUP. The list of 12 selected buckets in A to G order, A2 Body shown grey as not selected, its children in its place.">

*Figure: MOCKUP from the GUI specs, not the live app; the code follows the spec page.*

| Part | Behaviour |
| --- | --- |
| List | "Your {n} selected buckets", grouped by category, the first group open. Each row jumps to its step; an unselected parent shows grey: "A2 Body · not selected, so not visited". Forward: "Start: A0 Awareness", or **Start Do** at the list's end (`list=end`) or with nothing selected. |
| A step | `?step=thinking&item=A21`: "Selected bucket {i} of {n}" with Skip; the crumb, with "Body isn't selected, so Fasting comes in its place"; the [PlanRow](Plan.md); "What is today's engagement?" with the reflection field; and Done for today, Still to do today, Not today. |
| Buttons | "‹ Previous" or "‹ The list"; "Next: {bucket}"; on the last, **Start Do** (`next`, landing on Do). |

Exports `selectedRows(view)` and `crumbOf(view, row, ids)`.

**Sprint 012.** A step's row is `GuidedRow`, and its For today group offers Not today (D5).

**Voice (SPRINT-015, catalog page 05).** In the list, each category's disclosure is `thinking.group:{itemId}` (Undo presses it again), each row is `thinking.item:{itemId}`, the forward button is `thinking.start`, and the back button is `thinking.back`. The list names its categories among the Item IDs it shows, so "collapse Life" finds the group. At a step, Skip is `thinking.skip`, and the bar's buttons are `thinking.back` and `thinking.next`. Start Do is `thinking.start-do`, which moves the day and so waits for a yes. The step's row, reflection and For today come from `GuidedRow`, `ReflectionField` and `TodayChoices`.
