# Sprint 002: local color editing

Sprint 002 let the owner change a lucket's colors from a five-color palette (blue, green, white, yellow, red). Edits stay on the device: nothing is written to the server, and the footer counts the changes not yet sent.
This page summarizes the implementer's tests of 11 September 2026.

<img src="images/sprint-002-palette-320.png" width="240" alt="LifeBuckets at 320 pixels wide with a palette dialog titled Condition, Work-Plan listing Blue, Green, White, Yellow and Red, White marked as current, a note that changes are saved locally and server sync is not connected, and a Cancel button. The footer reports two local color changes not sent to the server.">

*Figure: The condition palette at 320 px, captured by the browser test on synthetic data. In Sprint 002 condition was a square and action a circle; Sprint 003 swapped the shapes. Copy of `docs/09-build-and-test/sprint-002-evidence/palette-320.png` at commit `5737a9b`.*

```mermaid
flowchart TB
    pick["Owner picks a color"]
    lock["Web Locks session mutex"]
    store["One versioned local record<br/>pending value, base value,<br/>mutation ID, revision"]
    view["Map shows the local value<br/>over incoming reads"]
    fs["Firestore"]
    pick --> lock --> store --> view
    store -.->|"no write path;<br/>rules deny writes"| fs
    classDef none fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    class fs none
```

*Figure: Where an edit goes. Trusted-device mode keeps the record in localStorage; session-only mode keeps it in memory. A request monitor saw no Firestore writes during palette edits.*

## The run

Tested on an uncommitted tree on base `4d3611a` (not in this repository), hashed in a [source manifest](evidence/sprint-002-source-sha256.txt). Only 3 of those 10 files are identical today.

Results: typecheck passed, 14 unit tests in 3 files, 18 browser tests including 7 new color scenarios, 3 rules tests and `git diff --check`. The raw logs are in `docs/09-build-and-test/sprint-002-evidence/` at commit `5737a9b`.

New browser coverage: all five choices, independent condition and action, keyboard select and cancel with focus return, narrow screens, offline restart, reconnect, concurrent tabs, owner cleanup, session-only lifetime, storage quota failure, missing open day and corrupt local data.

Testing found that focus was lost after Escape; closing the dialog before returning focus fixed it, and the full rerun passed.

## Limits the record states

There is no remote backup: clearing browser storage or confirming sign-out discards unsent changes. How a future sync handles conflicts, retries and acknowledgements is undecided.
Long suspended tabs and combined storage failures were not tested exhaustively. Source: `docs/09-build-and-test/sprint-002-report.md` at commit `5737a9b`.
