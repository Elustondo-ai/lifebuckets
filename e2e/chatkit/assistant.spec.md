# Assistant browser test

[Source: assistant.spec.ts](assistant.spec.ts) runs the real ChatKit widget against the local Python server's simulated replies, from the life map and back.

```mermaid
sequenceDiagram
    participant T as Test
    participant M as Life map
    participant A as Assistant page
    T->>M: sign in, open the day through Awareness and Feel, open the tree, tap A1's green Status to blue (queued, then saved)
    T->>A: open Assistant, greeting, follow-up, offline draft, New chat, reload
    T->>M: back to the map at the stored phase, Plan's overview; the tracker holds A1's blue
```

*Figure: The journey. The browser gate starts the Python server, so this test now runs instead of skipping.*

## Checks

- The simulated provider answers, and the screenshots at phone and desktop sizes go to Playwright's output folder.
- The tracker holds 2 in A1's Status, saved by the batch, and the header no longer has the Assistant link: the full page opens from the menu's "Assistant, full page" (GUI pages 02 and 22).
- The Assistant page's avatar shows O, `owner`'s own initial, and the page HTML holds no email (S006-AC17).
- No `/api/chatkit` request carries a tracker row: neither the canary row name nor A1's Current Focus (S006-AC11). The bottom bar's read-only help, which may read the screen (S010-AC31), is tested in [help.spec.md](help.spec.md).

It skips, with its reason, only if `/api/chatkit/health` does not answer. Its account is `owner`, whose simulated tracker has the Life category and the A1 row this test expects. Run with `npm run test:e2e`. The widget script loads from OpenAI's CDN, so this test needs network access to that CDN.
