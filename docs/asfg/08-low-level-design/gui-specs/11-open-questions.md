# Questions and Pablo's answers for the daily-cycle screens

These are the screen decisions the GUI specs couldn't make alone. Pablo answered GQ-01 to GQ-17 on 8 December, for the Sprint 009 screens. On 10 December he made v2.1's seven product choices, each the recommendation. Questions about data and rules stay in [page 29](../29-daily-cycle-phases-and-rules.md) and the [UI model](../ui-model/README.md), and are only referenced here.

**Status.** Updated on 10 December 2026 for v2.1, on Pablo's choices of that day ([v2 page 06](v2/06-decisions.md)). Sprint 009 built the earlier version; Git keeps it, last at `d237d84`. On 11 December 2026 it gained a pointer to SPRINT-012's [page 31](31-sprint-012-decisions-and-questions.md). Not reviewed.

```mermaid
flowchart LR
    v1["GQ-01 to GQ-17<br/>8 December, Sprint 009 screens"] --> s["These specs"]
    v21["Choices 1 to 7<br/>10 December, v2.1"] --> s
    s --> o["Still open:<br/>UI model, 05, later"]
```

*Figure: Where the screen decisions come from, and what is still open.*

## Pablo's choices of 10 December, for v2.1

| # | Choice | Pages |
| --- | --- | --- |
| 1 | A to G keeps the 8 December square, with its meaning in words; no Concern or Act buttons | [02](02-shared-layout-and-states.md), [19](19-planning-a-to-g.md) |
| 2 | Writing a reflection changes no color; only Done for today writes blue | [20](20-bucket-workspace.md), [21](21-detailed-thinking.md) |
| 3 | On trusted devices, color marks queue and save in batches, offline too; phase events stay online; the sync chip, a requirement, replaces the busy ring | [02](02-shared-layout-and-states.md), [09](09-close.md), [24](24-sync-chip.md) |
| 4 | Awareness is summary A with drill-down B, Opening's first step; the stored phase stays `feel` | [05](05-feel.md), [17](17-awareness.md) |
| 5 | Feel has four optional sliders, each "Not set"; words or voice alone are enough | [06](06-check-in.md) |
| 6 | A blue Status circle is the best condition, the end of its order; never done | [02](02-shared-layout-and-states.md) |
| 7 | The assistant sits in the bottom bar with the round microphone; read-only help now, actions later; it reads the whole screen and keeps nothing. Since SPRINT-014, the command bar ([page 01](01-navigation.md), row 5) | [12](12-assistant-bar.md) |

## Questions of 8 December

| ID | Screen | Question | Pablo's answer |
| --- | --- | --- | --- |
| GQ-01 | [Check-in](06-check-in.md) | Energy 1 to 5, six moods and an optional note? | **8 Dec:** yes, all skippable. **10 Dec:** replaced by four sliders (choice 5) |
| GQ-02 | [Opening](05-feel.md) | Is "urgent" a red Status circle, and how many rows show? | **8 Dec:** every red, never trimmed. **10 Dec:** the list moves to Awareness's drill-down (choice 4) |
| GQ-03 | [Map rows](13-map-row-layout.md) | 44 px tap areas only in Plan, or on the whole map? | **8 Dec:** the whole map |
| GQ-04 | [Plan](07-plan.md) | Count and colors only, with no "a good day is" text? | **8 Dec:** yes; advice only when the Assistant gives some |
| GQ-05 | [Do](08-do.md) | Keep a one-tap Done button that writes blue? | **8 Dec:** keep it; one tap writes blue from any color |
| GQ-06 | [Close](09-close.md) | What does "Not today" write? | **8 Dec:** green. It stays planned |
| GQ-07 | [Close](09-close.md) | May Close day drop the browser confirmation and leave the account panel? | **8 Dec:** yes, the review is the confirmation |
| GQ-08 | [Opening](05-feel.md) | Is a screen without Back acceptable once the day has marks? | **8 Dec:** yes, hidden; the slot stays empty. In v2.1 the button is "Undo opening" |
| GQ-09 | [Closed](10-closed.md) | Keep "Plan Wednesday now"? | **8 Dec:** keep it as an optional plan-ahead |
| GQ-10 | [New day](03-new-day.md) | Hide commitments until they have a source? | **8 Dec:** yes, hidden on every screen |
| GQ-11 | [Assistant](12-assistant-bar.md) | Keep the "Assistant ↗" link on New day? | **8 Dec:** keep it, and add a bar. **10 Dec:** the round microphone replaces the link; the full page moves to the menu (choice 7). Since SPRINT-014, the command bar ([page 01](01-navigation.md), row 5) |
| GQ-12 | [Shared](02-shared-layout-and-states.md) | How does the backup palette open? | **8 Dec:** long press, Shift+Enter, or a "More colors" button |
| GQ-13 | [Shared](02-shared-layout-and-states.md) | What does a tap do on white, and on blue? | **8 Dec:** white → yellow → green → blue; blue is final; red only from the palette |
| GQ-14 | [Shared](02-shared-layout-and-states.md) | Do Status circles also step on tap? | **8 Dec:** both, in the same order |
| GQ-15 | [Close](09-close.md) | May a day close with green luckets not done? | **8 Dec:** yes, only red and yellow need an outcome |
| GQ-16 | [Assistant](12-assistant-bar.md) | Where does the reply appear? | **8 Dec:** over the screen. **10 Dec:** a sheet over the screen |
| GQ-17 | [Assistant](12-assistant-bar.md) | May the Assistant act, or only answer? | **8 Dec:** only answer. **10 Dec:** confirmed: actions later (choice 7) |

## Still open

- **Settled on 10 December:** where Feel's values and reflections are stored (05's [page 22](../../05-high-level-design-and-architecture/22-v2.1-check-in-and-reflections.md)); step and view names, and Close day as one tap (the [UI model](../ui-model/README.md)).
- **Pablo, 10 December, through 08:** v2.1's "Current situation" means the row's Current Focus, shown read-only under that name ([page 20](20-bucket-workspace.md)); and the overview uses the larger marks ([page 18](18-overview.md)).
- **Pablo accepted 08's two proposals on 10 December:** the tree only while a day is open, editable only in Plan ([page 23](23-tree-view.md)); and the assistant's privacy line, always shown ([page 12](12-assistant-bar.md)).
- **SPRINT-012, 11 December:** Pablo's D1 to D8, what is still to confirm, and Pablo's later answers are on [page 31](31-sprint-012-decisions-and-questions.md).
- **Deferred:** commitments' source; how long an area has been red; a parent's color from its children; a lucket's time of day; the sensible range ([page 29](../29-daily-cycle-phases-and-rules.md)).
