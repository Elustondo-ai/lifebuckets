# Awareness: what to know today, and its drill-down

Awareness is the first step of the Opening group, right after Open today. It answers "what should I know about today?" in a calm summary that asks for no decision. It keeps three ideas apart: what is time-critical today, which areas are in poor condition now, and what has been a concern for a long time. One tap opens the drill-down, which lists every red area under its category, unranked.

**Status.** New on 10 December 2026 for v2.1, on Pablo's choice 4 of that day: summary A with drill-down B, the stored phase staying `feel` ([v2 page 06](v2/06-decisions.md)). Updated on 11 December 2026 for SPRINT-012 (R3), on Pablo's D1 to D8: element 5 drops the History tab. Sprint 010 built the earlier version, last at `7a338b8`. This is a GUI Specs proposal: not reviewed, and not built. PME is still to review it with realistic data.

<a href="v2/images/02a-awareness-summary.png"><img src="v2/images/02a-awareness-summary.png" width="280" alt="MOCKUP. Awareness: What should I know about today?; a card Time-critical today, Nothing time-critical in your tracker today; a card In poor condition now, 6 areas have a red status, with A-Life 2, B-Things 3, C-Work 1, and Show the 6 areas ›; the action bar with Undo opening, Continue: Feel and the round microphone."></a> <a href="v2/images/02b-awareness-grouped.png"><img src="v2/images/02b-awareness-grouped.png" width="280" alt="MOCKUP. The drill-down, titled ‹ The 6 areas: A-Life · 2 red open, with A1 Mind and A31 Lelia · in A3 We, each saying No reason recorded · Add a note; B-Things · 3 red and C-Work · 1 red closed; the action bar with ‹ Summary and Continue: Feel."></a>

*Figure: MOCKUP, not the live app. The summary, left, and its drill-down, right; rendered in Chrome on 9 December 2026 on v2.1's example data. Its round microphone is now the command bar ([page 01](01-navigation.md), row 5).*

## The summary

| # | Element | Exact text | Accessible name | Notes |
| --- | --- | --- | --- | --- |
| 1 | Heading, `<h2>` | What should I know about today? | The same | Under it, 14 px grey: "A short look before you check in. Nothing here asks for a decision." |
| 2 | Card "Time-critical today" | Nothing time-critical in your tracker today. | Section "Time-critical today" | It stays this sentence until commitments have a source ([GQ-10](11-open-questions.md)) |
| 3 | Card "In poor condition now" | {n} areas have a red status. | Section "In poor condition now" | Counts buckets and sub-buckets whose Status circle is red. One: "1 area has a red status." None: "No area has a red status." |
| 4 | Category counts, in the card | A-Life 2 · B-Things 3 · C-Work 1 | "A-Life, 2 red" and so on | Only categories with a red, in A to G order; each a red circle and a number. Plain text, not buttons |
| 5 | Note, in the card | Red is a poor condition, not a deadline. How long each has been red will need your saved days, later. | Plain text | The third idea, a lasting concern, shows nothing until saved days can tell. Updated 11 December for SPRINT-012: no History-tab wording (R3) |
| 6 | Drill-down link, 44 px | Show the {n} areas › | "Show the {n} red areas" | Opens the drill-down. Missing when nothing is red |
| 7 | Back slot, **dark** | Undo opening | "Undo opening; today will not be open" | `cancel`, only while no Day cell is colored and no reflection is kept ([page 05](05-feel.md)). Dark like every control that moves the day, so dark always means "moves the day and asks for a yes": decided by Pablo on 17 December ([voice page 07](../voice/07-differences-and-questions.md), D1). The code draws it outlined until 09 changes it |
| 8 | Forward, outlined | Continue: Feel | "Continue to Feel" | `step` to `check-in` |

## The drill-down

| # | Element | Exact text | Accessible name | Notes |
| --- | --- | --- | --- | --- |
| 9 | Header title | ‹ The {n} areas | "Back to the summary" | Works like ‹ Summary |
| 10 | Intro | Red areas by category. Open one to see or add why. Nothing here is ranked. | Plain text | – |
| 11 | Category group, a disclosure 48 px tall | A-Life · 2 red ▾ | "A-Life, 2 red", `aria-expanded` | The first group is open, the others closed. Never trimmed: every red is listed ([GQ-02](11-open-questions.md)) |
| 12 | Area row, at least 56 px | {code} {name}, a red circle; a sub-bucket adds "· in {parent}", such as "A31 Lelia · in A3 We" | "A31 Lelia, in A3 We, status red" | In tracker order. The circle is a mark, not a button: Opening is read-only |
| 13 | Reason line | No reason recorded · Add a note | "Add a note for A1 Mind" on the link | It always reads "No reason recorded" until reasons have a source. Add a note opens the [workspace](20-bucket-workspace.md) as a view, with its reflection field focused |
| 14 | Back slot | ‹ Summary | "Back to the summary" | Back to the summary, part of the same step, with no write |
| 15 | Forward, outlined | Continue: Feel | "Continue to Feel" | `step` to `check-in` |

The drill-down belongs to the `awareness` step, with its detail in the URL, so a reload keeps it; it writes nothing ([UI model page 01](../ui-model/01-phases-states-and-events.md)).

## States

| State | What changes |
| --- | --- |
| Loading | The cards show "Loading…" until the tracker answers |
| Nothing red | Card 3 reads "No area has a red status." with no counts and no link |
| Offline | The saved copy, with today's offline notice; Continue and the drill-down work; Undo opening is disabled |
| The day has marks or a kept reflection | The back slot is empty ([GQ-08](11-open-questions.md)) |
