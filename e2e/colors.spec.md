# Color browser tests

[Source: colors.spec.ts](colors.spec.ts) checks color edits on Plan's map in Chromium, reading the simulated tracker's recorded writes afterwards. It signs in on a trusted device, so reloads keep the session, and reaches Plan through New day, Open today, Feel and the check-in.

| Test | Criteria |
| --- | --- |
| Through the palette ("More colors"), White writes 0 to `Daily!E4` and Blue writes 2 to `Daily!F4`; Shift+Enter opens the palette from the mark; it offers all five colors, takes focus, fits 320 pixels and closes on Escape or an outside click | S006-AC04, AC05; S009-AC06 |
| A tap steps a green circle to blue and a white square to yellow; a tap on blue sends nothing | S009-AC06 |
| A cell changed in the sheet answers 409; the page says so and shows the sheet's value; nothing is written | S006-AC05, S009-AC04 |
| A Google failure, and a lost connection: the palette and a tap each say "not saved" with the sheet's value; each is sent once; nothing is written or retried after a reload | S006-AC12, S009-AC04 |
| An unknown value sends nothing on a tap, opens no palette, and its "More colors" is disabled | S006-AC04, S009-AC06 |
| Close day is no longer in the account panel | S009-AC09 |

```mermaid
flowchart LR
    tap["Tap or palette"] --> api["/api/tracker/status"] --> sim["SimulatedTracker"]
    sim -->|"report().writes"| assert["Exact write list"]
```

*Figure: The assertions compare the exact list of recorded writes, so any extra change fails the test.*

The failure cases use Playwright routing to answer `/api/tracker/status` with a 502, or to cut it off. Close day itself is tested in [the daily cycle journeys](daily-cycle/cycle.spec.md). Run with `npm run test:e2e`.
