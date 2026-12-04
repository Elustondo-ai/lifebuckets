# Sprint 006 scenarios: AC01 to AC06

Testable scenarios for the first six [Sprint 006 criteria](../04-benchmarks-and-eval-strategy/11-sprint-006-drive-criteria.md), following 04's [evidence methods](../04-benchmarks-and-eval-strategy/12-sprint-006-evidence-methods.md). AC07 to AC13 continue on [page 21](21-sprint-006-scenarios-ac07-ac13.md).
Each scenario names its check: **Py** is a Python test in `server/tests/` with simulated Google; **Web** is the browser journey in `e2e/drive/` with the Picker stand-in. File names refer to [page 17](17-drive-simulated-google-and-settings.md#simulated-google).

```mermaid
flowchart LR
    py["Py: server tests,<br/>simulated Google"] --> a["AC01–AC06<br/>every scenario"]
    web["Web: one journey,<br/>Picker stand-in"] --> b["AC01, AC03,<br/>AC05, AC06"]
    a & b --> out["No live Google,<br/>nothing paid"]
    classDef auto fill:#dcfce7,stroke:#15803d,color:#1f2937
    class py,web auto
```

*Figure: How these scenarios are checked. Both checks run locally against simulated Google.*

| ID | AC | Given, when, then | Check |
| --- | --- | --- | --- |
| D01 | AC01 | Signed in, the map loads and the Assistant replies: no request reaches `/api/drive`, `accounts.google.com`, `oauth2.googleapis.com`, `apis.google.com` or `www.googleapis.com` | Web |
| D02 | AC01 | Opening `/drive` while not connected makes one `GET /api/drive` and no Google request until Connect | Web |
| D03 | AC01 | Status and connect make no Google call, and only connect creates a state | Py |
| D04 | AC01 | The owner cancels at Google: nothing is stored and status reads `not_connected` | Py |
| D05 | AC02 | The consent parameters are exactly those on page 13: `drive.file` alone, offline access, the consent prompt | Py |
| D06 | AC02 | A grant of `drive.file` with `openid`, `email` and `profile`, short or full form, is stored | Py |
| D07 | AC02 | A grant with any other scope: 403 `refused`, the received token is revoked and the store stays empty | Py |
| D08 | AC02 | A grant without a refresh token, or without `drive.file`: nothing is stored | Py |
| D09 | AC03 | `sim-file-1` picked: status lists it, and a read returns only ID, name, type, modified time and `readAt`. One `files.get` is recorded with those fields, and no download or export | Py, Web |
| D10 | AC03 | Reading `sim-file-2` by ID or by pasted link: 403 `not_picked`, with no Google call recorded | Py, Web |
| D11 | AC03 | Picking `sim-folder-1`: 422 `folder_refused`, list unchanged | Py |
| D12 | AC03 | Picking an ID that Google refuses: 422 `not_accessible`, list unchanged | Py |
| D13 | AC03 | Each accepted link form yields its ID; any other address gets 400 `invalid_link` | Py |
| D14 | AC04 | The six browser-called endpoints and the simulation switch, with no token, a bad token or another account, answer 401, 401 and 403. No Google call is recorded and the store is unchanged | Py |
| D15 | AC04 | A callback with a missing, unknown, expired or used state, or one issued before a restart: 400, no exchange, nothing stored | Py |
| D16 | AC04 | The first callback spends the state, even when it fails | Py |
| D17 | AC05 | Disconnect records a revocation, empties the store and makes status read `not_connected`. Afterwards, reads by ID or link and picker-token answer 409 `not_connected` | Py, Web |
| D18 | AC05 | The revocation fails or times out: the store is still emptied and the answer is `unconfirmed`. The page shows "Google did not confirm…" | Py, Web |
| D19 | AC05 | Deleting the grant fails: 503 `store_unavailable`; the next disconnect deletes it | Py |
| D20 | AC06 | The grant has ended, with or without a cached server token: the next read answers 409 `reconnect_needed` with no file details, and the store is emptied. The page clears the list and the earlier result and offers Connect | Py, Web |
| D21 | AC06 | The same happens through picker-token, and the Picker does not open | Py, Web |
| D22 | AC06 | Afterwards status reads `not_connected`, and a new connection starts with an empty list | Py |

D05 to D13 depend on the spike's P2, and D12 also on P3 ([overview](11-sprint-006-drive-specs.md#if-the-spike-fails)).
