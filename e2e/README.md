# End-to-end browser tests

`e2e` means **end to end**. These tests use Playwright to drive LifeBuckets in Chromium the way a person would. For example, a test signs in on a trusted device, opens the life map, disconnects the network, and checks that the saved map opens read-only. That single journey exercises sign-in, the tracker API, and the browser cache together.

## Where to start

- [Life map](app.spec.md) covers sign-in, loading the map, offline access, and sign-out. The [color tests](colors.spec.md) and [matrix tests](matrix.spec.md) cover editing and reading the indicators.
- [Tracker](tracker/tracker.spec.md) covers linking a spreadsheet, choosing the open day, and keeping each account’s data separate.
- [Assistant](chatkit/assistant.spec.md) follows a conversation from the life map into chat and back.

From the project root, run `npm run test:e2e`. The [test runner](run.mjs) builds the app and starts Firebase emulators. The [local test setup](inside.md) seeds sample accounts and starts the app with a simulated tracker and Assistant replies.
