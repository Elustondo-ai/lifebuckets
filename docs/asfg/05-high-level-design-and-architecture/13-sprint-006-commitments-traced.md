# Sprint 006 commitments traced to the design

This page maps each of the twelve commitment IDs in the [SPRINT-006 alignment brief](../07-planning/13-sprint-006-alignment-brief.md) to the part of the design that delivers it, and to something 04 can observe. It was revised on 30 November 2026 for Pablo's choices.
The mechanisms are on the [design](11-sprint-006-drive-design.md) and [flow](12-sprint-006-oauth-and-revocation.md) pages. The observations follow [04's methods](../04-benchmarks-and-eval-strategy/12-sprint-006-evidence-methods.md), and 04 owns the criteria.

```mermaid
flowchart LR
    req["Request with<br/>ID token"] --> own["Owner check<br/>401 or 403"]
    own --> list["Picked list,<br/>for reads"]
    list --> g["Google, drive.file:<br/>only picked files"]
    cb["Google's redirect"] --> st["Callback state:<br/>live, single use"] --> g
    own --> tok["Picker token:<br/>short-lived, memory only"]
    classDef gate fill:#fef3c7,stroke:#b45309,color:#1f2937
    class own,list,st gate
```

*Figure: Where a request can be stopped. The amber checks run before any Google call, and Google then limits the server's token to the files the owner picked.*

| ID | Delivered by | What 04 could observe |
| --- | --- | --- |
| S006-CONNECT | Only `POST /api/drive/connect` builds a consent address; page load, sign-in and the Assistant never call `/api/drive` | No Drive or Google request before Connect |
| S006-MINIMUM-SCOPE | One fixed scope, `drive.file`; the callback refuses any other granted scope | The consent address and the scope check, in simulated-Google tests |
| S006-APPROVED-ONLY | The picked list is checked before any Drive call, including a read by link; Google also enforces per-file access | Simulated Google receives no call for an unpicked ID |
| S006-OWNER-ONLY | The shared owner check on every browser call, including `picker-token`; a single-use `state` at the callback | 401, 403 and bad-state refusals, with no Google call |
| S006-DISCONNECT | Revoke the refresh token, then destroy the stored grant and picked list | Revocation recorded; no secret version left; "not connected" |
| S006-REVOKE | A refresh answering `invalid_grant` clears the grant and the list | Reconnect state, from a read or from the Picker |
| S006-SECRETS | Client secret and refresh token only on the server and in Secret Manager; the only browser token is the Picker's | Leak scan: refresh-token and secret canaries absent everywhere |
| S006-READ-ONLY | The server calls only `files.get` for metadata; no Firestore client | No write or Sheets call; map data and colors unchanged |
| S006-REGRESSION | The chat code paths stay as they are | The existing suites, including the taxonomy fix |
| S006-HOSTED | The real OAuth client, Picker key and grant secret in production | Pablo's hosted record, after B5 and B9 |
| S006-RELEASE-BRANCH | `deploy.py` accepts the named Sprint 006 branch | 04's AC11 test |
| S006-COMPANIONS | A companion for each changed source file | Review check |

## Fit with 04's revised criteria

04's [final criteria](../04-benchmarks-and-eval-strategy/11-sprint-006-drive-criteria.md) (SHA-256 starts `1b6860bbecef`) match this design; no criterion needs to change for it.
- **AC02** asks for `drive.file` alone, both for the connection and for the Picker. The callback's scope check delivers this, and the Picker token is refreshed from that same grant.
- **AC03, AC05 and AC06** cover files only, metadata only, and approvals deleted on disconnect or when Google ends access. These are the picked list, `files.get`, and the `invalid_grant` handling.
- **AC04 and AC07** describe the Picker token handoff as one owner-only, `no-store` response. That is `POST /api/drive/picker-token`.
- **AC12** keeps file details off the device and away from the Assistant. The Drive module has no path to the chat code.
- **AC13**: "the server-side store 05 records" is the Secret Manager grant secret described on [page 12](12-sprint-006-oauth-and-revocation.md).
