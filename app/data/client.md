# Browser session and tracker client

[Source: client.ts](client.ts) owns sign-in and the life map's data in the browser: the store and the controller of the daily cycle's MVC (UI model page 10). Firebase Auth signs the user in; the map and the cycle come from the server's `/api/tracker`, never from Firestore. Specifications: 08's page 24, and the daily cycle's UI model pages 05, 06 and 10 with GUI page 02.

```mermaid
sequenceDiagram
    participant H as Screens (home.tsx)
    participant C as client.ts
    participant S as /api/tracker
    participant D as tracker-cache
    H->>C: an event: moveDay, setColor or stepColor
    C->>S: POST, with the shown day, phase and revision
    S-->>C: 200, 409 changed, or another coded answer
    C->>S: GET: read again, whatever the answer
    C->>D: save the answer (trusted devices only)
    C-->>H: emit State: the view, with view.cycle
    Note over C,D: No connection: the saved copy, read-only, every event refused
```

*Figure: One event's round trip. The screens change only after the read that follows the write.*

## Public interface

| Name | Contract |
| --- | --- |
| `subscribe`, `snapshot` | The `State` store for `useSyncExternalStore`. Phases: `signed-out`, `loading`, `link` (`not_linked`, `link_ended`, `tab_missing`), `ready`, `error` and `cleanup`. `ready` carries `view`, whose `cycle` is set only by a read, and, offline, `offline`, the saved copy's time. `pending` counts writes in flight; `unsaved` lists cells whose latest color write failed. Errors carry the server's `message`, `code` and `shareWith`. Signed-in states carry `initial`; `ready` from the server also carries `assistant`. |
| `moveDay(move)` | The one cycle action: `open` with a date, `next` (with `checkIn` from Feel), `back` with `to`, `cancel`, `review` or `close`. Adds `shown`, posts `/api/tracker/cycle`, then reads again. A 409 `changed` reads with the notice `CHANGED_ELSEWHERE`. Failures throw `ActionError(message, code)`; nothing is retried or queued. |
| `setColor(edit)`, `stepColor(itemId, field, shown)` | `setColor` posts `{itemId, field, expected, color}`, plus `openDay` for squares, then reads again; a failure throws `ActionError` and adds the cell to `unsaved` until that cell saves or the page reloads. `stepColor` asks for `nextColor(shown)` and sends nothing for blue or unknown values, answering false. |
| `reload()`, `refresh()` | `reload` is Try again: it reads and lets earlier failures go. `refresh` reads but keeps them, and answers the view now shown, for Close's check that a fresh read matches its counts. |
| `linkTracker(link)` | Posts the trimmed link, then reads. A refusal is thrown as the server's message, and the earlier link stays. |
| `boot()`, `login()`, `logout()`, `getChatToken()` | Unchanged session handling. `logout` first deletes every saved tracker and the old local colors, then clears the old Firestore cache, with no network request. |

## Behavior worth knowing

- **No day opens on load.** A day opens only through `moveDay({event: 'open'})`, from a tap. The screens choose their page with `opening()` in [model.md](model.md).
- **Reads:** on sign-in, after every write, when back online, and when the page is shown again, unless the last read began under 10 seconds ago. An answer is dropped if the session, account, epoch or a newer read replaced it meanwhile.
- Only an unreachable server falls back to the saved copy: a network failure, or an answer without a JSON `code`. A coded answer such as 401, 409 or 422 never does.
- Trusted devices keep Firebase Auth in local persistence and save each successful read, cycle and check-in included; other devices keep nothing.
- The name and email never enter the state, only the initial. The saved copy holds no `assistant` flag, so the offline map never shows the Assistant link.

Collaborators: [model.md](model.md), [tracker-cache.md](tracker-cache.md), `local-colors.ts` (only `clearLocalColors`), and the server's [app.md](../../server/app.md).
