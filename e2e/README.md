# End-to-end browser tests

`e2e` means **end to end**. These tests use Playwright to drive LifeBuckets in Chromium the way a person would. For example, a test signs in on a trusted device, opens the day and reaches Plan, disconnects the network, and checks that the saved map opens read-only. That single journey exercises sign-in, the tracker API, and the browser cache together.

## Where to start

- [Daily cycle journeys](daily-cycle/cycle.spec.md) run whole days, older open days, several devices, offline, the check-in and Close day's History (the UI model's DC scenarios). [Screen scenarios](daily-cycle/screens.spec.md) cover tapping marks, the palette, tap areas and what each screen lists (the GUI specs' GS scenarios).
- [Life map](app.spec.md) covers sign-in, loading the map, offline access, and sign-out. The [color tests](colors.spec.md) and [matrix tests](matrix.spec.md) cover editing and reading the indicators.
- [Tracker](tracker/tracker.spec.md) covers linking a spreadsheet, opening the device's own date, and keeping each account’s data separate.
- [Assistant](chatkit/assistant.spec.md) follows a conversation from the life map into chat and back.

The map is only on Plan, so every suite that needs it reaches it as a person does: New day, Open today, Feel, the check-in, then Plan.

From the project root, run `npm run test:e2e`. The [test runner](run.mjs) builds the app and starts Firebase emulators. The [local test setup](inside.md) seeds sample accounts and starts the app with a simulated tracker and Assistant replies.
