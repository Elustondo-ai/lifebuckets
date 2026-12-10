# Color picker

[Source: ColorPicker.tsx](ColorPicker.tsx) is one row's circle (Status, column E) or square (Action Status - Day, column F). A tap asks for the next color; the palette, which sets any color, is the backup. Specification: GUI page 02. In v2.1 the change is queued, so the mark shows the new color at once.

![The color palette open on a phone-width screen, listing Blue, Green, White, Yellow and Red, with the current color checked.](../../../docs/asfg/09-build-and-test-cycle/images/sprint-002-palette-320.png)

*Figure: The palette from Sprint 002's synthetic data (copy in 09's folder). It opens on a long press, Shift+Enter or the hidden "More colors" button.*

```mermaid
flowchart LR
    t["Tap"] -->|"white, yellow, green, red"| s["onStep → client.stepColor:<br/>queued, shown at once"] --> d["data-waiting dot until saved"]
    t -->|"blue or unknown"| n["nothing queued"]
    lp["Long press 500 ms · Shift+Enter · More colors"] --> p["Palette: 5 colors"] -->|"select"| e["onEdit → client.setColor"]
```

*Figure: A refused change returns the mark to the tracker's color, and the row says Not saved.*

| Prop | Meaning |
| --- | --- |
| `itemId`, `name`, `kind`, `value` | The row's code and shown name, `Status` or `Action`, and a color or `unknown`. |
| `available` | False when no day is open, for squares. |
| `readOnly` | True where the phase or the device allows no marks. |
| `waiting` | The cell has a change in the queue: `data-waiting` and ", not yet saved" in its name. |
| `onStep`, `onEdit`, `onFailure` | A tap's next color; a palette choice; whether the last change threw. |

`markLabel` and `ACTION_MEANINGS` give names such as "Action for Mind: yellow, warning. Tap for green.", "Action for Mind: blue, done." and "Status for Fasting: blue, best condition.". A locked mark uses `aria-disabled`, with the title "Change this value in the tracker." or "Read-only here".
