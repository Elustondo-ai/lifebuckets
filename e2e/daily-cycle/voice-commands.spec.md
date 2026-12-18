# Voice commands (browser)

[Source: voice-commands.spec.ts](voice-commands.spec.ts) checks the command bar of SPRINT-014 ([page 55](../../docs/asfg/07-planning/55-sprint-014-voice-commands.md)) and SPRINT-015 ([page 56](../../docs/asfg/07-planning/56-sprint-015-voice-for-every-control.md)) in a 375 px browser, against the emulators. The simulated provider answers from the [phrase table](../../app/features/daily-cycle/voice-phrases.md), so no model is called.

| Test | Criterion | What it shows |
| --- | --- | --- |
| "mark Mind red" | S014-AC02, AC03 | The square turns red, the line says what was heard and what changed, and Undo puts white back; a named circle changes the circle. |
| "go to Do" | S014-AC02, AC03 | Do opens as a view with Return, as the menu opens it, and Undo returns to A to G; the day never moves. |
| "open the menu" | S014-AC02 | By voice: a stub recognizer hears the words, the bar sends them when it stops, and the menu opens. No Undo is offered, since the open menu covers the bar and its own ✕ closes it. |
| "let's continue" | Pablo's first dev test | On Awareness, the forward button "Continue: Feel" lights up and is pressed; Undo returns. |
| Colors where they are no buttons | S014-AC04 | On the tree during Opening, where marks are plain, they are not on the screen's list, so "mark Mind red" gets "You can't do that on this screen. Nothing changed." and the tracker is not written. |
| D4, a mark in a closed category | S015-AC02 | The tree opens with every category closed, so Mind's marks are hidden: "mark Mind red" changes nothing and says so (catalog page 07, D4). Written first, it failed on the SPRINT-014 code, which colored the hidden square. |
| D5, a missing menu entry | S015-AC02 | The menu's Do entry is removed as the menu opens: "go to do" says nothing changed and never "Do opened" (D5). Written first, it failed on the SPRINT-014 code, which claimed "Do opened". |
| Every screen | S014-AC01 | The bar shows on each step and view of an open day. |
| "my energy is low" | S015-AC03 | Typed on Feel, it sets Energy to 3 (hook and slider), the line says so, and Undo puts Not set back. Nothing is written until Start planning. |
| Five answers by voice | S015-AC03, E4 | A stub recognizer hears "energy 4, mood 6, stress 7, motivation 5, note: slept well". Each hook's value is checked before, after and after Undo. |
| A note's words | C7 | "note: slept badly" adds the words as heard, a second note adds on a new line, and "clear my note" empties it. |
| Start planning waits | C3, C5 | "energy 3 and start planning" sets Energy and asks "Say yes to start planning." with nothing written. A typed "yes" lands on the overview and saves the day's move. Undo asks "Say yes to move the day back to Feel.", and "Yes." moves it back with the check-in kept. |
| A spoken yes | C3 | By voice, "continue" on Feel asks first, a change from SPRINT-014, and a spoken "yes" presses Start planning. |
| Anything but yes | C3, C5 | A yes with nothing waiting does nothing. "no" cancels only Start planning, and the answers stay. Other words cancel it and run as their own command. A yes after a screen change does nothing. Nothing is written. |
| "back to Awareness" | C6 | The back button's own words press it, Undo returns, and the answers are kept. |
| "go back" | Page 01 | On detailed thinking's list, whose back button has no name of its own yet, `frame.back` opens A to G, and Undo returns. |
| "return" | Page 01 | From Do opened as a view, Return goes back to A to G, and Undo goes back into the view. |
| An earlier group | Page 01, C3 | "move the day back to Opening" asks first, with nothing written; the yes lands on Awareness. |
| "undo" | Page 01 | After "mark Mind red", "undo" works the line's Undo. |
| Sync | Page 01 | "show sync" opens the panel and Undo closes it; "sync now" has no Undo; "close the sync panel" closes it and Undo reopens it. |
| Account | Page 01, Q4 | "open my account" opens the panel and Undo closes it; "sign out" gets an answer and nobody is signed out. |
| An older day | Page 01, C3 | With yesterday still open, "review and close the old day" asks first, and the yes lands on Close. |
| "open today" | Page 03, C3 | On New day it asks first; the yes lands on Awareness; Undo asks "Say yes to undo opening." and the yes returns to New day. |
| An older day's screen | Page 03, C3 | "go back to the old day" shows it and Undo returns; "close the old day" asks first and the yes lands on Close. |
| Awareness | Page 03 | The red areas, a group closed and reopened by Undo, a note's page with Undo, the summary, and Continue, with nothing written. |
| "undo opening" | Page 03, C3 | "go back" gets an answer and never undoes the opening; "undo opening" asks first, and the yes lands on New day. |
| The overview | Page 04, C3 | "plan Life" and "continue" open A to G with Undo; "back to Feel" asks first and the yes lands on Feel; its Undo asks to move the day forward again, and the yes returns to the overview. |
| A to G | Page 04 | A tab with Undo, "Mind is under control" as green, a row's page and a parent's sub-buckets with Undo, and next and previous category. |
| Detailed thinking | Page 05 | A group closed and reopened by Undo, Start, "Mind is done for today" with Undo, a reflection's words added, next, previous and skip. |
| "start Do" | Page 05, C3 | At the list's end it asks first; the yes lands on Do; Undo asks again and the yes returns to thinking. |
| A bucket's page | Page 05 | Its own square, a child's page with Undo, its reflection's words and Done for today. |
| The tree | Page 05 | A category opened and closed by Undo, "open Life" on an open category changing nothing, a bucket's sub-buckets, a row's page with Undo, and back to Plan. |
| Do | Page 06, C3 | "Mind is done" turns the square blue and Undo puts yellow back; a page with Undo; "go to Close" asks first and the yes lands on Close. |
| "back to Plan" from Do | Page 06, C3 | It asks first, the yes lands on thinking, and Undo asks to move the day forward to Do, which the yes does. |
| Close | Page 06, C3 | "not today for Mind" on a row to resolve, with Undo; "back to Do" asks first and the yes lands on Do. |
| Close day | Page 06, C3 | Its yes names the day; "no" leaves the day open and writes nothing. |
| Closed | Page 06, C3 | "plan tomorrow" asks first and the yes lands on Awareness; its Undo asks "Say yes to undo opening." and the yes returns to Closed. |
| Codex B | Review, 17 Dec | Written to fail first: a reply that arrives after the user tapped to another screen is refused, and the screen stays. |
| Codex C, a tap during the highlight | Review | Written to fail first: the tap's yellow wins, and the command leaves the square, saying so. |
| Codex C, another day | Review | Written to fail first: once another device closes the day and opens today, the old Undo is gone. |
| Codex D | Review | Written to fail first: typing during the highlight never takes the note past 280; the command leaves it. |
| Codex C, a tap before Undo | Review | Undo leaves the tap's color and says "Couldn't undo Mind: it changed." |
| Codex C, a slider set by hand | Review | During the highlight, the hand-set Energy 5 stays, and the command says so. |

Questions (S014-AC05) are in [help.spec.ts](../chatkit/help.spec.md) (GS-26), and the bar's visibility rules for other users and offline in [tracker.spec.ts](../tracker/tracker.spec.md).
