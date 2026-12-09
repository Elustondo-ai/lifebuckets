# Feel: what is urgent, before any planning

Feel is the first screen of an open day. Before any planning, the LifeBuckets user sees every lucket whose Status circle is red, so the day doesn't derail. Nothing here can be edited; it is for reading. Next leads to the [check-in](06-check-in.md), which Feel asks by default after Open today.

**Status.** GUI Specs proposal, ASFG-08, 8 December 2026, from Pablo's description that day and [storyboard screen 3](../28-daily-cycle-storyboard.md); updated on 9 December for his decisions as 07 records them ([page 24](../../07-planning/24-daily-cycle-sprint-proposal.md)). Not reviewed; nothing is built.

<a href="images/05-feel.png"><img src="images/05-feel.png" width="320" alt="MOCKUP. Header, a steps bar with Feel current and Plan, Do, Close grey, the date Tuesday, Dec 8, an Urgent in your tracker card with red circles for B26 EmployInsurance, B23 Mastercard and C73 VISTA, and an action bar with ← Back and Next: Check in."></a>

*Figure: MOCKUP, not the live app. Static HTML at 390 px, rendered in Chrome on 9 December 2026. The three urgent luckets are red in the DEV tracker.*

## Elements

| # | Element | Exact text | Accessible name | Notes |
| --- | --- | --- | --- | --- |
| 1 | Steps bar | Feel · Plan · Do · Close | See [navigation](01-navigation.md) | Feel current; the others grey |
| 2 | Date, `<h2>` | Tuesday, Dec 8 | The same | The open day, 30 px |
| 3 | Urgent card | Urgent in your tracker, then one row per lucket: red circle, code, name | Each row: "B26 EmployInsurance, Status red" | Every lucket with a red Status, in map order, never trimmed (S009-AC07). Pablo confirmed on 9 December that it stays: "the reds are reality, and we need to test feeling based on reality". Read-only: the circle is a mark, not a button. In Plan the user judges each red: attend it, postpone it, or lower an exaggerated Status |
| 4 | Back | ← Back | "Back to New day; today will not be open" | Sends `cancel`. Shown only while no Day cell holds a color ([UI model T6](../ui-model/02-transitions-and-back.md)) |
| 5 | Next | Next: Check in → | "Next: Check in" | Shows the check-in. No event and no write: the phase stays Feel |

Feel shows no map: the whole map is only in [Plan](07-plan.md). The circles keep their condition meaning; red here never means planned ([02's A-DCY1](02-shared-layout-and-states.md)). Today's commitments stay hidden until they have a source ([GQ-10](11-open-questions.md)).

## States

| State | What changes |
| --- | --- |
| Nothing urgent | "Nothing is red in your tracker." |
| Many urgent | Every red lucket is listed: many reds should not happen, but if they do the screen tells the truth (Pablo, [GQ-02](11-open-questions.md)) |
| Day already has marks | Back is not shown; the Back slot stays empty so Next keeps its place ([GQ-08](11-open-questions.md)) |
| Cancel refused | 409 `day_has_marks`: "This day already has marks. Close it instead." |
| Offline | Today's offline notice; the list from the saved copy; Back disabled; Next still shows the check-in, read-only |

Coming back to Feel from a later phase, through Back or the steps bar, shows this screen with Plan, Do and Close grey: moving forward is only through Next, one phase at a time.
