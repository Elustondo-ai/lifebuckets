# New day screens

[Source: NewDay.tsx](NewDay.tsx) draws the two screens shown while no day is open for today: New day, and New day with an older day still open. Neither shows a map. Specifications: GUI pages 03 and 04.

```mermaid
flowchart LR
    nd["NewDay: today's date,<br/>New day · not open yet"] -- "Open today →" --> o["send open(today)"] --> fe["Feel"]
    od["OlderDayOpen: Saturday, Dec 5<br/>is still open, 3 days ago"] -- "← Dec 5" --> g["its stored phase,<br/>nothing written"]
    od -- "Review and close Dec 5 →" --> r["send review"] --> cs["Close for Dec 5"]
```

*Figure: Open today is the only way a day opens (S009-AC01). An older open day must close before today can open.*

| Export | Responsibility |
| --- | --- |
| `NewDay({day})` | The device's date as a 36 px heading, the grey chip, and Open today, named "Open today, Tuesday, Dec 8". Opening shows "Opening…"; offline it is disabled with "Opening a day needs a connection." |
| `OlderDayOpen({day, daysAgo, phase, onShown})` | The amber card, "That was yesterday." for one day, then Back (`← Dec 5`, which only shows that day) and Review and close, which sends `review`, or only shows Close when the stored phase is already Close. Offline, Back still works. |
| `openWording(what)` | A failed `open`: the History tab in the way, "That day is already closed.", the server's own message for `unconfirmed` and `invalid_date`, else "{what} did not open. Try again." Closed uses it too. |

Collaborators: [DailyCycle.md](DailyCycle.md), [CloseDay.md](CloseDay.md).
