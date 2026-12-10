# Close and Closed

[Source: CloseDay.tsx](CloseDay.tsx) reviews the open day and closes it, then shows Closed (GUI pages 09 and 10, S010-AC09 and AC29).

```mermaid
flowchart LR
    c["Close day"] --> qChanges waiting?
    q -- yes --> s["Saving n changes…<br/>actions.saveNow()"] --> k
    q -- no --> k["Checking…<br/>actions.refresh(): the fresh rows"]
    k -- "counts match" --> e["Saving to History and closing…<br/>send close"]
    k -- "counts differ" --> x["The tracker changed elsewhere"]
```

*Figure: One tap sends the queue, checks the fresh rows, then closes. A refused change stops it at Not saved.*

| Part | Behaviour |
| --- | --- |
| Tiles | "{n} planned · {d} done · {o} still open", waiting changes counted. |
| Check 1 | Passed when nothing waits and nothing was refused. Waiting: "{n} changes are waiting. Close day sends them first." Paused: "Sync is paused…" with Sync now. Refused and not yet seen: "{n} change was not saved." with Reload. Once a refusal is shown, by Close day's stop or the sync panel, it no longer blocks, and a reload starts without refused colors. |
| Check 2 | A fresh read, after sending any queue, gives the same tiles; otherwise "Your tracker changed elsewhere. Reload to see it." |
| Check 3 | No square is red or yellow; the open rows offer Done (blue) and Not today (green), both queued. |
| One tap | `closeDecision`: after sending and reading, it closes only when nothing waits or is paused, no refusal is unseen, and the fresh counts equal those shown at the tap, waiting changes included. Otherwise it stops with "Your tracker changed elsewhere. Check the new numbers, then close the day." or "A change was not saved…", and the next tap checks again. |
| Buttons | **‹ Back to Do**; **Close day** ("Close day, {date}"), disabled until every check passes or waits, then the stages above. The History line is always shown. |
| `Closed` | "Closed at 22:41", "This day is saved in your tracker's History tab.", **Plan Wednesday, Dec 9 now** (dark, `open` for tomorrow, landing on Awareness), and the rest line. |
