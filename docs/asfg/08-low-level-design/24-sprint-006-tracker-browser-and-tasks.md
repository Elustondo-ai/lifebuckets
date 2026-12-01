# Sprint 006 tracker: browser changes and tasks

A signed-in user opens the life map at `/`. A first visit asks them to link their own tracker. After that, the map shows the tracker's Daily tab under its open day and writes their color edits back. This page covers what changes in the browser, the taxonomy fix and 09's tasks. The server is on pages [23](23-sprint-006-tracker-specs.md), [25](25-sprint-006-tracker-data-and-storage.md) and [26](26-sprint-006-tracker-linking-and-ownership.md).

```mermaid
sequenceDiagram
    participant M as Life map
    participant S as Server
    participant D as Device cache
    M->>S: GET /api/tracker
    S-->>M: 409 not_linked, with the address to share with
    M->>S: link, with the pasted link
    M->>S: GET /api/tracker, then day/open if no day is open
    S-->>M: rows and open day
    M->>D: save the answer, on a trusted device only
    Note over M,D: Offline, the map shows the saved answer, read-only, with its time
```

*Figure: Linking once, loading, and the offline copy. Edits, linking and the day actions always go through the server.*

## Browser changes

- **Linking.** On `not_linked`, `link_ended` or `tab_missing`, the map shows the server's message and explains that the tracker must be shared as Editor with `shareWith`, and that sharing gives LifeBuckets edit access to that spreadsheet (02 Purpose). It offers a "Paste your tracker's link" field and a Link button. Link posts the link, then reads again. The account panel's "Link a different tracker" shows the same form. Errors appear beside the field, and the earlier link stays.
- **Loading.** In `app/data/client.ts`, Firebase sign-in stays. The Firestore listeners, the Firestore runtime and its cache probe go. After sign-in, and whenever the browser comes back online, the client calls `GET /api/tracker` with an ID token from `getIdToken()`. As `getChatToken` does, it drops the answer if the session changed meanwhile. Nothing from the tracker goes to the Assistant.
- **The view.** `makeView` in `app/data/model.ts` builds categories, then buckets, then sub-buckets from `level`. `Group` becomes `{category, buckets}`, each bucket carries its `subBuckets`, `description` becomes `currentFocus`, and every row's action day is the open day.
- **The map.** The category matrix shows buckets only, and its limit of 10 counts buckets. A bucket with sub-buckets has its own expand control, with `aria-expanded`, which shows its sub-bucket rows indented, each with a circle and a square. Each row shows, in this order, the circle, the square, the code, the name and Current Focus, as S006-AC03 requires. That is today's layout, with Current Focus as read-only text where Description was.
- **The day.** If no day is open on the first read after a page load, the client posts the device's local date to `day/open`, then reads again. The account panel's Close day first asks "Close Tuesday, Dec 1? This erases today's action colors, the Day column in your tracker, and they are not saved. A new day opens on your next visit." Then it posts that day and reads again. After `close_incomplete` the day stays open, and the map reads again to show what was cleared. With no day open, the map says "No day is open. A new day opens on your next visit.", and the squares stay disabled.
- **Edits.** `setColor` replaces `setLocalColor` and posts the Item ID, field, the color shown, the new color and, for squares, the open day. Then it reads again. On any failure the map shows the server's message, or "Your change was not saved.", together with the sheet's value, and nothing retries. `ColorPicker.tsx` disables a picker whose value is unknown, with the title "Change this value in the tracker."
- **Offline.** On a trusted device, `app/data/tracker-cache.ts` saves each successful read under `lifebuckets.tracker-cache.v1.<uid>`, with the time it was saved. If a read fails for lack of a connection, the map shows the saved copy read-only, with "Offline · loaded <date and time> · read-only". Edits, linking and both day actions are then off. A server answer such as 401, 409 or 422 never falls back to the copy.
- **Clearing the device.** Without the trusted box, nothing is saved. "Sign out and clear this device" deletes every cache key, as well as the local colors and the old Firestore cache. `LocalColors` is no longer created, and `local-colors.ts` is unchanged.

## Is the taxonomy fix still needed?

Yes, in `scripts/fixtures/seed.mjs`. Every browser suite runs `seed()` first, and seed reads `docs/08-specifications-as-code/taxonomy.json`, which no longer exists. Seed also marks the synthetic accounts' emails verified, except for one account kept for the `email_unverified` test.

## Tasks for 09

Criteria are 04's final S006-AC01 to AC15. Each file list is exact, because 07 derives the sprint scope from it.

| ID | Task, done when | Criteria | Files |
| --- | --- | --- | --- |
| T1 | The tracker module: page 25's reading, colors, writes and Close day, and page 26's ownership check, tab creation and link stores, limits and `SimulatedTracker`. Its tests pass, including two linked accounts and a Close day that fails partway | AC01, AC02, AC04 to AC07, AC09 to AC12 | `server/tracker.py`, `server/tracker.md`, `server/tests/test_tracker.py`, `server/tests/test_tracker.md` |
| T2 | Page 23's routes, check order and messages; verified-email claims from the verifier; production refusals. Tests of the check order, codes, headers and a log scan pass | AC01, AC09 to AC12 | `server/app.py`, `server/app.md`, `server/auth.py`, `server/auth.md`, `server/tests/test_tracker.py` |
| T3 | Loading, the nested view, the day, edits and the offline copy; unit tests pass | AC02, AC03, AC05, AC06, AC08, AC12 | `app/data/client.ts`, `app/data/client.md`, `app/data/model.ts`, `app/data/model.md`, `app/data/model.test.ts`, `app/data/model.test.md`, `app/data/tracker-cache.ts`, `app/data/tracker-cache.md`, `app/data/tracker-cache.test.ts`, `app/data/tracker-cache.test.md` |
| T4 | The link form, nested buckets, the row order with Current Focus, Close day, read-only states and messages | AC01, AC03, AC04, AC06 to AC08, AC12 | `app/features/life-map/LifeMap.tsx`, `app/features/life-map/LifeMap.md`, `app/features/life-map/ColorPicker.tsx`, `app/features/life-map/ColorPicker.md`, `app/features/life-map/map.css`, `app/features/life-map/map.test.ts`, `app/features/life-map/map.test.md`, `app/routes/home.tsx`, `app/routes/home.md` |
| T5 | Local proxies, and a browser gate that runs the Python server against the Firestore emulator's link database. The seed path is fixed. The suites are rewritten for the tracker, with a rules test showing browsers cannot reach the link database | AC13, and tests for AC01 to AC10 and AC12 | `vite.config.ts`, `vite.config.md`, `e2e/serve.mjs`, `e2e/serve.md`, `e2e/inside.mjs`, `e2e/inside.md`, `scripts/fixtures/seed.mjs`, `scripts/fixtures/seed.md`, `e2e/app.spec.ts`, `e2e/app.spec.md`, `e2e/colors.spec.ts`, `e2e/colors.spec.md`, `e2e/matrix.spec.ts`, `e2e/matrix.spec.md`, `e2e/tracker/tracker.spec.ts`, `e2e/tracker/tracker.spec.md`, `tests/rules/ownership.test.mjs`, `tests/rules/ownership.test.md`, `firestore.links.rules`, `firestore.links.md`, `firebase.json` |
| T6 | `RELEASE_BRANCH = "codex/sprint-006-tracker-sheet"`. Provision enables the Sheets and Drive APIs, creates `lifebuckets-links`, grants `roles/datastore.user` on that database alone, and deploys its rules. Backend sets both tracker settings, `verify_endpoint` expects 401 from `GET /api/tracker`, and `firebase.json` sends `/api/tracker` and `/api/tracker/**` to the service | AC11, AC14; prepares AC15 | `scripts/chatkit/deploy.py`, `scripts/chatkit/deploy.md`, `firebase.json`, `server/tests/test_hosted.py`, `server/tests/test_hosted.md` |

`firebase.json` appears twice: T5 adds the link database and its rules, and T6 adds the rewrites. The Dockerfile's `server/*.py` rule already includes `server/tracker.py`.
Before AC15, Pablo links his own tracker in the app like any user. The branch merges into `main` only after the hosted check passes.
