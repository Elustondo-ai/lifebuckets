# End-to-end browser tests

`e2e` means **end to end**. These tests use Playwright to drive LifeBuckets in Chromium the way a person would. For example, a test signs in on a trusted device, opens the day and reaches Plan, disconnects the network, and checks that the saved day opens with its phase events disabled while marks still queue. That single journey exercises sign-in, the tracker API, and the browser cache together.

## Where to start

- [Daily cycle journeys](daily-cycle/cycle.spec.md) run whole days, older open days, several devices, offline, the check-in and Close day's copy (the UI model's DC scenarios). [Screen scenarios](daily-cycle/screens.spec.md) cover tapping marks, the palette, tap areas and what each screen lists (the GUI specs' GS scenarios).
- [The guided day](daily-cycle/guided.spec.md) covers v2.1's Awareness, sliders, steps, views and Return, detailed thinking and names, and [the queue](daily-cycle/queue.spec.md) its batches, retries, pauses, offline marks and Close day's wait. [The assistant's help](chatkit/help.spec.md) covers the round microphone and field dictation.
- [Life map](app.spec.md) covers sign-in, loading the map, offline access, and sign-out. The [color tests](colors.spec.md) and [matrix tests](matrix.spec.md) cover editing and reading the indicators.
- [Tracker](tracker/tracker.spec.md) covers linking a spreadsheet (now only for members linked before folders), opening the device's own date, and keeping each account’s data separate.
- [Assistant](chatkit/assistant.spec.md) follows a conversation from the life map into chat and back.
- [The proof page](proof/proof.spec.md) checks SPRINT-013 phase 1's hidden `/proof`: absent with the flag off; with `LIFEBUCKETS_PROOF=on` exported, consent through the static callback page, binding by link and discovery.

Every suite reaches Plan as a person does: New day, Open today, Awareness, Feel, then the overview. The whole map is the tree view, which the menu opens while a day is open.

Since SPRINT-012 every suite signs in with Log in (or Register), and each spec's `beforeEach` calls `resetLinks()`, which makes owner, other and matrix members who took the folder step: their trackers stay where they are and Close day copies into a History folder. `resetLinks({folder:false})` makes them members linked before folders instead, the only ones offered Link a different tracker.

From the project root, run `npm run test:e2e`. The [test runner](run.mjs) builds the app and starts Firebase emulators. The [local test setup](inside.md) seeds sample accounts and starts the app with a simulated tracker and Assistant replies.
