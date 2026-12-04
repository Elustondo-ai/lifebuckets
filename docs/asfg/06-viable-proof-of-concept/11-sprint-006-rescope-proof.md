# Sprint 006 rescope: the hosted walk-through is the proof

In the rescoped Sprint 006, any signed-in Google user links their own tracker spreadsheet as their life map's source. They share it with the server's Cloud Run service account and paste its link. The server checks that they own it and stores the link in Firestore, then reads the sheet and writes single cells through `/api/tracker`. Pablo's "01-PME-LifeBuckets-Tracker" is the first. This page records ASFG-06's proof decision of 30 November 2026, updated that day for self-serve linking, from the design 00 Governance relayed. Code was read at commit `c64efe1`. Nothing has been run.

## Decision: no separate spike

Pablo said, as 00 relayed: "Use the hosted Sheets flow to verify consent and access as part of the feature." ASFG-06 agrees. In the Drive design on [page 07](07-sprint-006-poc-decision.md), a failed check would have thrown away Picker code. Here it changes only how the server gets its credential or checks ownership, and the parser, the endpoints and the map stay. A service account has no consent screen: the user's share of the sheet is the consent.
The [Drive spike](08-sprint-006-spike-plan.md) never ran and is superseded. Pablo may delete `~/lifebuckets-drive-spike-006`. Anything he made from its [setup](09-sprint-006-spike-setup.md), such as the OAuth client and the Picker key, can be cleaned up.

```mermaid
flowchart TB
    pre["1 Before release: APIs on,<br/>Firestore grant, share"] --> link["2 Pablo links<br/>his tracker (U5, U6)"]
    link --> read["3 The hosted map<br/>loads (U1, U2, U4)"]
    read --> write["4 One write, restored;<br/>stale write: 409 (U1, U3)"]
    write --> second["5 Second account: own copy,<br/>Pablo's refused (U5, U6)"]
    second --> ok["The design stands"]
    link -->|"no owner"| back["Back to 05"]
    read -->|"403, 404"| back
    read -->|"map differs"| fix["08 fixes the parser"]
    write -->|"wrong cell, 429, slow"| back
    second -->|"accepted"| back
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef bad fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    class ok ok
    class back bad
```

*Figure: The five walk-through steps below. Linking and reading come before any write, so a failed access or ownership check stops the walk-through before anything in a sheet changes. Red sends the design back to 05; "no owner" means the owner's address is missing or is not the user's.*

## Residual uncertainties

| | Uncertainty | Passes when | Back to 05 when |
| --- | --- | --- | --- |
| U1 | A sheet owned by a consumer Gmail account, once shared as Editor with `lifebuckets-chat@lifebuckets-bd43d.iam.gserviceaccount.com`, can be read and written by that service account. Cloud Run runs as it (`--service-account` in `scripts/chatkit/deploy.py`, *code shows*) | The first load answers 200 with the Daily tab's values, and a changed status appears in that one cell of the sheet | Google still answers 403 or 404 after the user confirms the share |
| U2 | Application Default Credentials on Cloud Run work with the Sheets scope and the Drive scope `files.get` needs, once both APIs are enabled in `lifebuckets-bd43d`. `deploy.py` enables neither today (*code shows*) | Linking and the first load, with no 403 from Google | The 403 remains after the APIs are on and the scopes requested |
| U3 | Sheets quotas and latency are acceptable for a few users | No 429 during the walk-through. A warm load and a write each finish within 3 seconds, and the first load after idle within 10 (06's proposal; 04 may change it) | Quota errors or slower responses in ordinary use |
| U4 | The Daily tab's layout (A1:M85: categories, buckets, sub-buckets, statuses -2 to 1) parses reliably | Every nonblank row is mapped or reported as skipped with its row number, and no status other than -2 to 1 or blank is accepted. Pablo finds every category and five statuses the same on the map as in the sheet | Only if the layout itself is ambiguous (with Pablo); a parser fault goes to 08 |
| U5 | `files.get` with `fields=owners(emailAddress)` shows the service account the owner's address for a consumer-Gmail sheet shared with it. Drive may leave addresses out in some contexts (00's brief, not re-checked) | Pablo's link is accepted because the owner's address equals the email his sign-in verified. The second account's copy is accepted, and Pablo's link is refused for it | The address is missing, so the check fails closed: 05 picks a fallback (`sharingUser`, `permissions.list`, or a code the user puts in the sheet). At once if a non-owner's link is accepted |
| U6 | The server stores each link in Firestore under a new grant for the runtime identity, which 05 confirms. Today the server does not use Firestore, and `deploy.py` grants that identity only its secret (*code shows*) | A link survives a reload and the next cold start, and each account reaches only its own | The write needs a broader role than 05 named, or one account reaches another's link or map |

## The walk-through

1. **Before release.** Pablo approves turning on the Sheets and Drive APIs and 05's Firestore grant. He shares his tracker as Editor with that one identity, not with "anyone with the link". 11 confirms these without changing anything.
2. **Link.** Pablo pastes his link. The server finds him as the owner and stores the link. If it is refused, stop.
3. **Read.** The hosted map loads, which covers U1's read, U2, U4 and the first timings. If it fails, stop; nothing has been written.
4. **Write.** He changes one status, checks that cell in the sheet, and changes it back. Next he edits the cell in the sheet, changes it from the map without reloading, and sees 409 with nothing written (04's criterion). Then he restores the cell.
5. **Second account.** Another Google account shares and links its own copy of the tracker, which may hold dummy values, and sees its own map. Pasting Pablo's link is refused, and nothing of Pablo's is shown.

## Stop at once if

- A write changes any cell other than its target, or changes the tab's layout. Stop writing; the owner restores the sheet from its version history, and 05 and 08 review.
- A link is accepted for someone who does not own the sheet, or one account sees or changes anything of another's. Back to 05.
- A credential, a link or a sheet's contents appear in the browser console, in an address or in a server log.
- A step needs any Google change beyond the two APIs, the Firestore grant and the shares.
If the walk-through cannot be finished, it is recorded as inconclusive.

## Evidence, authority and handoffs

A result page in this folder records the date and the revision, and for each check the HTTP status and the times. It holds no sheet values, sheet ID, link or email address. Pablo approves the API changes, the grant, the shares and the release; 11 releases it, and Pablo walks through it. ASFG-06 runs nothing.
- **05:** name the Drive scope and the Firestore grant, and the fallbacks if U1, U2 or U5 fails. **11:** add both APIs and the grant to the release setup.
- **07:** Planning's [rescope page](../07-planning/23-sprint-006-rescope.md) still describes a browser-only variant with no server change.

Proposed by ASFG-06; no person has reviewed it. Verdict for stage 06: ALIGNED, provided 04 and 11 carry U1 to U6 into the hosted check.
