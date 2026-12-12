# Color browser tests

[Source: colors.spec.ts](colors.spec.ts) checks color edits in the tree view in Chromium, capturing each batch the page sends and reading the simulated tracker's cells afterwards. It signs in on a trusted device, so reloads keep the session, reaches Plan through Open today, Awareness, Feel and the overview, and opens the tree from the menu. Marks change at once and queue (S010-AC27).

| Test | Criteria |
| --- | --- |
| Through the palette ("More colors"), White writes 0 to `Daily!E4` and Blue writes 2 to `Daily!F4`; Shift+Enter opens the palette from the mark; it offers all five colors, takes focus, fits 320 pixels and closes on Escape or an outside click | S006-AC04, AC05; S009-AC06 |
| A tap steps a green circle to blue and a white square to yellow; a tap on blue sends nothing | S009-AC06 |
| A cell changed in the sheet refuses the change; the row says "Not saved. Your tracker shows red." and shows the sheet's value; nothing is written | S006-AC05, S010-AC28 |
| A Google failure, and a lost connection: the tapped mark keeps its new color with the waiting dot and the chip counts down to a retry; after Sync now the batch saves it | S006-AC12, S010-AC27, AC28 |
| An unknown value sends nothing on a tap, opens no palette, and its "More colors" is disabled | S006-AC04, S009-AC06 |
| Close day is not in the Account menu, which offers Disconnect Google and Close account… to a member with a folder (GUI page 32) | S009-AC09; S012-AC19 |

```mermaid
flowchart LR
    tap["Tap or palette"] --> q["Queue"] --> api["/api/tracker/changes"] --> sim["SimulatedTracker"]
    sim -->|"report().writes"| assert["Exact write list"]
```

*Figure: The assertions compare the exact list of recorded writes, so any extra change fails the test.*

The failure cases use Playwright routing to answer `/api/tracker/changes` with a 502, or to cut it off; the queue's full retry schedule is in [the queue tests](daily-cycle/queue.spec.md). Close day itself is tested in [the daily cycle journeys](daily-cycle/cycle.spec.md). Run with `npm run test:e2e`.
