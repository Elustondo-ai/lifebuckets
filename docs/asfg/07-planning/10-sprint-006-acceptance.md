# Sprint 006 acceptance: draft criteria for 04 to adopt

Starting a sprint needs observable acceptance criteria, and no stage has written any for Google Drive yet.
04 Benchmarks owns them. Its rule: "Write the criteria here when the decision is made, before the work is planned, so that Planning can copy them word for word into the story's acceptance." ([deferred evaluations](../04-benchmarks-and-eval-strategy/07-deferred-evaluations.md))
Until 04 does, Planning offers these drafts, each traced to its source. They are proposals: 04 adopts, revises or replaces them, and the sprint should start with 04's wording.

```mermaid
flowchart TB
    none["Not connected"] -->|"owner chooses Connect<br/>and consents at Google"| conn["Connected"]
    conn -->|"owner approves<br/>a file or folder"| appr["Approved resource:<br/>server reads it,<br/>content shown"]
    conn -->|"read of anything<br/>not approved"| refused["Refused,<br/>no Drive call"]
    conn -->|"owner disconnects"| gone["Credential deleted,<br/>grant revoked"]
    conn -->|"revoked at Google"| re["Reconnect needed"]
    gone -.->|"back to start"| none
    re -.->|"back to start"| none
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef block fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    class appr ok
    class refused block
```

*Figure: The connection lifecycle the criteria test. Every arrow is an observable transition.*

## Draft criteria

| ID | Draft criterion | Source |
| --- | --- | --- |
| S006-AC01 | Drive access starts only when the signed-in owner chooses to connect and completes Google's consent screen; sign-in, page load and the Assistant never trigger a Drive consent or request. | Objective: "connect Google Drive explicitly" |
| S006-AC02 | Consent requests only the scopes 05 records; any broader Drive scope fails the check. | Backlog: "Broad account-wide access is not assumed." |
| S006-AC03 | The server returns content or metadata only for resources the owner approved, and refuses any other resource before calling Drive. | Objective: "read only the resources the owner approves" |
| S006-AC04 | Drive endpoints answer 401 without a valid sign-in and 403 for any account other than the owner, before any Google call. | Sprint 004 precedent: "Missing/invalid tokens and cross-owner thread requests are rejected server-side." |
| S006-AC05 | After the owner disconnects, the server deletes its stored credential, revokes the grant at Google, shows "not connected", and refuses reads until a new explicit connect. | Backlog: "disconnect behavior" |
| S006-AC06 | If the owner revokes access in their Google account, the next read shows a clear reconnect state and no stale content. | Lead's coverage list: revoke behavior |
| S006-AC07 | The OAuth client secret and owner tokens stay on the server: none appears in bundles, browser storage, responses or logs. The secret is bound through Secret Manager, and local and test runs use a simulated Google provider. | Sprint 004 precedent: "No permanent secret appears in bundles, browser storage, responses or logs." |
| S006-AC08 | No Drive or Sheets write occurs; life map data and local colors are unchanged; Sheets sync stays in Sprint 007. | Pablo: "Google Sheets synchronization is planned separately for Sprint 007." |
| S006-AC09 | The existing typecheck, build, unit, rules, browser and Python suites pass, including map and Assistant journeys. | The project's established regression gate |
| S006-AC10 | On the hosted app, Pablo connects, approves one resource, sees it read, sees another refused, disconnects and sees access stop. The record names the build and revision, date, device and browser. | Backlog: "hosted acceptance evidence" |

Backlog quotes come from the candidate's definition in [04 Product Backlog](04-product-backlog.md). Sprint 004 quotes are from `docs/07-planning/sprints/sprint-004-chatkit-poc/01-sprint-plan.md`.
Local agent tests never count as hosted acceptance. AC10 needs a separately authorized production deployment.
