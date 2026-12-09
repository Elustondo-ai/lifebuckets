# Plan

[Source: Plan.tsx](Plan.tsx) is the only screen with the whole map (S009-AC07, AC18). It puts a counter of planned luckets above [the life map](../life-map/LifeMap.md), whose squares and circles step to the next color on a tap. Specification: GUI page 07.

```mermaid
flowchart TB
    p["Plan"] --> h["DayHeading"]
    p --> c["Counter, role=status:<br/>4 planned today · 1 red · 1 yellow · 1 green · 1 done"]
    p --> m["LifeMap: collapsed tree,<br/>tap = next color, long press = palette"]
    p --> b["ActionBar: ← Back (to the check-in) · Next: Do →"]
```

*Figure: The counter follows every confirmed tap; it never blocks Next.*

| Export | Responsibility |
| --- | --- |
| `Plan({onBack})` | The counter, the map from `useCycle().view`, and the bar. Back sends `back` to Feel and shows the check-in; Next sends `next`. Offline, the map is read-only and both buttons are disabled. |
| `plannedParts(counts)` | "1 red · 3 yellow · 2 done": planned squares by color, zero parts left out. With nothing planned the counter says "Nothing planned yet" and "Tap a square to plan it: once for yellow, twice for green." |

Collaborators: [DailyCycle.md](DailyCycle.md) for `counts`.
