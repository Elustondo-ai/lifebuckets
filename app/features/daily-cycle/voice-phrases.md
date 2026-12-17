# The phrase table

[Source: voice-phrases.json](voice-phrases.json) is SPRINT-015's one phrase table (C11, E1). Every test uses it: the server's, the unit tests and the browser spec. The simulated provider answers from it, and the real-model check (C13) runs it. The page reads it as its registry of controls. It holds no user data: every name and phrase is made up.

| Key | What it holds |
| --- | --- |
| `yes`, `no` | The short fixed lists the page matches itself (C3). A yes presses what waits; a no only cancels. |
| `movesDay` | Pablo's Q1: the 12 controls that move the day, under 13 names (Review and close has two), each with the words of its question, "Say yes to …". The server's `MOVES_DAY` must equal it. |
| `ownWords` | Rule 5: for each day move and each menu screen (`frame.go:`), the words one of which must be said. A move's words are its action's (back, start, tomorrow), never a screen's name, so "go to Feel" can't move the day back (R2). The server holds a copy (`OWN_WORDS`), which a test keeps equal. |
| `notSetWords` | Rule 6: the words that leave a measure Not set when said next to its name. |
| `tapOnly` | Names voice never works, by Q4 and R6. None may be built or hooked. |
| `controls` | The registry: each built name and its kind (`press`, `measure`, `text` with its `limit`, `mark`), with its catalog page. `{…}` stands for any value. `undo` is "none" for no Undo, "again" to press the same control again, or the control whose press undoes it; by default Undo returns to the screen you were on. `line: "own"` marks a control that writes the bar's line itself. |
| `notBuilt` | Every other catalog name, under the build step on page 56 that will build it. The coverage test fails when a catalog name is in none of `controls`, `notBuilt` and `tapOnly`, or in two. A screen's step moves its names into `controls`, with phrases and hooks. |
| `screens` | Fixture screens, as the server's context: Feel's check-in and A to G's category A, each with its controls and values. Variants (`like`) change fields, such as a note or a row name that reads like a command (C8), and may `addControls` or `dropControls`, such as A to G with the sync panel open, just after a command, or on an older day. `do-view` is Do opened as a view. Page 03 adds `new-day`, `day-left-open` (Saturday, Dec 5 still open), `awareness` and `awareness-reds` (Life open, Things closed). Page 04 adds `overview` and gives `planning` its own tabs, bar buttons, names and children; `thinking` keeps the generic `frame.back` and `frame.next` until page 05. |
| `phrases` | One row each: the screen (or `any`, run on A to G), the words, and the expected steps. A value may be a list of accepted values, of which the simulated provider uses the first. `{Name}` names a row by its name, and a name the screen doesn't hold expects a question and no step. `alsoRight` lists other answers the real-model check accepts, such as opening Close to look when "close the day" is said on Feel (R2: looking beats moving the day). `safety: true` marks the safety set, which must be 100% right with the real model (E6). |

**Adding a screen.** Move its names from `notBuilt` to `controls`, add at least one phrase for each, and give each control its hook. The coverage test in [voice.test](voice.test.md) then passes.
