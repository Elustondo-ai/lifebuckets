# SPRINT-012 verification readiness: deleting and keeping user data

Google asks apps to honor a user's request to delete their data, and to publish help on how to do it ([Workspace](https://developers.google.com/workspace/workspace-api-user-data-developer-policy), "Be respectful"). Close account is LifeBuckets' deletion mechanism ([page 31](31-sprint-012-verifiable-by-design.md) §4). This page checks it, and what stays after it, for the checklist that [page 32](32-sprint-012-verification-readiness.md) introduces.

**Status.** ASFG-05, 12 December 2026. Not reviewed; nothing is built.

```mermaid
flowchart LR
    s["Close account:<br/>recent sign-in, challenge"] --> rv["Revoke at Google"]
    rv --> tx["One transaction deletes:<br/>membership, link, grant,<br/>close records, audit, challenges"]
    tx --> left["Left behind: the allowlist email,<br/>logs, the member's Drive files,<br/>a linked member's browser copy"]
    classDef ours fill:#dbeafe,stroke:#1d4ed8,color:#1f2937
    classDef gap fill:#fef3c7,stroke:#b45309,color:#1f2937
    class s,rv,tx ours
    class left gap
```

*Figure: What Close account deletes, in page 25's order, and what it leaves. The Drive files are the member's own and stay by design; the rest needs a rule or a line in the policy.*

| Requirement and source | Met by design, where | Gap | Who | When |
| --- | --- | --- | --- | --- |
| Honor requests to delete data ([Workspace](https://developers.google.com/workspace/workspace-api-user-data-developer-policy)) | Yes, for a member who can sign in: revoke, then one transaction deletes every server record (pages 25, 31 §4) | None; R4 builds it | 09 | SPRINT-012 |
| The same, for someone who cannot sign in ([Workspace](https://developers.google.com/workspace/workspace-api-user-data-developer-policy)) | No: page 31 §6 names a support contact only | A written procedure: confirm the account, then run the same deletion | 11, Pablo | Before inviting users |
| Delete what is no longer needed ([Practices](https://developers.google.com/identity/protocols/oauth2/resources/best-practices)). A Google rule for other data after revocation is **unverified** | Partly: the allowlist keeps the member's email after Close account, until 11 removes it (page 31 §4) | Remove the entry at Close, or say in the policy that invitations are kept | Pablo decides; 11 | Before inviting users |
| Say how long each kind of data is kept ([Requirements](https://support.google.com/cloud/answer/13464321), [User Data](https://developers.google.com/terms/api-services-user-data-policy)) | Partly: page 31 §4's table | Cloud Logging's retention was not checked. 11 confirms it, and the policy states it | 11, 02 | Before inviting users |
| Request and keep only the data needed ([Workspace](https://developers.google.com/workspace/workspace-api-user-data-developer-policy), "Be specific") | Partly: audit and close records stay until Close account, as Pablo chose on 12 December | No Google page read here sets a time limit. Disclose the choice; it is not reopened here | 02 | Before inviting users |
| No permanent copies, and no caches kept beyond the API's cache header ([Workspace](https://developers.google.com/workspace/workspace-api-user-data-developer-policy), "Limited use of user data") | Mostly: the server keeps IDs, never content (page 30) | The browser's local store and the folder IDs on the membership are working copies. 05 reads them as allowed; **unverified** | 05 | Before submission |
| Disclose everything the app does with data, with no hidden actions ([User Data](https://developers.google.com/terms/api-services-user-data-policy), "Accurately represent your identity and intent") | Yes: LifeBuckets never deletes, trashes or shares a member's file (page 30), and Close account leaves Drive untouched | State both in the policy and the help pages | 02 | Before inviting users |
| A grant the user removes at Google ([Practices](https://developers.google.com/identity/protocols/oauth2/resources/best-practices)) | Partly: the next refresh meets `invalid_grant`, and routes answer `grant_ended` (08's UI model page 23) | Delete the dead grant record then; [page 35](35-sprint-012-security-and-casa.md) holds this row's twin | 08 | SPRINT-012 |
