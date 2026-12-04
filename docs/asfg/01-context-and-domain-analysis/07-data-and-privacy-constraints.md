# Data and privacy constraints

A life map is personal data, and the code is built around protecting it. The map is readable only by its owner, and the app cannot change it.
Local edits stay on one device, and a sign-out leaves nothing behind. Each constraint below is enforced in code at the point shown.

```mermaid
flowchart TB
    init["Owner initializer script<br/>runs once, refuses to overwrite"]
    data[("Cloud Firestore<br/>users and luckets")]
    sdk["Browser Firebase SDK<br/>exact project and host only"]
    local[("localStorage<br/>color edits per owner")]
    view["Life map view<br/>whole map or error screen"]
    clean["Device cleanup<br/>all tabs, locks switching"]
    chatui["Assistant widget"]
    gate["Chat server owner gate<br/>ID token, one allowed owner"]
    oai["OpenAI API"]
    init -->|"admin credentials"| data
    data -->|"rules: owner reads, no client writes"| sdk
    sdk -->|"validated hierarchy"| view
    local -->|"overlay, never sent"| view
    view -->|"sign-out"| clean
    clean -.->|"erases cache and edits"| local
    chatui -->|"ID token and text"| gate
    gate -->|"conversation only, store=False"| oai
```

*Figure: Enforcement points for the owner's data, drawn from `firestore.rules`, the modules in `app/data/` and `server/`, and `scripts/production/initialize-owner.mjs`.*

## Constraints observed in code

- **Owner-only reads; no writes from any client.** The rules let a signed-in user read only `users/{uid}` and the `luckets` rows whose `ownerId` matches, and deny every write. Production rows were created once, with administrator credentials, by [`initialize-owner.mjs`](../../../scripts/production/initialize-owner.mjs), which stops if the owner already has data.
- **Edits are local and disclosed.** Color choices are saved in `localStorage` under a key for each owner. They survive a restart only on a trusted device, and the footer counts them as "not sent to server".
- **Sign-out leaves nothing behind.** Logout writes a cleanup marker and a new epoch, so other tabs stop at once. It then clears the Firestore IndexedDB cache and the local edits. If cleanup is blocked, switching accounts stays locked. The app needs the Web Locks API (`navigator.locks`) and refuses to run without it.
- **Errors fail closed.** A malformed row, an owner mismatch or an invalid date shows an error, never a partial map. An empty result from the cache is not treated as "you have no rows".
- **Dates are calendar dates.** The open day is never created or advanced from the device clock, and it is shown in UTC so a time-zone change cannot shift it.
- **The Assistant cannot see the map.** The server sends OpenAI only the last 20 conversation items as plain text, with `store=False`, and audio only for transcription. Nothing is written to disk. Logs record only a request ID and a duration.
- **Secrets stay on the server.** The OpenAI key exists only in the server process (Secret Manager in production, `.env.local` locally). The Firebase web values in the browser are public identifiers.

Operational records in `docs/11-operational-reality/` (at commit `5737a9b`) contain the owner's account email and Firebase identifiers. This package does not repeat them.
