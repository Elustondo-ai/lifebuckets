# Do

[Source: DoList.tsx](DoList.tsx) lists only the planned luckets, those whose Day cell is red, yellow, green or blue, in map order, with Current Focus and how many are done (S009-AC08). Specification: GUI page 08.

```mermaid
flowchart LR
    row["Do card: square · code · name and Current Focus · Done"] -- "Done" --> w["setColor: expected shown → blue"] --> r["read"] --> d["✓ Done, name struck through"]
    row -- "tap the square" --> s["stepColor: next color"]
```

*Figure: Done asks for blue from any color. Done rows stay in place, so nothing moves under the user's thumb.*

| Export | Responsibility |
| --- | --- |
| `DoList()` | "{d} of {n} done" and a progress bar (`role="progressbar"`, "Done today"), "· everything planned is done" when all are blue, then one card per planned lucket. "Nothing is planned for today." and "Go back to Plan to choose." when the list is empty. Back sends `back` to Plan; Next sends `next` and is never blocked. |
| `useOutcome(row)` | One button that asks for a color on the row's square. It waits for the tracker and, on failure, says "Not saved. Your tracker shows {color}. Try again." under the row. Do's Done and Close's Done and Not today share it. |

Each card is a `.lucket-row` with `data-code`, at least 64 px tall, with a 44 × 44 px square and a Done button at least 72 × 44 px, named "Mark A1 Mind done". Offline, the cards are read-only.

Collaborators: [DailyCycle.md](DailyCycle.md), [ColorPicker.md](../life-map/ColorPicker.md).
