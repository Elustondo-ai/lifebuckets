# Data and privacy constraints

A life map is personal data. Since Sprint 006 it lives in each user's own Google Sheets tracker, and one LifeBuckets server identity can reach every tracker shared with it.
The code is built so that each account reaches only its own tracker, writes stay narrow, and a sign-out leaves nothing behind. Each constraint below is enforced in code at the point shown, as read at `2cf4df1` on 8 December 2026.

```mermaid
flowchart TB
    tok["Browser: Firebase ID token<br/>no sheet named after linking"]
    gate["Server checks: verified Google email,<br/>rate limits, owner of the sheet"]
    links[("lifebuckets-links<br/>server only")]
    sheet[("User's tracker<br/>Daily and LifeBuckets tabs")]
    view["Life map view<br/>whole map or named error"]
    copy[("localStorage<br/>offline copy, trusted only")]
    clean["Device cleanup<br/>all tabs, locks switching"]
    chatui["Assistant widget"]
    owner["Chat owner gate<br/>one allowed owner"]
    oai["OpenAI API"]
    tok --> gate
    gate -->|"uid picks the link"| links
    gate -->|"one cell per write, conflict = 409"| sheet
    sheet -->|"validated rows"| view
    view -->|"trusted device"| copy
    view -->|"sign-out"| clean
    clean -.->|"erases copies and old caches"| copy
    chatui -->|"ID token and text"| owner
    owner -->|"conversation only, store=False"| oai
```

*Figure: Enforcement points for the user's data, drawn from `server/app.py`, `server/tracker.py`, `firestore.links.rules`, `firestore.rules` and the modules in `app/data/`.*

## Constraints observed in code

- **Each account reaches only its own tracker.** A link is stored only if Drive shows a Sheets file with exactly one owner whose email equals the account's verified Google email, so shared-drive files are refused. Every later request re-checks the owner, and a failed check deletes the link. After linking, the server finds the sheet from the verified account alone.
- **Writes are narrow.** A color is one cell, written as a number after a fresh read, and refused with 409 if the cell has changed. The open day is one cell. Close day blanks the Day column, then the open-day cell. The only structural change is adding a missing LifeBuckets tab.
- **Links stay on the server.** The `lifebuckets-links` rules deny every browser, and the server's grant covers that database alone ([`firestore.links.md`](../../../firestore.links.md)). The default database keeps the 11 September copy, readable only by its owner, and nothing writes to it.
- **Limits protect the shared identity.** Each account gets 30 tracker requests a minute and 5 link attempts in 10 minutes. A Google error keeps only its reason code, never its body.
- **The offline copy is opt-in and read-only.** It is kept only on a trusted device, and nothing is queued for later.
- **Sign-out leaves nothing behind.** Logout deletes every saved tracker and any old local colors, then clears the old Firestore cache. A cleanup marker and a new epoch stop other tabs at once. If cleanup is blocked, switching accounts stays locked, and the app refuses to run without the Web Locks API.
- **Errors fail closed.** A wrong header, a broken hierarchy or a repeated Item ID shows a named error, never a partial map, and nothing is written.
- **Dates come from the device.** When no day is open, the app opens the device's local date, and the server stores it as a calendar date in the LifeBuckets tab.
- **The Assistant cannot see the map.** The server sends OpenAI only the last 20 conversation items as plain text, with `store=False`, and audio only for transcription. Nothing is written to disk.
- **No keys for Google; secrets stay on the server.** Sheets and Drive are called as the runtime identity, with no user consent screen and no key file. The OpenAI key exists only in the server process.

**Proposed for Sprint 009, not started.** Close day would first save the day in a History tab of the user's tracker, so the day's colors would be kept in the user's own sheet. An older open day would block opening today, and a closed day would be final (04's [criteria](../04-benchmarks-and-eval-strategy/16-daily-cycle-criteria.md)).

Operational records in `docs/11-operational-reality/` (at commit `5737a9b`) contain the owner's account email and Firebase identifiers. This package does not repeat them.
