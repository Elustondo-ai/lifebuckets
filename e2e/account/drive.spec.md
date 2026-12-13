# Connect Google Drive and Disconnect Google

[Source: drive.spec.ts](drive.spec.ts) checks GUI pages 28 and 32 and the UI model's DC-39, DC-40, DC-54, DC-58 and DC-59 (page 21), for S012-AC03, AC04 and AC19. Consent goes through the server's local stand-in for Google's page (`/api/drive/simulated/consent`), so no live Google call is made.

```mermaid
flowchart LR
    l["Local mode"] -->|"Connect Google Drive"| c["Consent stand-in"] --> f["Folder browser"]
    f -->|"empty folder"| new["One tracker and History made"]
    f -->|"trackers found"| ch["choose-tracker"]
    ch -->|"Use this tracker, name"| linked["linked"]
    new --> linked
    linked -->|"Disconnect Google"| ap["Google Drive needs approval"] -->|"Reconnect Google"| linked
```

| Test | Shows |
| --- | --- |
| DC-59 and DC-39 | An empty folder gets one Sheet named LifeBuckets and one History folder; the member is `linked`; after a reload the open day is the one made locally, and the local notice is gone. |
| DC-59 | A folder holding two tracker-shaped Sheets lists both by name and changes nothing until one is tapped; then the member is linked to that one and no Sheet is made. |
| DC-40 | Not now leaves the account local with no file. |
| DC-58 | An account off the allowlist registers and works locally; the local notice has no Connect button and the menu's entry is disabled; no file exists. |
| DC-54 | Disconnect Google keeps the membership and its IDs, marks it disconnected and shows the status line; after a reload "Google Drive needs approval" offers Reconnect Google, which resumes the same tracker. |

Setup helpers in [seed.mjs](../../scripts/fixtures/seed.md): `addFolder` and `addTracker` place folders and starter-shaped Sheets in an account's simulated My Drive; `driveReport` reads the simulated Drive.
