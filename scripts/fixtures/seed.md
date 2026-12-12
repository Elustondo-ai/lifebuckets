# Fixture seeding

[Source: seed.mjs](seed.mjs) prepares synthetic data for local review and the browser suites, against the emulators and the simulated tracker only.

```mermaid
flowchart LR
    s["seed()"] --> auth["Auth emulator:<br/>owner, other, fresh, unverified, matrix"]
    s --> links["Firestore emulator, lifebuckets-links:<br/>owner, other, matrix linked"]
    r["resetTracker()"] --> sim["Python /api/tracker/simulated:<br/>reset, taxonomy Daily tab for owner and other"]
    l["resetLinks(), server running"] --> drive["Python /api/drive/simulated:<br/>reset, allowlist, members"]
    t["taxonomy.json<br/>docs/08-low-level-design/"] --> r
```

*Figure: Accounts and links go to the emulators; spreadsheets go to the Python server's simulation.*

## Exports

| Name | Contract |
| --- | --- |
| `assertLocal(env)` | Throws unless the project is `demo-lifebuckets` and both emulators are on loopback. |
| `seed()` | Creates or updates the accounts with the password `password` (Pablo's choice, 4 December 2026: easy to remember; the accounts exist only in the local emulator); every email is verified except `unverified`. `other` gets the display name "Zoë Example" (`DISPLAY_NAMES`), so its avatar shows Z; the others have none and show their email's initial. Then `resetLinks()`. |
| `resetLinks({folder=true})` | Replaces every link record with those of `owner`, `other` and `matrix`. When the Python server is running, as in every spec's `beforeEach`, it first empties the simulated Drive and the membership collections, puts `fresh` on the allowlist, and makes each linked account a member (SPRINT-012): by default one that took the real folder step (simulated consent, then setup), so its tracker stays where it is as D3's exception and Close day copies it into History; with `{folder:false}`, a member linked before folders, whose next close answers `folder_needed`. `seed()` runs before the server, so it writes the links only. The browser reads each member's `regId` from `GET /api/registration`. |
| `resetLinks({members})` | `members` names which linked accounts become members (default all three); the others keep their link with no membership, so they can register into local mode. |
| `migratedWithoutLink(name)` | Makes the account a member linked before folders and then removes its link, so its tracker read answers `not_linked` and the page offers Link your tracker, the one path left for pasting a sheet's link. |
| `addFolder(name, folder, parent?)`, `addTracker(name, title, parent)` | Put a folder, or a Sheet made from the starter, in the account's simulated My Drive; each returns the new ID. |
| `member(uid)`, `linksDoc(path)` | Read a document of the emulator's `lifebuckets-links` database, such as `members/fresh`, or null. Read-only. |
| `allowlist(emails)`, `setDriveFailure(fail)`, `driveReport()` | The simulated Drive's allowlist, its failures (`invalid_grant`, `revoke_refused`, `create_refused`, `copy_refused`, `copy_differs`; `[]` clears them), and a read of its files and calls that changes nothing. |
| `trackerTabs()` | A Daily tab from the taxonomy: 7 categories and 49 buckets, sub-buckets `A1a` and `A1b` (the canary row `Canary-Row-7f3a`), a blank row, an unknown value in `B9`, and Current Focus on A1 and C8. |
| `resetTracker()`, `setTabs`, `setOwner`, `setFailure`, `report` | Thin calls to the test-only simulated routes. |
| `sheetId(name)`, `sheetLink(name)`, `CANARY_ROW`, `CANARY_TOKEN`, `HEADER`, `DRIVE`, `INVITED` | Shared fixture names. |

## The taxonomy path fix

It reads `docs/08-low-level-design/taxonomy.json`, where the file is, instead of the missing `docs/08-specifications-as-code/taxonomy.json`, and checks for 7 categories and 49 luckets. Running `node scripts/fixtures/seed.mjs` directly seeds the emulators; it exits 1 with a message if they are not local.
