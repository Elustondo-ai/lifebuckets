# The menu

[Source: Menu.tsx](Menu.tsx) is the panel ☰ opens (GUI page 22). An item of the stored phase is a step, which leaves any view; any other opens as a view with Return. It never moves the day.

<img src="../../../docs/asfg/08-low-level-design/gui-specs/v2/images/11-menu.png" width="260" alt="MOCKUP. The menu: LifeBuckets, the day and phase, groups Opening, Plan, Do, Close and Exploration, the full assistant page, Later items and the note.">

*Figure: MOCKUP from the GUI specs, not the live app; the code follows the spec page.*

| Part | Behaviour |
| --- | --- |
| Panel | A dialog "Menu" with `data-screen="menu"`; ✕, Esc or a tap outside closes it and focuses ☰. Head: "LifeBuckets · {day} · day open · {phase}", or "No day open". |
| Items | Awareness, Feel; Whole-life overview, Daily planning A–G, Detailed thinking; Do; Close; LifeBuckets tree. The current one is bold with `aria-current="page"`. The tree opened from A to G opens that category. |
| No day open | The day's items are grey with "No day is open", and the tree is left out. |
| Voice | Each item carries `data-control="frame.go:{screen}"`. `menuScreens(phase)` lists them while a day is open (none without one), so the command bar can offer them before the menu opens. `menuLabel(screen)` is the item's label for the bar's line (SPRINT-015). |
| Extras | "Assistant, full page ↗" for users who have the assistant; "Tasks · Calendar · History · LATER"; "Opening a screen here never moves your day…". |
