# Close and Closed

[Source: CloseDay.tsx](CloseDay.tsx) reviews the open day and closes it, then shows Closed (GUI pages 09, 10 and 29; S012-AC08 to AC10).

```mermaid
flowchart LR
    c["Close day"] --> q{"Changes waiting?"}
    q -- yes --> s["Saving your changes…"] --> k
    q -- no --> k["Saving a copy of your day…<br/>(local: Saving the day in this browser…)"]
    k -- "after 10 s" --> sl["Still closing… This can take a minute."]
    k -- "closeDecision: close" --> e["send close → Closed"]
    k -- "moved, refused" --> x["stops; the next tap checks again"]
```

*Figure: One tap sends the queue, checks the fresh rows, then closes into a copy or a browser snapshot.*

| Part | Behaviour |
| --- | --- |
| Tiles | planned · done · under control · not today · to resolve, from the outcome; zero tiles stay. |
| Checks | Changes saved; the numbers match your tracker; every planned lucket has an outcome (red or yellow block, green and Not today may stay). |
| Rows to resolve | Every item red or yellow on arrival keeps its place, with the [For today](Workspace.md) group: Done · Still to do · Not today. |
| Lines | Drive: the History-folder copy line and "Avoid editing your tracker in Google Sheets while Close day runs."; local: "Close day saves today in this browser…"; D3 adds "First, you'll choose where saved days go." No History-tab wording. |
| Recovery | `copy_failed` (with `kept: [{id, name}]`: "The copy couldn't be checked. LifeBuckets kept it in History as "{name}"…"), `grant_ended`, `changed_during_close`, `close_in_progress`, `still_open`, `storage_full`, `tracker_too_new` in page 29's words; Drive needs approval disables Close day. |
| `Closed` | "Saved to History as {name}", or "Saved in this browser."; **Plan {tomorrow} now**. |

`closeDecision` is R1's M1, unchanged.

**Voice (SPRINT-015, catalog page 06).** A row to resolve takes For today by voice (`today:{itemId}`). The checks' Reload links are `close.reload` and their Sync now is `frame.sync-now`. "‹ Back to Do" is `close.back-to-do`. Close day is `close.close-day`: its yes names the day ("Say yes to close Saturday, Dec 5.", from the button's `ask`) and it has no Undo, since Close day is final. On Closed, Plan {date} now is `closed.plan-tomorrow`, which asks first; its Undo asks "Say yes to undo opening.".
