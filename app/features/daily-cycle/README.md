# Daily cycle

This folder draws the LifeBuckets day in GUI v2.1: New day, Opening (Awareness and Feel), Plan's three steps, Do, Close and Closed, the views (the bucket workspace and the tree), the menu, the sync chip and the assistant. The stored day and phase in the tracker choose the group; the step and any view live in the address. Screens only send phase events, queue marks and reflections, and show what the store holds. Specifications: GUI pages 01 to 25 in `docs/asfg/08-low-level-design/gui-specs/`.

Start with the [cycle companion](DailyCycle.md): how a screen is chosen, steps and views in the address, Return, and phase events. Then the screen you need:

- [New day](NewDay.md) and the older day still open, where a day opens.
- [Awareness](Awareness.md) and [Feel](Feel.md), the Opening group.
- [Overview](Overview.md), [A to G](PlanAtoG.md) and [detailed thinking](Thinking.md), Plan's steps, with the pieces they share in [Plan](Plan.md).
- [The workspace](Workspace.md), every bucket's page, and the tree, which is [the life map](../life-map/README.md) shown as a view.
- [Do](DoList.md), and [Close and Closed](CloseDay.md).
- [The menu](Menu.md), [the sync chip](SyncChip.md), [the command bar](CommandBar.md), [the assistant's sheet](AssistantBar.md) and [field dictation](DictationField.md).
- Voice for every control (SPRINT-015): [the controls a screen shows](controls.md), and [the phrase table](voice-phrases.md) every test uses, with its tests in [voice.test.md](voice.test.md).

SPRINT-012 adds the [account screens](../account/README.md) to the frame, Not today as a recorded outcome (D5), and Close into a copy or a browser snapshot. The unit tests are in [cycle.test.md](cycle.test.md); the browser journeys are in `e2e/daily-cycle/`. Styles are in `cycle.css`.
