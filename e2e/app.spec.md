# Map browser tests

[Source: app.spec.ts](app.spec.ts) checks the life map journey in Chromium against the simulated tracker, through the full local stack. `toPlan` reaches the map as a person does, through New day, Open today, Feel and the check-in; `loaded` waits for any daily-cycle screen.

| Test | Criteria |
| --- | --- |
| The Daily tab in sheet order: 7 categories and 49 buckets matching the taxonomy, each row's marks with their hidden "More colors", collapsible sub-buckets, no Firestore request, only the two LifeBuckets block writes of Open today and Plan, no horizontal scroll at 320 and 1440 pixels | S006-AC02, AC03; S009-AC02 |
| A change made in the sheet appears after a reload, at the stored phase | S006-AC02, S009-AC05 |
| A session-only sign-in ends at reload and keeps no tracker row on the device | S006-AC08 |
| A trusted device opens the last tracker offline at its saved phase, Plan, read-only, with its load time; every mark and Next is `aria-disabled`, Close day is no longer in the panel; nothing is written; sign-out leaves no canary row or token | S006-AC08, AC11; S009-AC11 |
| An unreachable server with no saved copy says so and shows no rows | AC12 |
| Sign-out clears every tab and another account can sign in | AC08 |
| An old tab blocking the old cache clear: the saved tracker is already gone, and retry finishes | AC08 |
| A new release: two trusted tabs on one build, no notice at first install; a second build with a visible marker; one reload shows it, the other tab shows "A new version of LifeBuckets is ready." with Reload and still opens a category; no text asks to close tabs; offline, a reload shows the offline view with the marker. `index.html` and `sw.js` are restored afterwards | AC19, AC08 |
| A browser without IndexedDB gets an actionable trusted-device error | |

```mermaid
flowchart LR
    t["Test"] --> b["Chromium"] --> s["serve.mjs"] --> p["Python + SimulatedTracker"]
    t -->|"resetTracker, resetLinks, report"| seed["seed.mjs helpers"] --> p
```

*Figure: Each test resets the simulated spreadsheets and link records, drives the page, then reads the recorded writes.*

`deviceText` gathers local and session storage, every IndexedDB store and cookies, for the canary scans. `browserOptions` launches persistent profiles in the project's browser channel when the config sets one. Screenshots go to Playwright's output folder, not to `docs/`. The old Firestore cache tests (evicted cache, blocked cache cleanup) were removed with the Firestore runtime. Run with `npm run test:e2e`.
