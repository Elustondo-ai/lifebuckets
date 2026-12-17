# Map browser tests

[Source: app.spec.ts](app.spec.ts) checks the life map journey in Chromium against the simulated tracker, through the full local stack. `toPlan` reaches Plan as a person does, through New day, Open today, Awareness, Feel and Start planning, to the overview; `toTree` opens the whole map, the tree view, from the menu; `loaded` waits for any daily-cycle screen.

| Test | Criteria |
| --- | --- |
| The tree is the Daily tab in sheet order: 7 categories and 49 buckets matching the taxonomy, each row's two marks with their hidden "More colors", its code and a name that opens its page, sub-buckets behind their own toggle, nothing to type into apart from the command bar (SPRINT-014), no Firestore request, only the two `LifeBuckets!A1:B13` writes of Open today and Start planning, no horizontal scroll at 320 and 1440 pixels | S006-AC02, AC03; S010-AC02, AC32 |
| A change made in the sheet appears after a reload, at the stored phase | S006-AC02, S009-AC05 |
| A session-only sign-in ends at reload and keeps no tracker row on the device | S006-AC08 |
| A trusted device opens the last tracker offline at its saved phase, Plan's overview, with the offline banner; Back to Feel is `aria-disabled` while marks in the tree still work and queue; Close day is not in the panel; nothing is written; sign-out leaves no canary row or token | S006-AC08, AC11; S010-AC11, AC27 |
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

Since SPRINT-012 sign-in uses Log in, Sign out is in the Account menu (GUI page 32), and offline the menu's Close account… is disabled, since closing an account needs a connection.
