# SPRINT-012: proposed ADRs from the external review of Drive delegation

On 12 December 2026 Pablo shared an external architecture review of Google Drive delegation, and asked 05 and 08 to fold in its confirmed ideas. 00 relayed it. The review confirms [page 24](24-sprint-012-user-owned-files.md) and Pablo's choice A ([page 28](28-sprint-012-token-models-compared.md)). This page records its ADRs and refinements as proposed, with 05's view of each. **Disagree** marks where 05 differs.

**Status.** Proposed ADRs, recorded by ASFG-05 on 12 December 2026. Not reviewed; nothing is built. Google's pages were read on 12 December. Anything not found there is marked **unverified**.

```mermaid
flowchart LR
    fb["Firebase Auth:<br/>who the user is (ADR-01)"] --> api["Cloud Run backend (ADR-07)"]
    subgraph gwi["Google Workspace Integration (ADR-05)"]
        oa["OAuth manager"] --> cm["Credential manager:<br/>KMS-encrypted refresh token"]
        cm --> ad["Drive and Sheets adapters,<br/>LifeBuckets' rules enforced here"]
        ad --> au["Audit manager"]
    end
    api --> gwi
    ad -->|"user's grant (ADR-02, ADR-03)"| g["The user's Drive"]
    classDef ours fill:#dbeafe,stroke:#1d4ed8,color:#1f2937
    class api,oa,cm,ad,au ours
```

*Figure: One integration component inside today's backend. Only it ever sees a refresh token.*

## The ADRs

| ADR | Proposed decision | 05's view |
| --- | --- | --- |
| 01 | Firebase Auth is the LifeBuckets identity | Agree; already built (`server/auth.py`) |
| 02 | Google OAuth 2.0 grants delegated Workspace access | Agree; page 24 and choice A |
| 03 | The backend authorization-code model from the start, with no browser-only stage | Agree. The flow is set out in refinement 4 |
| 04 | Scope: full `drive`, with the root folder enforced by the backend | **Decided by Pablo on 12 December** ("i agree with gpt general direccion"): full `drive` for the personal version, with the root enforced in the Drive adapter (page 24), and narrower scopes reconsidered for a public version. 05 had preferred `drive.file`, because our code becomes the only boundary inside the Drive. `drive` is restricted: the unverified-app screen, at most 100 new users until verified, and a yearly security assessment for a public release |
| 05 | One central Google integration and credential component | Agree: one OAuth client per environment and one grant per uid (page 24) |
| 06 | Google permissions are kept apart from LifeBuckets' agent governance | Agree; see refinement 8 |
| 07 | The component lives inside today's Cloud Run backend for now | Agree, still at one instance (page 27) |
| 08 | Dev and production stay separate; OAuth publishing status is independent of the deploy environment | Agree. Pablo's screenshot of 11 December showed dev's Google Auth Platform audience as In production, External, 0 of 100 users, as 00 relays. That overtakes Team 002's note of 10 December, and 11 may re-confirm it |
| 09 | Verifiable by Design: built to meet Google's published verification requirements, submitted only when public distribution becomes a goal | Adopted by Pablo on 12 December; [page 31](31-sprint-012-verifiable-by-design.md) |

## Refinements, made explicit

1. **Connect is its own step** after Firebase sign-in and after Register. The callback refuses an account that differs from the Firebase user with `account_mismatch` (page 24). Local mode needs no Google at all.
2. **Keep the stored token.** Google returns a refresh token only at the first authorization. A later response without one keeps the stored token, and the stored scopes follow the response's `scope`. With no token stored and none returned, the flow runs again with `prompt=consent`.
3. **Credential isolation.** Only the credential manager decrypts. Routes, agents and the ask route call adapters, and never receive a refresh token.
4. **One guide: Google's web-server flow**, as page 12 designed it. **Agree with the reviewer**: `access_type` is not a field of GIS's code client, whose guide defers the token exchange to the web-server guide. So the server builds the authorization URL with `access_type=offline` and `include_granted_scopes=true` (SPRINT-013 omits the latter, so that an old full-Drive grant can't come back merged in; page 48), plus `prompt=consent` only under refinement 2. It keeps the state in the database, takes the code at `/api/drive/callback`, and exchanges it with the client secret. The page opens that URL in a pop-up or a full-page redirect. 09 builds this, without GIS.
5. **For Team 002, a note only.** Grants may combine across client IDs in the same project (unverified wording), so separate client IDs do not isolate credentials. Refresh tokens with Gmail scopes end when the password changes. Google also caps live refresh tokens at 100 per Google account per client ID.
6. **Three exits, one renamed.** Sign out never revokes and keeps local work (D4). Close account revokes, then deletes (page 25). **Disagree** on "Disconnect Google Drive": Google's revoke "revokes all of the scopes that the user granted to the app", so Disconnect ends Drive, Calendar and Tasks together. It should be named **Disconnect Google**. `POST /api/drive/disconnect` first sends the queue, or asks before leaving changes waiting. It then revokes at Google and deletes the grant record, in page 25's order (`revoke_failed` on a refusal). The membership stays `linked`, the files and local copies stay, and routes answer 403 `grant_ended` until Reconnect, with a `reason` of `disconnected` or `ended`. A `linked_no_folder` member still saves through the share, and meets `folder_needed` at Close instead. Sign out revokes nothing and leaves the stored grant. Reconnect runs the same consent. Under `drive` a new grant reaches every file, so Reconnect resumes the recorded root and tracker.
7. **The component** is an OAuth manager, a credential manager, adapters and an audit manager that records each call's kind and outcome without content. **Reconsidered:** Pablo's new criterion is to discover, read and modify a document in the root that LifeBuckets neither made nor picked, such as a ChatGPT document or a bucket README. So a minimal Docs adapter is needed now: read, and append text at the end, with no other edit (page 30). 05 recommends that over 04 defining the test document as a Sheet. 08 and 09 choose the paths.
8. **Two levels.** Google's scope is the outer limit. Inside it, the adapters allow only the closed list of operations, on files inside the root plus the recorded tracker ([page 30](30-sprint-012-root-boundary-and-risk.md)). Nothing is deleted or trashed, and a failed copy is kept and marked (page 27). Agents never hold credentials, and these rules live in backend code, never only in prompts.

## Evidence for Pablo's live test on dev

Pablo dropped the separate proof on 12 December: 09 writes unit tests, and he tests the app live on dev. P2 proved only browser-side creation, so the live test should show, end to end:
- the code exchange in Cloud Run, and the refresh token stored KMS-encrypted;
- a Sheets write after the browser has closed;
- `account_mismatch`;
- a file outside the root refused by our rule, since Google allows it under `drive`;
- the copy checks on page 27;
- a revoke followed by `invalid_grant`;
- a reconnect that resumes the recorded root and tracker;
- `not_invited` at Connect for an account not on the allowlist, a shortcut whose target lies outside the root, and a Doc read and appended.
