# The bucket workspace

[Source: Workspace.tsx](Workspace.tsx) is every bucket's and sub-bucket's page, opened as a view with Return (GUI page 20, S010-AC25), at `?view=workspace&item=A2`.

<img src="../../../docs/asfg/08-low-level-design/gui-specs/v2/images/07-bucket-page.png" width="260" alt="MOCKUP. A2 Body: the crumb, the condition card with circle and square, Current Focus, Reflection and intentions, For today, and Within Body with its children.">

*Figure: MOCKUP from the GUI specs, not the live app; the code follows the spec page.*

| Part | Behaviour |
| --- | --- |
| Header and crumb | "‹ A2 Body"; "A-Life › A2 Body · opened from Do · day: Do". |
| Condition | Its own circle and square, edited apart from its children; "Done today. {name}'s condition is still {color}…" when the square is blue and the circle red or yellow. |
| Current Focus | The row's column I, or "Nothing recorded.", read-only. |
| `ReflectionField` | "Reflection and intentions for {name}", a [dictation field](DictationField.md) up to 1,000 characters; each change queues and writes no color. Under it: "Saved in your tracker", "Waiting to save · kept on this device" or the offline line. A refused text shows "Keep mine" and "Discard". |
| `TodayChoices` | Done for today (blue) and Still to do today (nothing); in detailed thinking also Not today (green). During Opening: "You can change today's plan once planning starts." |
| Children | "Within {name}", one [PlanRow](Plan.md) each; a name opens the child's page as a further view. |

No color rolls up from children. A missing Item ID says "{code} isn't in your tracker any more."

**Sprint 012.** `TodayChoices` is a radio group, "For today, {name}", with exactly one choice selected, read from the square and its outcome (`choiceOf`). Done for today writes blue. Not today (`actions.notToday`) is offered in detailed thinking and on Close, and shown here only when stored. Still to do today (`actions.stillToDo`) reopens either, and is hidden on an unplanned white square. The children use [PlanAtoG](PlanAtoG.md)'s `GuidedRow`.

**Voice (SPRINT-015, catalog page 05).** `ReflectionField` is `reflection:{itemId}`, a text like Feel's note: its words are added on a new line, replaced or cleared through its own setter and the same queue, up to 1,000 characters. On a bucket's page, Keep mine and Discard are `workspace.keep-mine` and `workspace.discard`; Discard waits for a yes, as its catalog row says. `TodayChoices` is `today:{itemId}`, with each option's `data-option` (done, still, not-today), and Undo presses the option chosen before. The page's own marks sit in a `data-code` section, so voice finds them like a row's.
