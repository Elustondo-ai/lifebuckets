# SPRINT-012 Drive proof: what Google's documentation settles

On 11 December 2026 Pablo asked, through 00, to answer the proof's open checks from Google's documentation instead of by trial and error. So far Pablo has run P0 to P2 as account A on [page 13's](13-sprint-012-drive-proof-plan.md) proof page. P2 ran twice, so the folder holds two proof Sheets and two History folders, all owned by A. The run stopped before P3, and nothing has been recorded as a result.
ASFG-06 read Google's pages on 11 December and ran nothing against Google. Answers are paraphrased with their sources, and one short quote is kept.

```mermaid
flowchart LR
    subgraph docs["Settled by Google's documentation"]
        direction TB
        d1["A Picker pick grants<br/>drive.file access (P4)"] ~~~ d2["files.copy and the Sheets API<br/>accept drive.file (P3)"] ~~~ d3["No share at all:<br/>404 notFound (P5)"] ~~~ d4["Refresh tokens: 7 days only<br/>in Testing; 100 per client"]
    end
    subgraph run["Still needs a real run"]
        direction TB
        r1["The copy keeps tabs,<br/>formulas, formats (P3)"] ~~~ r2["Access lasts with<br/>a new token (P4)"] ~~~ r3["Shared but not picked:<br/>403 expected (P5)"] ~~~ r4["A picked folder: its files<br/>and later ones (P6)"]
    end
    docs --> run
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef wait fill:#fef3c7,stroke:#b45309,color:#1f2937
    class d1,d2,d3,d4 ok
    class r1,r2,r3,r4 wait
```

*Figure: Green is settled by Google's pages. Amber is what they leave open, which only the proof page can show.*

## Answers

| Check | What the documentation says | Source | Verdict |
| --- | --- | --- | --- |
| P3 access | `files.copy` lists `drive.file` among its accepted scopes, and so does the Sheets API, including `spreadsheets.get`. Neither page says what access the source file and the destination folder need. Under `drive.file`'s wording, a picked source and a folder the app created are both in reach (*inferred*) | [files.copy](https://developers.google.com/workspace/drive/api/reference/rest/v3/files/copy), "Authorization scopes"; [Sheets scopes](https://developers.google.com/workspace/sheets/api/scopes) | Scopes settled by docs; access unclear |
| P3 fidelity | The method describes itself only as making a copy, with optional updates. No page says whether a native Sheet keeps every tab, formula and format | [files.copy](https://developers.google.com/workspace/drive/api/reference/rest/v3/files/copy) | Unclear |
| P4 grant | Files the user shares with the app through the Google Picker are one of the cases `drive.file` covers | [Choose Drive API scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth), "Non-sensitive scopes" | Settled by docs |
| P4 lasting | No page says how long a pick lasts. The error guide treats the app as being on the file's ACL and points to `files.get`'s `isAppAuthorized` field, which suggests the grant belongs to the app and the file, not to one token (*inferred*) | [Resolve errors](https://developers.google.com/workspace/drive/api/guides/handle-errors), "appNotAuthorizedToFile" | Unclear |
| P5, no share | A user without read access gets 404 `notFound` | [Resolve errors](https://developers.google.com/workspace/drive/api/guides/handle-errors), "404 errors" | Settled by docs |
| P5, shared but not picked | 403 `appNotAuthorizedToFile`: "This error occurs when your app isn't on the ACL for the file." The fix it gives is to open the Picker | Same page | Unclear: 403 expected |
| P6 folder | `setSelectFolderEnabled` only lets the user pick a folder. No page says what a folder pick grants, for existing files or later ones | [DocsView](https://developers.google.com/workspace/drive/picker/reference/picker.docsview) | Unclear |
| P6 changes | Drive's release notes for 2024 to 2026 have no Picker or `drive.file` entry; the nearest is folders with limited access, 19 February 2025. The Picker's own release-notes address returns 404. The Workspace notes add a Chat card "Drive picker" on 7 December 2026, which is not Drive access. Part of that page, from late 2025 to October 2026, was not read word for word | [Drive release notes](https://developers.google.com/workspace/drive/release-notes); [Workspace release notes](https://developers.google.com/workspace/release-notes) | No change found |
| Refresh tokens | An External app in Testing gets tokens that expire in 7 days; apps asking only for basic identity scopes are exempt. A token also stops when the user revokes, after six months unused, past the live-token limits, when time-based access ends, or under an admin's restriction. The limit is 100 per Google account per OAuth client, and the oldest is dropped silently. The dev app is In production, so the 7-day rule doesn't apply (*inferred*: the page states it only for Testing) | [Using OAuth 2.0](https://developers.google.com/identity/protocols/oauth2), "Refresh token expiration" | Settled by docs, apart from that inference |

## What still needs the real run

The documentation does not show P3's fidelity, P4's lasting access, P5's shared-but-not-picked case or P6, so the proof page is still needed for those. It could also collect three extras cheaply:
- **P4 again with a new token:** re-read the picked tracker after connecting as A again, without revoking.
- **P5's shared case:** as B, open "Shared to B" by its address before picking it.
- **`isAppAuthorized`:** record it in P4 and P6.
Adding these changes the proof page, which needs 00's go-ahead first.

Proposed by ASFG-06; no person has reviewed it. The duplicate proof items from P2 can go in the cleanup.
