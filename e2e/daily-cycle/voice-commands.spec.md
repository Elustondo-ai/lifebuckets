# Voice commands (browser)

[Source: voice-commands.spec.ts](voice-commands.spec.ts) checks SPRINT-014's command bar ([page 55](../../docs/asfg/07-planning/55-sprint-014-voice-commands.md)) in a 375 px browser, against the emulators and the simulated provider, which understands a few fixed sentences, so no model is called.

| Test | Criterion | What it shows |
| --- | --- | --- |
| "mark Mind red" | S014-AC02, AC03 | The square turns red, the line says what was heard and what changed, and Undo puts white back; a named circle changes the circle. |
| "go to Do" | S014-AC02, AC03 | Do opens as a view with Return, as the menu opens it, and Undo returns to A to G; the day never moves. |
| "open the menu" | S014-AC02 | By voice: a stub recognizer hears the words, the bar sends them when it stops, and the menu opens. No Undo is offered, since the open menu covers the bar and its own ✕ closes it. |
| "let's continue" | Pablo's first dev test | On Awareness, the forward button "Continue: Feel" lights up and is pressed; Undo returns. |
| Colors where they are no buttons | S014-AC04 | On the tree during Opening, where marks are plain, "mark Mind red" is refused with the reason, and the tracker is not written. |
| D4, a mark in a closed category | S015-AC02 | The tree opens with every category closed, so Mind's marks are hidden: "mark Mind red" changes nothing and says so (catalog page 07, D4). Written first, it failed on the SPRINT-014 code, which colored the hidden square. |
| D5, a missing menu entry | S015-AC02 | The menu's Do entry is removed as the menu opens: "go to do" says nothing changed and never "Do opened" (D5). Written first, it failed on the SPRINT-014 code, which claimed "Do opened". |
| Every screen | S014-AC01 | The bar shows on each step and view of an open day. |

Questions (S014-AC05) are in [help.spec.ts](../chatkit/help.spec.md) (GS-26), and the bar's visibility rules for other users and offline in [tracker.spec.ts](../tracker/tracker.spec.md).
