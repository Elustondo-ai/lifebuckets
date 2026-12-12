# Closing an account

[Source: account.ts](account.ts) holds Close account's data side (UI model page 19, 05's page 25). It builds the local-only member's download in the browser, with no library and no server call. It also makes the two server steps, start and confirm. client.ts deletes the browser copy only after the server confirms.

```mermaid
flowchart LR
    t["tracker + snapshots"] --> w["trackerWorkbook:<br/>Daily · LifeBuckets · History"] --> x["xlsx: SpreadsheetML"] --> z["zip: stored, CRC-32"] --> f["LifeBuckets-YYYY-MM-DD.xlsx"]
    s["startClose → challenge"] --> c["confirmClose(challenge, CLOSE)"]
```

*Figure: The download needs no npm dependency; the close needs a recent sign-in and its challenge.*

| Name | Contract |
| --- | --- |
| `crc32`, `zip(files)` | A stored ZIP with UTF-8 names and a fixed date, so the same tracker gives the same bytes. |
| `xlsx(sheets)` | An `.xlsx` with inline strings, numbers as numbers and one minimal style. |
| `trackerWorkbook(tracker, snapshots, base?)` | Daily and LifeBuckets as `trackerToSheets` lays them out with the kept cells, the same rows setup sends, and History. History has one row per Daily row per day, with its reflection as Note and its outcome, then the check-in row. |
| `startClose(call)` | `POST /api/account/close/start {}` answers `{challenge, expiresIn}` (300 s); `recent_sign_in_needed` passed on. |
| `confirmClose(call, challenge, text)` | `{challenge, text: "CLOSE"}` answers `{closed, revoked, hadGrant, sharedTracker}`; a 200 without `closed: true` is not taken as closed. `challenge_invalid`, `confirmation_invalid`, `challenge_expired` and `revoke_failed` (nothing deleted; same challenge) are passed on as `CloseError` codes. |

Tests: [account.test.md](account.test.md).
