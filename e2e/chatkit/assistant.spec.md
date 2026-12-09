# Assistant browser test

[Source: assistant.spec.ts](assistant.spec.ts) runs the real ChatKit widget against the local Python server's simulated replies, from the life map and back.

```mermaid
sequenceDiagram
    participant T as Test
    participant M as Life map
    participant A as Assistant page
    T->>M: sign in, open the day, reach Plan, expand Life, tap A1's green Status to blue (written to the tracker)
    T->>A: open Assistant, greeting, follow-up, offline draft, New chat, reload
    T->>M: back to the map at the stored phase, Plan: A1 still shows blue, from the tracker
```

*Figure: The journey. The browser gate starts the Python server, so this test now runs instead of skipping.*

## Checks

- The simulated provider answers, and the screenshots at phone and desktop sizes go to Playwright's output folder.
- The tracker recorded exactly one write of 2 to `Daily!E4`.
- The Assistant page's avatar shows O, `owner`'s own initial, and the page HTML holds no email (S006-AC17).
- No `/api/chatkit` request carries a tracker row: neither the canary row name nor A1's Current Focus (S006-AC11).

It skips, with its reason, only if `/api/chatkit/health` does not answer. Its account is `owner`, whose simulated tracker has the Life category and the A1 row this test expects. Run with `npm run test:e2e`. The widget script loads from OpenAI's CDN, so this test needs network access to that CDN.
