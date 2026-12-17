# New day and an older day still open

[Source: NewDay.tsx](NewDay.tsx) draws the two screens shown with no day open today (GUI pages 03 and 04). Open today is the only way a day opens; once the tracker answers, it lands on [Awareness](Awareness.md).

<img src="../../../docs/asfg/08-low-level-design/gui-specs/v2/images/01-before-opening.png" width="260" alt="MOCKUP. Before opening: the date, New day · not open yet, Open today and the round microphone.">

*Figure: MOCKUP from the GUI specs, not the live app; the code follows the spec page.*

| Export | Shows |
| --- | --- |
| `NewDay({day})` | The date, "New day · not open yet" and **Open today** (dark, "Open today, {date}"). Offline it is disabled with "Opening a day needs a connection."; while sending it reads "Opening…". |
| `OlderDayOpen({day, daysAgo, phase, onShown})` | "**{Day} is still open.** That was {n} days ago." with "‹ Dec 5", a step to that day's first step that writes nothing, and **Review and close Dec 5** (`review`, landing on Close). |
| `openWording(what)` | A failed `open`: "Today did not open. Try again.", "That day is already closed.", the History-tab message, or the server's own message. |

Neither screen shows a map or a steps bar. The menu leaves out the tree here.

**Voice (SPRINT-015, catalog page 03).** Open today is `new-day.open-today`. "‹ Dec 5" is `day-left-open.go-back`, and Review and close is `day-left-open.review`. Open today and Review and close move the day, so a voice command waits for a yes. Open today's Undo asks "Say yes to undo opening." The older day's "shown" state is part of Undo's place, so Undo after go back returns to this screen.
