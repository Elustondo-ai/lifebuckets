# Daily planning, A to G

[Source: PlanAtoG.tsx](PlanAtoG.tsx) goes through the categories one at a time (GUI page 19, S010-AC23). The screen carries `data-category`, such as `a`, and the address `?step=planning&category=a`.

<img src="../../../docs/asfg/08-low-level-design/gui-specs/v2/images/05-guided-planning.png" width="260" alt="MOCKUP. A to G at A · Life: category tabs, the heading with 7 planned, the color key and hint, and one row per bucket with circle, name, meaning and square.">

*Figure: MOCKUP from the GUI specs, not the live app; the code follows the spec page.*

| Part | Behaviour |
| --- | --- |
| Tabs | One 44 px button per category, the current one filled; a tap is a step. |
| Heading | "A · Life · 1 of 7", read as "A · Life, 1 of 7, 7 planned", with "{k} planned" on the right, children included. |
| Rows | One [`PlanRow`](Plan.md) per bucket: circle, code and name (opens the workspace as a view), "{p} of {c} planned ›" on a parent, the meaning in words, and the square. Marks change at once and queue. |
| Back slot | "‹ Overview" at the first category, then "‹ A · Life" and so on. |
| Forward | "Next: B · Things" …, then "Continue: Detailed thinking". |

This step has no dark button, so on a trusted device it works fully offline.

**Sprint 012.** `GuidedRow`, exported for the workspace and detailed thinking, reads a white Not today square as "Not today" in grey; `Plan.tsx`'s `PlanRow` is outside SPRINT-012's scope and stays as it was.

**Voice (SPRINT-015, catalog page 04).** Each tab is `planning.category:{itemId}`; the bar's buttons are `planning.back` and `planning.next`. In `GuidedRow`, the name is `name:{itemId}` and "{d} of {n} planned ›" is `children:{itemId}`, so the workspace's children and detailed thinking have them too. Marks work as on every screen, and the meanings work as colors ("Mind is under control" is green).
