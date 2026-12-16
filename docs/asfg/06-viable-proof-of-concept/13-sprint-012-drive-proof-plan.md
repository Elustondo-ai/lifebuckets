# SPRINT-012 Drive proof: hypothesis, method and thresholds

On 11 December 2026 Pablo approved SPRINT-012's scope on one condition: a Drive proof must pass before the start ([07's page 40](../07-planning/40-sprint-012-decisions-and-scope.md), D2). LifeBuckets would use user OAuth with `drive.file`, a folder picker, and files the user owns in their own My Drive. 07's [page 42](../07-planning/42-sprint-012-owner-questions.md) asks 06 for that proof.
This page is ASFG-06's plan for it; the setup, accounts and approvals are on [page 14](14-sprint-012-drive-proof-setup.md). Nothing has been created or run. Sources read, uncommitted: pages 40 (`092a51f0bcfb`), 41 (`f66947ea49f9`) and 42 (`3243cf45f587`).

## Hypothesis

With only `drive.file`, an app in the dev project can do four things. It can work in a My Drive folder the user picks, and create a Sheet and a History subfolder there that the user owns. It can read a tracker the user picks and copy it natively into History, keeping its tabs, formatting and formulas. And a second Google account reaches none of it.

```mermaid
sequenceDiagram
    participant A as Account A, local page
    participant G as Google
    participant B as Account B
    A->>G: consent to drive.file only (P0)
    A->>G: pick a My Drive folder (P1)
    A->>G: create a Sheet and History (P2)
    A->>G: pick the proof tracker (P4)
    A->>G: copy it into History (P3)
    A->>G: list the folder (P6)
    B->>G: open A's four items (P5)
    G-->>B: not found
```

*Figure: One session of about an hour, in Pablo's browser, on `http://localhost:8765`, with the dev project's OAuth client. The token stays in the page's memory.*

## Method and thresholds

The page uses Google's browser token flow, so it needs no server and no client secret. Every call is a Drive or Sheets REST call made with that token.

| Check | Passes when | If it fails |
| --- | --- | --- |
| P0 Consent | Google asks only about "the specific Google Drive files you use with this app", and the granted scope is exactly `drive.file` | Stop: cancel, take a screenshot, back to 05 |
| P1 Folder picked | The Picker returns one folder, and `files.get` shows a folder with `ownedByMe` true and no shared drive. A folder in "Shared with me" is refused | 05 revisits the picker settings |
| P2 Created and owned | A Sheet and a `History` folder created with the picked folder as parent both show `ownedByMe` true and that parent | D2 fails as designed: back to 05 and Pablo |
| P3 Native copy | `files.copy` puts a copy in History with `ownedByMe` true. After a 10-second wait for recalculation, the copy has the same tab names in the same order and the same formula in every formula cell. It has the same value in every non-volatile cell, the same conditional-format count per tab, and the same formats in a 20-row sample. Differences are listed by cell | Formats or formulas lost: back to 05, because D2's "verified copy" needs another method |
| P4 Existing tracker | After picking the proof tracker, `files.get` and `spreadsheets.get` answer 200 with `drive.file` alone | Back to 05: a broader scope is Pablo's decision |
| P5 Second identity | Account B gets 404 or 403 on A's folder, Sheet, History and copy, and no content shows. Optionally, a dummy sheet A shares with B shows `ownedByMe` false when B picks it, so LifeBuckets' owner rule can refuse it | Any 200 for B: stop at once, revoke, back to 05 |
| P6 Files added later | After P2, Pablo adds a blank Google Doc, "Added later", to the folder by hand in Drive. It does not appear when the page lists the folder, and opening it by its ID answers 404 or 403. The ID is pasted from its address and not recorded. 08's GUI specs and 02's answer in page 42 rely on this | The app reaches it: record it and go back to 05, 08 and 02, because a picked folder would then grant more than the files LifeBuckets created or the user picked |

## Stop at once if

- The consent asks for more than `drive.file`, or a token or file content appears in the console, the address bar or a log.
- A call would write anywhere other than the picked folder, or would open anything in A's Drive beyond that folder, the items the page creates and the tracker picked for P4. It must not touch Pablo's dev tracker or production either. Since 11 December, A is Pablo's own account.
- A step needs a change Pablo did not approve, or two hours pass. The run is then recorded as inconclusive.

Every session ends by revoking both grants and closing the page. Proposed by ASFG-06; no person has reviewed it. Pablo approved the setup on 11 December 2026, as 00 relays. On 12 December Pablo stopped the proof after P0 to P2 passed, and the rest of it was not run; see [page 15](15-sprint-012-drive-proof-steps.md) and [page 16](16-sprint-012-drive-proof-docs-research.md).
