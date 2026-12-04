# Sprint 006 tracker: linking and ownership

The server reaches every linked tracker through one runtime identity, so it must never act for the wrong person. This page is for 09 Build and Test. It covers how a user links their own tracker, how ownership is checked on every request, and where links are kept. It adopts 05's [ownership rules and conditions](../05-high-level-design-and-architecture/17-sprint-006-tracker-sheet-design.md) and Pablo's decisions of 1 December 2026. The routes are on [page 23](23-sprint-006-tracker-specs.md).

```mermaid
flowchart TB
    p["Pasted link"] --> i{"Matches the<br/>strict pattern?"}
    i -- no --> r1["400 invalid_link"]
    i -- yes --> o{"A Sheets file with one<br/>owner, the user's email?"}
    o -- no --> r2["422 link_refused,<br/>the same for every reason"]
    o -- yes --> h{"Daily tab, header<br/>and size correct?"}
    h -- no --> r3["422, nothing created"]
    h -- yes --> t["Add the LifeBuckets tab<br/>if it is missing"]
    t --> s["Store the uid and<br/>sheet records together"]
```

*Figure: Nothing in the spreadsheet is read before the owner check passes, and the tab is created only after every check.*

## The ownership check

It runs when a user links a tracker, and again on every later request before any Sheets call.
- The ID token must carry `email_verified` true and the sign-in provider `google.com`. Local runs also accept emulator `password` accounts with a verified email; production does not.
- Drive `files.get` runs with `fields=mimeType,owners(emailAddress)` and `supportsAllDrives=true`. The file must be a Google Sheet (`application/vnd.google-apps.spreadsheet`) with exactly one owner, whose email equals the token's, compared without regard to case. Shared-drive files have no owners, so they are refused.
- If the owner's email is hidden, the fallback is `permissions.list` with `fields=permissions(role,emailAddress)`, which must show role `owner` with that email. Google returns this only when the identity may share the file; otherwise the server refuses. The server never uses `sharingUser`, because it names whoever shared, and editors can share by default.
- **At link,** every ownership failure answers the same `link_refused`, so no one learns which files LifeBuckets can open or who owns them.
- **Later,** a Drive 404 or a different owner deletes both link records and answers 409 `link_ended`. Unsharing, a transfer or an email change therefore ends access. A Drive 429, a 5xx or a timeout answers 502 and keeps the link.

## Linking, step by step

1. Take the ID from the `link` with the strict pattern (page 23). The link itself is never fetched.
2. Run the ownership check.
3. Read the tab titles with `spreadsheets.get` (`fields=sheets.properties.title`). No Daily tab answers `setup_needed`. Otherwise read and check the tracker as on [page 25](25-sprint-006-tracker-data-and-storage.md), including the size cap.
4. If there is no LifeBuckets tab, one `spreadsheets.batchUpdate` adds it (`addSheet`) and writes Open day in A1 (`updateCells`), all or nothing. This is the only structural change the server ever makes to a tracker.
5. One Firestore transaction writes `links/{uid}` as `{"sheetId", "email", "linkedAt"}` and `sheets/{sheetId}` as `{"uid"}`. A sheet record that names another user answers `link_refused`. Re-linking deletes the caller's old sheet record in the same transaction.

A failure before step 4 changes nothing. A failure at step 5 leaves only the new tab, which a retry reuses.

## The link store

- **Its own database.** Links live in a separate named Firestore database, `lifebuckets-links`, never the default one (05's condition 2). Server libraries bypass Security Rules, so a grant on the default database would reach every user's life map. The runtime identity gets `roles/datastore.user` with a condition on that database alone. Pablo approved its small cost.
- **No browser access.** The database's rules, `firestore.links.rules`, deny all browser access, and a rules test proves it. The server uses `firebase-admin`'s Firestore client, already locked, with that database ID.
- **Local and test runs.** Local runs use the Firestore emulator's database of the same name, and Python tests use a `MemoryLinkStore`. Production refuses the memory store, the simulated tracker and simulated Drive (05's condition 3). Other runs refuse real Google.
