# How Sprint 006's criteria are checked

This page is for whoever builds or reviews Sprint 006. It turns each [Sprint 006 criterion](11-sprint-006-drive-criteria.md) into a method and an observation. Every method here except the hosted record runs locally, with no live Google service and nothing that costs money.
**Status.** Proposed by ASFG-04 on 30 November 2026 for the stored-token design Pablo chose. Nothing here has been built or run. The methods follow existing patterns: *code shows* `SimulatedProvider` in `server/provider.py` and the owner-gate and deployment tests in `server/tests/test_hosted.py`.

```mermaid
flowchart LR
    canary["Canary values from<br/>simulated Google: client secret,<br/>refresh token, Picker token,<br/>file name"]
    canary --> b["Built app and<br/>browser storage, cookies"]
    canary --> r["Responses, addresses<br/>and logs"]
    canary --> c["Assistant provider<br/>input"]
    b & r & c --> v{"Any canary outside<br/>its allowed place?"}
    v -->|yes| fail["Fails AC07,<br/>AC12 or AC13"]
    v -->|no| pass["Holds locally"]
    classDef bad fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    class fail bad
    class pass ok
```

*Figure: The leak scan. Each fake value has one allowed place, and finding it anywhere else fails the check.*

## Allowed places for each canary

- **Client secret:** the server's configuration only.
- **Refresh token:** the token store only, and only while the owner is connected.
- **Picker token:** the one handoff response, which must be marked `no-store`, and calls to the simulated Picker. Never the refresh-token canary.
- **File name:** Drive responses to the owner and the Drive page. Never browser storage, Cache Storage or the Assistant provider's input.

## Python tests with simulated Google

Simulated Google records each consent address with its scopes, each token exchange, refresh and revocation, and each Drive request with its method and resource.
- **AC02:** the consent asks for exactly `drive.file`. A grant that comes back with any other scope, apart from Google's sign-in scopes, is refused, and nothing is stored.
- **AC03:** an approved file returns only its name, type and modified time. Another file, or a pasted link, is refused with no Drive call recorded, and no content download or export is ever recorded.
- **AC04:** with no token, an invalid token or another account, every endpoint, including the handoff, answers 401, 401 or 403 with no Google call. A missing, reused, expired or foreign state value is refused, and nothing is stored.
- **AC05 and AC06:** disconnect records a revocation and empties the token store and the approvals. A failed revocation still empties them. A simulated revoked or expired grant gives a reconnect answer and empties them too.
- **AC07 and AC08:** production refuses the simulated Google or a missing secret before creating clients. Any write or Sheets call fails the test. AC11: the deployment test accepts the named branch and checks that `--set-secrets` binds every secret.
- **AC12 and AC13:**
  - After a read, a chat turn sends no file-name canary to the simulated chat provider.
  - An expired access token is refreshed with no new consent.
  - A new app instance using the same store is still connected, with its approvals.

## One browser journey with a simulated Picker

Google's Picker and token scripts are routed to a stand-in that records the requested scope and returns canaries.
1. The journey signs in, loads the map and uses the Assistant. It sees no `/api/drive` call, no Google token request and no Picker.
2. It connects, picks a file, reads it, and is refused when it pastes another file's link.
3. It disconnects, then repeats with a simulated revocation.
4. It compares map data and local colors before and after, and runs the storage and cookie scan.

## Hosted evidence protocol (AC10)

Preconditions: Pablo has approved the Google setup (B5) and the deployment (B9), and the deployed commit passed AC09. Agent runs never count.
Pablo follows SC-08 and then SC-09 flows A and B, in the order AC10 lists them. A server log entry naming a token refresh, with no token value, shows that the read an hour later used the stored token. *Unverified:* Google's access tokens usually last an hour. In Google's Testing status, the grant ends after 7 days, so the record must be made within that window. Removal at Google "might take some time" to apply, so the record notes the delay before the reconnect state.
The record contains no email address, token or file content. The hosted build and storage are also searched for Google credential patterns, which are *inferred and unchecked*: `GOCSPX-`, `ya29.` and `1//`. The Picker's API key is public by design and must be restricted under B5. 11 Operations keeps the record.
