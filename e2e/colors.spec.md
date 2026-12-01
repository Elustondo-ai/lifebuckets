# Color and Close day browser tests

[Source: colors.spec.ts](colors.spec.ts) checks color edits and Close day in Chromium, reading the simulated tracker's recorded writes afterwards. Signs in on a trusted device so reloads keep the session.

| Test | Criteria |
| --- | --- |
| White writes 0 to `Daily!E4` and Blue writes 2 to `Daily!F4`; the palette offers all five colors, takes focus, fits 320 pixels and closes on Escape or an outside click | AC04, AC05 |
| A cell changed in the sheet answers 409; the page says so and shows the sheet's value; nothing is written | AC05 |
| A Google failure, and a lost connection: "not saved", the sheet's value shown, nothing written, nothing retried after a reload | AC12 |
| An unknown value offers no palette | AC04 |
| Close day asks first, blanks `Daily!F2:F1000`, then clears `LifeBuckets!B1`, changes nothing else, and the next visit opens the date with every square white | AC07 |
| A Close day that fails partway leaves the day open and says so | AC07 |

```mermaid
flowchart LR
    pick["Pick a color or Close day"] --> api["/api/tracker/..."] --> sim["SimulatedTracker"]
    sim -->|"report().writes"| assert["Exact write list"]
```

*Figure: The assertions compare the exact list of recorded writes, so any extra change fails the test.*

The failure cases use Playwright routing to answer `/api/tracker/status` with a 502, or to cut it off. Run with `npm run test:e2e`.
