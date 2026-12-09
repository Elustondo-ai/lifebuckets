# Color picker

[Source: ColorPicker.tsx](ColorPicker.tsx) is one row's circle (Status, column E) or square (Action Status - Day, column F). A tap asks for the next color; the palette, which sets any color, is the backup. Specification: GUI page 02, Pablo's decision of 8 December.

![The color palette open on a phone-width screen, listing Blue, Green, White, Yellow and Red, with the current color checked.](../../../docs/asfg/09-build-and-test-cycle/images/sprint-002-palette-320.png)

*Figure: The palette from Sprint 002's synthetic data (copy in 09's folder). It now opens on a long press, Shift+Enter or the hidden "More colors" button.*

```mermaid
flowchart LR
    t["Tap"] -->|"white, yellow, green, red"| s["onStep → client.stepColor:<br/>busy ring, aria-busy, no second tap"] --> r["the tracker's color, after the read"]
    t -->|"blue or unknown"| n["nothing sent"]
    lp["Long press 500 ms · Shift+Enter · More colors"] --> p["Palette: 5 colors"] -->|"select"| e["onEdit → client.setColor"]
    s -->|"rejects"| f["onFailure(true): the row says Not saved"]
```

*Figure: The mark keeps its color until the tracker confirms; nothing is retried.*

| Prop | Meaning |
| --- | --- |
| `itemId`, `name`, `kind`, `value` | The row's code and label, `Status` or `Action`, and a color or `unknown`. |
| `available` | False when no day is open, for squares. |
| `readOnly` | True offline. |
| `onStep(itemId, field, shown)` | A tap's request for the next color. |
| `onEdit({itemId, field, expected, color})` | A palette choice. |
| `onFailure(failed)` | Tells the row whether the last tap failed, so it can say "Not saved. Your tracker shows {color}. Try again." |

The button fills a 44 × 44 px area. Its name says the color now and the next one, from `markLabel`: "Action for Mind: yellow. Tap for green.", "Action for Mind: blue, done." for a blue square, and "Status for Mind: blue." for a circle, which never means done. An unknown, offline or dayless mark uses `aria-disabled`, not `disabled`, so a tap reaches it and is ignored; its title says "Change this value in the tracker." or "Offline · read-only". The palette lists blue, green, white, yellow and red, marks the current color, takes focus, closes on Escape or an outside click, and keeps a failure's message open, naming the value now in the sheet.
