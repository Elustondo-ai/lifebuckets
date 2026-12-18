# Plan by voice: the overview, and A to G

Plan starts on the whole-life overview, then walks the seven categories, A to G, where each bucket's marks are buttons ([GUI pages 18 and 19](../gui-specs/README.md); `Overview.tsx`, `PlanAtoG.tsx`). On the overview the pairs of marks are pictures, not buttons. So "mark Health red" there answers "You can't change that color on this screen", and the AI suggests "plan A-Life" instead.

![Daily planning A to G, a mockup: category A's buckets, each with its circle and square, and the tabs A to G above.](../gui-specs/v2/images/05-guided-planning.png)

*Figure 1: one category in A to G. This is a GUI v2.1 mockup, not a screenshot; the bar is drawn as it was before SPRINT-014. It draws "Next: B · Things" dark, but that button is an outlined step that doesn't move the day (GUI page 01).*

## The overview (`overview`)

| What you can say | What it does | Moves the day | Undo |
| --- | --- | --- | --- |
| "plan Life", "open category B", "let's do Things" | `overview.category:{categoryId}` works a category row, opening A to G at that category | no | The overview |
| "continue", "go to A to G" | `overview.continue` works "Continue: A–G" | no | The overview |
| "back to Feel", "I want to redo my check-in" | `overview.back-to-feel` works the dark "‹ Back to Feel": `back` to Feel. It asks first and is disabled offline. Its own words work it, while "go to Feel" only looks ([page 56.1](../../07-planning/56.1-sprint-015-align-conditions-and-live-check.md), C6). | **yes**, asks first | The day back in Plan (asks first) |

## A to G (`planning`)

| What you can say | What it does | Moves the day | Undo |
| --- | --- | --- | --- |
| "go to category C", "show D" | `planning.category:{categoryId}` works a tab A to G | no | The earlier category |
| "mark Health yellow", "Mind is under control", "Body's condition is red" | `square:{itemId}` or `circle:{itemId}`, as on [page 01](01-every-screen.md). The meanings work as words: "warning" is yellow, "under control" is green, "done" is blue, "bad if missed" is red, and "not planned" is white. | no | The earlier color |
| "open Mind's page", "show me Health" | `name:{itemId}` works the bucket's name, opening its page as a view | no | A to G |
| "show Body's sub-buckets", "plan inside Body" | `children:{itemId}` works "{d} of {n} planned ›", opening the parent's page. Parents only. | no | A to G |
| "next category", "next" | `planning.next` works "Next: {category}", or at G "Continue: Detailed thinking" | no | The category you were on |
| "previous category", "go back" | `planning.back` works "‹ {category}", or at A "‹ Overview" | no | The category you were on |

On A to G a square can't become Not today, because Not today needs its outcome. It is set on detailed thinking, a bucket's page or Close ([page 05](05-thinking-workspace-and-tree.md)).
