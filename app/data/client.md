# Browser session and tracker client

[Source: client.ts](client.ts) owns sign-in and the life map's data in the browser. Firebase Auth signs the user in; the map comes from the server's `/api/tracker`, never from Firestore. Specification: 08's page 24.

```mermaid
sequenceDiagram
    participant H as home.tsx
    participant C as client.ts
    participant S as /api/tracker
    participant D as tracker-cache
    H->>C: login(email, password, trusted)
    C->>S: GET, with a fresh ID token
    S-->>C: rows and open day, or a coded error
    C->>S: day/open with the local date (first read only, if no day is open)
    C->>D: save the answer (trusted devices only)
    C-->>H: State: ready, link or error
    Note over C,D: No connection: show the saved copy read-only
```

*Figure: One read per sign-in and per reconnect; edits and day actions read again afterwards.*

## Public interface

| Name | Contract |
| --- | --- |
| `subscribe`, `snapshot` | The `State` store for `useSyncExternalStore`. Phases: `signed-out`, `loading`, `link` (`not_linked`, `link_ended`, `tab_missing`), `ready`, `error` and `cleanup`. `ready` carries `view` and, offline, `offline`, the saved copy's time. Errors carry the server's `message`, `code` and `shareWith`. Signed-in states carry `initial`, the avatar's letter from `initialOf(displayName, email)`; `ready` from the server also carries `assistant`, its yes or no. |
| `boot()`, `login()`, `logout()` | Unchanged session handling. `login` without trust clears any saved trackers. `logout` first deletes every saved tracker and the old local colors, which nothing can block, then clears the old Firestore cache, with no network request. If an old tab blocks that clear, the trackers are already gone. |
| `linkTracker(link)` | Posts the trimmed link, then reads. A refusal is thrown as the server's message, and the earlier link stays. |
| `setColor(edit)` | Posts `{itemId, field, expected, color}`, plus `openDay` for squares, then reads again. It throws the server's message, or "Your change was not saved.", and never retries. |
| `closeDay()` | Posts the open day the map shows, then reads again, keeping a failure as the notice. |
| `reload()` | Try again. |
| `getChatToken()` | Unchanged; sends no tracker data. |

## Behavior worth knowing

- An answer is dropped if the session, account, epoch or a newer read replaced it meanwhile.
- Only an unreachable server falls back to the saved copy: a network failure, or an answer without a JSON `code`. A coded answer such as 401, 409 or 422 never does.
- The day opens with `localDay()`, the device's own date, once per sign-in. After Close day the map stays without a day until the next visit.
- Trusted devices keep Firebase Auth in local persistence and save each successful read; other devices keep nothing.
- The name and email never enter the state, only the initial. `assistant` comes only from a server answer: the saved copy holds no flag, so the offline map never shows the Assistant link (page 27).

Collaborators: [model.md](model.md), [tracker-cache.md](tracker-cache.md), `local-colors.ts` (only `clearLocalColors`), and the server's [app.md](../../server/app.md).
