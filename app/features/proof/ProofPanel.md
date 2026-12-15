# Proof panel

[Source: ProofPanel.tsx](ProofPanel.tsx) draws the hidden `/proof` page's controls and results for SPRINT-013 phase 1, as 09's brief sets them. It calls the server through [proof.ts](../../data/proof.md) and never asks for or shows a file ID or email; the links typed here are sent once and never shown back.

```text
Drive proof
┌ Status ─────────────────────────────┐  ┌ Steps ───────────────────────────────────────┐
│ First grant  Yes   Second grant  No │  │ [Run aside]  Set aside …     ☐ Set aside      │
│ Root  LB013-root                    │  │ [Run A]      Discovery                       │
│ Items  Existing Doc, Nested, …      │  │ [Run F3]     Ask for the moved file  ☐ Repeat │
│ [Refresh status]                    │  │ [Run C6]     Create, then place  Target ☐ Cut │
└─────────────────────────────────────┘  │ [Run C4b]    Copy … tab by tab ☐ Mismatch C4b │
                                         └──────────────────────────────────────────────┘
[Connect] [Connect a second time]        Folder link [________] Withhold [None▾] Scan limit [_] [Register folder]
Item link [________] Item name [Private Doc▾] [Name item]   [Disconnect first grant] [Disconnect second grant]
Results:  Run 1 · A · pass   { "missing": [], "ownerEmailVisible": false, … }
          Rows: run | at | step | identity | api | item | status | reason | ownedByMe | … | note
```

*Figure: MOCKUP, a text wireframe of the proof panel, not the live app.*

```mermaid
flowchart LR
    s["GET status"] --> v{"404 / 403 / 401?"}
    v -- yes --> b["Only the message<br/>(sign-in: link to the life map)"]
    v -- no --> p["Panel"] --> r["Run, Connect, Disconnect"] --> a["Append run + rows"] --> s
```

*Figure: Each action appends its result, then the status is read again for the items, root and peaks.*

| Part | Contract |
| --- | --- |
| Blocked | Before the first status: 404 "The proof isn’t available here.", 403 "This account can’t use the proof.", 401 or no sign-in "Sign in to use the proof." with Go to life map. Later refusals are an alert, and the runs stay. |
| Status, Peaks | First and second grant, the root name, the item and named-item names; the account's peak Sheets calls and calls a minute. |
| Connect | `proofStart`, then `assign(url)`, a full-page `location.assign`. The outcome from `?proof=` shows in a status line. |
| Register a folder | Folder link, Withhold evidence (None or one of `evidence`), Scan limit; runs `bind`. |
| Name an outside item | Item link and Item name, suggesting Private Doc, LB013-private and T2 Sheet; runs `name`. |
| Steps | A "Run {id}" button per step but bind and name, described by its label. aside sends Set aside; C6 sends Target and Cut after create; C4b and C4c each have "Mismatch {id}", which sends `mismatch` only when ticked, so the copy's check must fail (06's page 24, finding 4); F3 and G1 have "Repeat {id} every 30 s", which stops by itself after 10 minutes. |
| Disconnect | First grant `{}`, second grant `{grant: 2}`. |
| Results | Each action is appended as "Run n · step · verdict" with its other fields as formatted JSON, or its refusal code; every row joins one "Rows" table. Nothing clears earlier runs. |

Manual actions disable the other buttons while they run; repeats don't. Styles are in `proof.css`.
