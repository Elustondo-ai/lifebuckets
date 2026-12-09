# Feel and the check-in

[Source: Feel.tsx](Feel.tsx) draws Feel's two screens: the luckets with a red Status, then the check-in. Both are the `feel` phase; which one shows is only presentation. Specifications: GUI pages 05 and 06.

```mermaid
flowchart LR
    f["Feel: Urgent in your tracker,<br/>every red Status, read-only"] -- "Next: Check in →<br/>(no event)" --> c["CheckInScreen:<br/>energy, mood, note"]
    c -- "← Back (no event)" --> f
    c -- "Next: Plan →" --> n["send next with checkIn"] --> p["Plan"]
    f -- "← Back, only while no Day cell is colored" --> x["send cancel"] --> nd["New day"]
```

*Figure: Only the check-in's Next writes; it sends the answers with the move to Plan.*

| Export | Responsibility |
| --- | --- |
| `Feel({onCheckIn})` | Every lucket with a red Status, in map order and never trimmed, each a `.lucket-row` with `data-code`, a red circle that is a mark and not a button, and "Status red" for screen readers. "Nothing is red in your tracker." when there are none. Back sends `cancel` and is shown only while `hasMarks` is false; otherwise its slot stays empty, so Next keeps its place. |
| `CheckInScreen({onBack})` | Energy as a radio group of five buttons, where tapping the chosen one clears it; six mood toggles with `aria-pressed`; a note of up to 280 characters. It starts from the cycle's saved answers or the draft, and keeps the draft in the frame, so going back to Feel loses nothing. Next sends `{energy, moods in their fixed order, note or null}`; a failure says "Your check-in was not saved. Try again." Offline, everything is read-only. |

Collaborators: [DailyCycle.md](DailyCycle.md), [model.md](../../data/model.md) for `moods` and `MAX_NOTE`.
