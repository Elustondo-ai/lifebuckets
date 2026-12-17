# Awareness

[Source: Awareness.tsx](Awareness.tsx) is the first step after Open today (GUI page 17, S010-AC21). It is a calm summary that asks for no decision, and one tap below it is every red area under its category, never trimmed or ranked. Opening is read-only: circles are marks, not buttons.

<img src="../../../docs/asfg/08-low-level-design/gui-specs/v2/images/02a-awareness-summary.png" width="260" alt="MOCKUP. Awareness: What should I know about today?, Time-critical today, In poor condition now with counts per category, and Show the areas.">

*Figure: MOCKUP from the GUI specs, not the live app; the code follows the spec page.*

| Part | What it says |
| --- | --- |
| Summary | "What should I know about today?"; "Nothing time-critical in your tracker today."; "{n} areas have a red status." with "A-Life 2" per category, and the note that red is a condition, not a deadline. |
| Drill-down link | "Show the {n} areas ›" (name "Show the {n} red areas"), the step's `detail=reds`. The header then reads "‹ The {n} areas". |
| Drill-down | Disclosure groups "A-Life · 2 red", the first open. Each red area is a `.lucket-row[data-code]` with a red circle, "· in {parent}" for a sub-bucket, and "No reason recorded · Add a note"; Add a note opens the workspace with its reflection focused. |
| Back slot | "Undo opening" (`cancel`, landing on New day) only while no Day cell is colored and no reflection is kept; otherwise empty. It is dark, as every phase event is (catalog page 07, D1, decided by Pablo on 17 December), so voice gives it no generic `frame.back`. |
| Forward | "Continue: Feel", a step. |

A closed group's rows stay in the page, hidden, so every red is counted.

**Sprint 012.** The note reads "…will need your saved days, later.": no History-tab wording.
