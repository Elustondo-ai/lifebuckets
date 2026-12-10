# Planning: the overview, A to G, and the tree

Planning has three steps. The user first sees the whole life at a glance, then goes through the categories from A to G deciding where to put attention, and then thinks through the selected buckets ([page 04](04-workspaces.md)). The full tree stays as a view the menu opens. All three show the same values from the same data, so a square never looks different on two screens.

**Status.** v2.1 proposal for Pablo's review, 9 December 2026. Not built.

<a href="images/04-overview-before-after.png"><img src="images/04-overview-before-after.png" width="640" alt="MOCKUP. Three phones. Before planning: seven category rows, circles colored, all squares white. After A to G: the same rows with today's squares, A showing four planned. Alternative: the same seven categories with marks twice as large and a planned count per row."></a>

*Figure: MOCKUP. The overview before planning, after A to G, and an alternative with larger marks.*

| Mockup | Screen | Confirmed by Pablo (PME) | Proposed | Open · Deferred |
| --- | --- | --- | --- | --- |
| <img src="images/04a-overview-before.png" width="110" alt="MOCKUP. The overview before planning."> | **04 Whole-life overview** | A panorama, not a form; squares start white; circles keep their colors (slide 7) | The color key at the top; the same screen after A to G shows today's plan; an alternative with larger marks | **Open:** which panorama Pablo prefers; blue status (item 6) |
| <img src="images/05-guided-planning.png" width="110" alt="MOCKUP. Daily planning at A-Life: each row has a status circle, the bucket's name, the meaning of today's color in words, and the square. Body shows 2 of 3 planned and We 1 of 4 planned."> | **05 Daily planning A to G** | Guided A to G after the overview, one shared state (slide 8); the 8 December color rule | The same square and tap as everywhere, with its meaning in words; "2 of 3 planned ›" opens the bucket's children | **Open:** Concern and Act ([page 07](07-definitions.md)). **Deferred:** agents pre-filling |
| <img src="images/06-tree.png" width="110" alt="MOCKUP. The tree as a view: A-Life's header pairs match its rows, A0 to A8 with Body's three children, and Return to A–G planning."> | **06 Tree** | Keep the full tree and its coloring, from the menu (slides 9, 10) | A view of the same plan; header pairs from the same values as the rows; all of A0 to A8, then B to G below | Its slowness was the rate limit ([page 05](05-do-close-shared.md)) |

## What v2.1 fixes

- **The tree's header.** In v2, A's header squares were white while its rows showed green and yellow. Headers and rows now come from the same values. All-white squares appear only before planning.
- **The tree is no longer cut short.** It shows A0 to A8, with Body's three children, and says that B to G follow below.
- **A to G keeps the rule.** v2 drew PME's Concern and Act buttons. v2.1 draws the square that every other screen uses, with its meaning written beside it: Not planned, Warning, Under control, Done or Bad if missed. Concern and Act stay as a comparison on [page 07](07-definitions.md), because adopting them would change what yellow and green mean in Do and Close.
- **Children are visible from A to G.** A parent's row says how many of its children are planned. Tapping that count opens the parent's workspace. A parent's square is never filled in from its children.

## The panorama alternative

Codex asked for one alternative with larger marks. Mockup 04C keeps all seven categories on one screen, makes each mark twice as large, and adds a planned count per row. **Recommended:** 04C, because the marks are easier to read at arm's length and nothing else changes. The compact 04 stays if Pablo prefers to see more white space.
