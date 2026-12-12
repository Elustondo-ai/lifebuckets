# Life map: the tree view

[Source: LifeMap.tsx](LifeMap.tsx) draws the whole map as the tree (GUI pages 13 and 23), shown by the daily cycle as a view with Return. It also exports the link form, the avatar and the non-button mark.

<img src="../../../docs/asfg/08-low-level-design/gui-specs/v2/images/06-tree.png" width="260" alt="MOCKUP. The tree: A-Life open with rows of circle, square, code, name and a children toggle, the other categories collapsed with their strips.">

*Figure: MOCKUP from the GUI specs, not the live app; the code follows the spec page.*

| Export | Contract |
| --- | --- |
| `LifeMap` | Shown under the color key by the tree view. `view`, `readOnly` (true outside Plan), `onStep`, `onEdit`, `queued`, `unsaved`, `openCategory` (starts open), `onOpenRow`. Categories are `.category-row` toggles with a strip of pairs; rows are `.lucket-row[data-code]`. |
| Row | Grid `44px 44px 36px minmax(0,1fr) 44px` below 400 px: circle, square, code, the name without its code (a button, "Open A1 Mind's page"), and on a parent "▸ {count}" or "▾" ("Show A3 We's 4 sub-buckets"). Current Focus wraps under the name. A refused change: "Not saved. Your tracker shows {color}." |
| `StatusIndicator` | A mark that is not a button, with `data-waiting` for the dot. |
| `PlainMark`, `plain` | Where the phase makes rows read-only (the tree in Feel, Do and Close; Opening's views), the marks are `PlainMark`s in the 44 px slot, `role="img"`, named "Action for Mind: red, bad if missed.", not disabled buttons (GUI page 23). |
| `shownName`, `loadedAt`, `LinkTracker`, `CopyAddress`, `Avatar` | The name rule; the load time; the link form; the copy button; "Account". |

Sub-buckets start hidden behind their parent's toggle and stay in the page. An unknown value is striped and sends nothing.

**Sprint 012.** A white Not today square shows a grey dash (`StatusIndicator`'s `notToday`) and its row a small grey "Not today" label (D5).
