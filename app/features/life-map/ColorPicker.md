# Color picker

[Source: ColorPicker.tsx](ColorPicker.tsx) is one row's circle (Status, column E) or square (Action Status - Day, column F), and the palette that writes a new color to the tracker.

![The color palette open on a phone-width screen, listing Blue, Green, White, Yellow and Red, with the current color checked.](../../../docs/asfg/09-build-and-test-cycle/images/sprint-002-palette-320.png)

*Figure: The palette from Sprint 002's synthetic data (copy in 09's folder). The choices and keyboard behavior are unchanged; the note now says the choice is written to the tracker.*

| Prop | Meaning |
| --- | --- |
| `itemId`, `name` | The row's code and label. |
| `kind` | `Status` or `Action`. |
| `value` | A color or `unknown`. |
| `available` | False when no day is open: the square is disabled. |
| `readOnly` | True offline: disabled. |
| `onEdit` | Receives `{itemId, field, expected, color}`, where `expected` is the color shown. |

```mermaid
flowchart LR
    t["Trigger button"] -->|"enabled only for a known color, a day for squares, online"| p["Palette dialog: 5 colors"]
    p -->|"select"| e["onEdit → client.setColor"]
    e -->|"rejects"| err["Alert: message + 'The tracker shows …'"]
```

*Figure: A failed write keeps the palette open and names the value now in the sheet.*

An unknown value offers no palette: the trigger is disabled with the title "Change this value in the tracker." The palette lists blue, green, white, yellow and red, marks the current color, takes focus, closes on Escape or an outside click, and fits a 320-pixel screen. `meaningOf(value, available)` is shared with the map's labels. Nothing is retried after a failure.
