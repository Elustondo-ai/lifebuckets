# SPRINT-012 verification readiness: 05's decisions on pages 24 to 31, reviewed

On 12 December 2026, at Pablo's wish, 05 made this checklist's author its standing Google verification reviewer. Before 05 records a decision on OAuth, scopes, tokens, Drive operations, storage, retention, deletion or sending data to OpenAI, it sends the proposal here. The answer is a few lines: **pass**, **risk** or **fail** against Google's published rules, the source, and the change needed. This first review rates the decisions already on pages 24 to 31. The sources are listed on [page 32](32-sprint-012-verification-readiness.md).

**Status.** ASFG-05's verification reviewer, 12 December 2026. Not reviewed; nothing is built. **Fail as written** means a required measure is missing, not that the design is forbidden.

```mermaid
pie showData
    title Decisions on pages 24 to 31
    "Pass" : 12
    "Risk" : 9
    "Fail as written" : 1
```

*Figure: 22 decisions rated. The one failure is a missing prompt-injection control, which is easy to add.*

| Decision and page | Verdict | Source | Change needed |
| --- | --- | --- | --- |
| Delegated user OAuth through Google's web-server code flow, single-use state, and the account match (ADR-02, ADR-03, page 24, refinements 1 and 4 on page 29) | Pass | [Practices](https://developers.google.com/identity/protocols/oauth2/resources/best-practices) | For the video, a full-page redirect shows the client ID in the address bar ([Submitting](https://support.google.com/cloud/answer/13461325)) |
| Separate dev and production projects, one client each, and one integration component in Cloud Run, with rules in code (ADR-05, 07, 08) | Pass | [Requirements](https://support.google.com/cloud/answer/13464321) | Submit only the production project |
| A stored refresh token, model A (page 28) | Pass | [Restricted](https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification) | It makes CASA certain (inferred): budget for it |
| The token as KMS ciphertext, decrypted only by the credential manager (page 24, refinement 3) | Risk | [Workspace](https://developers.google.com/workspace/workspace-api-user-data-developer-policy) | Encryption passes. Use HSM protection for production's key, or confirm that software keys count as equivalent |
| Incremental consent, with one token for `drive` and later Calendar and Tasks (page 24) | Risk | [Practices](https://developers.google.com/identity/protocols/oauth2/resources/best-practices), [Changes](https://support.google.com/cloud/answer/13464018) | Handle a grant without `drive`. Add each Team 002 scope only when its feature ships, after approval |
| Full `drive`, with the root enforced in our code (ADR-04, page 24, page 31 §1) | Risk | [Drive scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth), [Requirements](https://support.google.com/cloud/answer/13464321) | A reviewer may say an app that stays in one folder needs only `drive.file`. Our answer: files added to the root later. Whether a folder picked under `drive.file` grants its children is **unverified**; Pablo's dev test should check it. If it does, the case for `drive` fails |
| The server-side folder browser, listing My Drive folder names before a root exists (pages 26, 30) | Pass | [User Data](https://developers.google.com/terms/api-services-user-data-policy) | Name the folder listing in the disclosure and the policy |
| The closed operation list, the ancestry walk, and item-by-item consent for consequential operations (page 30, refinement 8) | Pass | [Workspace](https://developers.google.com/workspace/workspace-api-user-data-developer-policy) | Keep both for Team 002's agents |
| The Docs adapter: read and append to a Doc LifeBuckets neither made nor picked (refinement 7, page 30) | Pass | [documents.get](https://developers.google.com/workspace/docs/api/reference/rest/v1/documents/get) | Docs accepts the `drive` scope. Its text falls under the prompt-injection row below |
| The recorded tracker outside the root, for linked members (page 26, D3) | Risk | [User Data](https://developers.google.com/terms/api-services-user-data-policy), "Accurately represent" | 08's GUI page 28 says LifeBuckets works only inside the chosen folder. 08 adds the exception, and the policy names it |
| Uploading earlier browser snapshots into History (page 26, D6) | Risk | [Workspace](https://developers.google.com/workspace/workspace-api-user-data-developer-policy), Drive's not-allowed list | Describe it as moving the user's own days into their folder, once, never as a recurring backup |
| Close into a verified copy; a failed copy is kept and marked (page 27) | Pass | [Drive scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth) | None: History is a feature of the user's own tracker |
| The Drive allowlist, with anyone working locally (pages 25, 30) | Pass | [Unverified](https://support.google.com/cloud/answer/7454865) | It keeps the personal-use exemption while invitees are people Pablo knows |
| Membership, close and audit records kept until Close account (pages 25, 27, 30, 31 §4) | Pass | [Requirements](https://support.google.com/cloud/answer/13464321) | No Google time limit found. State each retention in the policy |
| The allowlist email kept after Close account (page 31 §4) | Risk | [Workspace](https://developers.google.com/workspace/workspace-api-user-data-developer-policy), "Be respectful" | Delete it at Close, or disclose it |
| The browser's local store, unencrypted (page 25, D4) | Risk | [Workspace](https://developers.google.com/workspace/workspace-api-user-data-developer-policy) | 05 reads the portable-device rule as covering the developer's devices; **unverified** |
| Close account: a recent sign-in, a challenge, revoke, then one deleting transaction (page 25) | Pass | [Workspace](https://developers.google.com/workspace/workspace-api-user-data-developer-policy), [Practices](https://developers.google.com/identity/protocols/oauth2/resources/best-practices) | Add a procedure for someone who cannot sign in |
| Disconnect Google revokes every scope and deletes the grant (refinement 6) | Pass | [Practices](https://developers.google.com/identity/protocols/oauth2/resources/best-practices) | Also delete a dead grant on `invalid_grant` (08) |
| The assistant: owner-only, the screen's content to OpenAI with `store=False` (page 23, page 31 §5) | Risk | [User Data](https://developers.google.com/terms/api-services-user-data-policy), [Workspace](https://developers.google.com/workspace/workspace-api-user-data-developer-policy) | Passes for Pablo alone. For anyone else: a notice and consent before the first question, and OpenAI named in the policy |
| Prompt-injection defense by design only: no tools, no write path, fixed instructions (page 31 §5) | **Fail as written** | [Workspace](https://developers.google.com/workspace/workspace-api-user-data-developer-policy), "Maintain a secure operating environment" | Google lists prompt-injection protection as a required measure, with Model Armor as its example. Add a named control that screens what reaches the model |
| Firebase Auth as LifeBuckets' identity (ADR-01) | Risk | [Compliance](https://developers.google.com/identity/protocols/oauth2/production-readiness/policy-compliance) | Its sign-in handler on `firebaseapp.com` may need the owned domain; **unverified** |
| The tracker's schema version in developer metadata and `appProperties` (page 24) | Pass | [User Data](https://developers.google.com/terms/api-services-user-data-policy) | None |

**For Pablo.** The failure and the `drive` risk matter most. The first needs his choice of control ([page 37](37-sprint-012-rejection-risks-and-decisions.md)). The second needs one check in his dev test.
