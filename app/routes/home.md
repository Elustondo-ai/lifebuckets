# Home route

[Source: home.tsx](home.tsx) is `/`. It loads [client.ts](../data/client.md), subscribes to its state, and shows one screen for each phase.

```mermaid
stateDiagram-v2
    [*] --> SignIn: signed-out
    SignIn --> Loading: login
    Loading --> Cycle: ready
    Loading --> Link: not_linked, link_ended, tab_missing
    Loading --> Problem: error (named problem or unreachable)
    Link --> Loading: Link
    Problem --> Loading: Try again or link
    Cycle --> SignIn: Sign out and clear this device
```

*Figure: The screens the route shows. Every arrow into Loading reads the tracker again.*

| Phase | Screen |
| --- | --- |
| `signed-out` | The sign-in form, with "Remember data on this trusted device". |
| `link` | The server's message and the [link form](../features/life-map/LifeMap.md), which names the address to share with once, in step 1. |
| `ready` | The [daily cycle](../features/daily-cycle/DailyCycle.md): the screen the stored day and phase choose, with the user's initial in the avatar. Below it, a footer: when the tracker was loaded (or "Offline · loaded … · read-only"), and whether data is kept on this device. |
| `error` | The server's named message and no rows, with Try again, Link a different tracker (not when offline) and Sign out. |
| `loading`, `cleanup` | A status line, and for cleanup a retry button. |

"Assistant ↗" shows only when the phase is `ready`, the server answered `assistant: true`, the map is not the offline copy and `navigator.onLine` is true; `useOnline()` follows the `online` and `offline` events (page 27, fix 4). The route also renders [OfflineShell](../shell/OfflineShell.md).

It remembers the last `shareWith` address the server gave, so "Link a different tracker" can name it later. It passes the client itself as the cycle's `actions` (`moveDay`, `setColor`, `stepColor`, `refresh`, `reload`), with the store's `pending` and `unsaved` writes, and `client.linkTracker` for linking.
