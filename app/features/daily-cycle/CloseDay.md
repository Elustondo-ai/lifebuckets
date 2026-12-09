# Close and Closed

[Source: CloseDay.tsx](CloseDay.tsx) draws Close, the review that ends the day, and Closed, shown after today is closed. Close day is enabled only when every check passes (S009-AC09); it saves the day in the tracker's History tab and ends it in one request. Specifications: GUI pages 09 and 10.

```mermaid
flowchart TB
    cs["CloseScreen"] --> t["Tiles: planned · done · still open"]
    cs --> k["Checks: every change saved ·<br/>numbers match a fresh read · no red or yellow"]
    k --> rows["Red and yellow rows: Done (blue) · Not today (green)"]
    cs --> b["Close Tuesday, Dec 8: aria-disabled<br/>until every check passes"] -- "send close" --> cd["Closed: Closed at 22:41 ·<br/>Plan Wednesday, Dec 9 now"]
```

*Figure: Only red and yellow need an outcome; green may stay. Closing an older day leads to New day instead of Closed.*

## Checks

| Check | Passes when | Otherwise |
| --- | --- | --- |
| Your tracker has every change made today. | No write is pending (`pending`) and none failed (`unsaved`) | "1 change was not saved." and Try again, which reloads |
| The numbers match the Daily tab. | `actions.refresh()` on arrival, or Reload, answers the same tiles; a write's own read keeps it passing | "Your tracker changed elsewhere. Reload to see it." and Reload |
| Every planned lucket has an outcome. | No square is red or yellow | The open rows, and "Resolve the {k} open luckets to close the day." |

The bar's reason names the first failing check, or "Checking…". Close day's failures: `close_incomplete`, `history_layout` and `still_open` each have their own sentence; while sending, the button reads "Saving to History and closing…". The History line under the buttons is always linked by `aria-describedby`.

| Export | Responsibility |
| --- | --- |
| `CloseScreen()` | The heading "Review {day}", the tiles (`<dl>`, "Planned 4, done 1, still open 3"), the checks card, the open rows and the bar. |
| `Closed({closedAt, tomorrow})` | Today's date, the green chip "Closed at {HH:MM}", "This day is saved in your tracker's History tab.", and an outlined "Plan Wednesday, Dec 9 now" that sends `open` with tomorrow, linked to "Or rest. After midnight this page shows Wednesday as a new day." No steps bar and no Back. |

Collaborators: [DailyCycle.md](DailyCycle.md), [DoList.md](DoList.md) for `useOutcome`, [NewDay.md](NewDay.md) for `openWording`.
