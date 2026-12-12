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
| `ready` | The [daily cycle](../features/daily-cycle/DailyCycle.md): the screen the stored day and phase and the address choose, with the queue's state, the reflections, whether the device is trusted, and the user's initial in the avatar. Below it, a footer: when the tracker was loaded (or "Offline · loaded …"), and whether data is kept on this device. |
| `error` | The server's named message and no rows, with Try again, Link a different tracker (not when offline) and Sign out. |
| `loading`, `cleanup` | A status line, and for cleanup a retry button. |

The owner-only "Assistant ↗" link has left the header (GUI page 02). The same yes, only when the phase is `ready`, the server answered `assistant: true`, the map is not the offline copy and `navigator.onLine` is true, now shows the round microphone and the menu's full-page link. `useOnline()` follows the `online` and `offline` events. The route also renders [OfflineShell](../shell/OfflineShell.md).

**Signing out** sends waiting changes first. If some can't go, `client.logout` throws `UnsavedChanges` and the route asks: "3 changes haven't reached your tracker. Sign out and lose them?", with **Stay signed in** first and **Sign out and lose them** second (GUI page 24). It remembers the last `shareWith` address, so "Link a different tracker" can name it later, and passes the client itself as the cycle's `actions`.

**Sprint 012.** Signed out, the route shows [Register and Log in](../features/account/Register.md), each signing in with its intent. It also draws the phases `registration` (Log in found no account), `local-missing`, `drive-approval`, a `storage` error, and `tracker_too_new` with Reload. The daily cycle gets the account state and the client as its account actions. `/?drive=` is read once, so a full-window approval continues to the folder, and a closed account shows its closing screen. Signing out of a local account says the buckets stay in this browser.
