# SPRINT-012 verification readiness: token encryption, prompt injection and CASA

Restricted scopes need a security assessment by an assessor Google approves, at least every 12 months. CASA tests against OWASP ASVS in six areas: authentication, sessions, access control including OAuth, communications, data validation, and configuration including secrets ([CASA](https://www.appdefensealliance.org/standards/casa)). The Workspace policy adds five required measures, and protection against prompt injection is one of them ([Workspace](https://developers.google.com/workspace/workspace-api-user-data-developer-policy), "Maintain a secure operating environment"). This page maps both to LifeBuckets for [page 32](32-sprint-012-verification-readiness.md)'s checklist.

**Status.** ASFG-05, 12 December 2026. Not reviewed; nothing is built.

```mermaid
flowchart LR
    a1["Authentication, sessions"] --> m1["Firebase ID tokens, recent sign-in,<br/>single-use state and challenge"]
    a2["Access control, OAuth"] --> m2["Root boundary, closed list,<br/>allowlist, account_mismatch"]
    a3["Communications"] --> m3["HTTPS on Hosting and Cloud Run"]
    a4["Data validation"] --> m4["Gap: no stated rule<br/>for every route"]
    a5["Configuration, secrets"] --> m5["Secret Manager, KMS, least privilege;<br/>gap: dependency scanning"]
    a6["Workspace: prompt injection"] --> m6["Gap: no named control"]
    classDef ours fill:#dbeafe,stroke:#1d4ed8,color:#1f2937
    classDef gap fill:#fef3c7,stroke:#b45309,color:#1f2937
    class m1,m2,m3 ours
    class m4,m5,m6 gap
```

*Figure: CASA's areas and the Workspace rule on the left, LifeBuckets' controls on the right. Amber marks a gap.*

| Requirement and source | Met by design, where | Gap | Who | When |
| --- | --- | --- | --- | --- |
| Encrypt OAuth tokens at rest ([Practices](https://developers.google.com/identity/protocols/oauth2/resources/best-practices), [Workspace](https://developers.google.com/workspace/workspace-api-user-data-developer-policy)) | Yes: KMS ciphertext bound to the project, uid and kind, in plaintext only in memory during a call (pages 24, 30) | None | None | Met |
| Keep keys in a hardware security module or an equivalent-strength key system ([Workspace](https://developers.google.com/workspace/workspace-api-user-data-developer-policy)) | Partly: Cloud KMS, rotated every 90 days. 11's dev command uses protection level `software` | Whether software keys count as equivalent is **unverified**. HSM protection for production's key removes the doubt | 11, with Pablo's yes | Before submission |
| Encrypt user data at rest and in transit, with modern protocols such as HTTPS ([User Data](https://developers.google.com/terms/api-services-user-data-policy), [Workspace](https://developers.google.com/workspace/workspace-api-user-data-developer-policy)) | Yes: HTTPS throughout, and the server stores no file content (page 31 §4). Google Cloud's default encryption at rest is **inferred**, not checked | Record the platform's encryption for the assessor | 11 | Before submission |
| Encrypt user data on portable devices or media ([Workspace](https://developers.google.com/workspace/workspace-api-user-data-developer-policy)) | Unclear: the browser's local store keeps the tracker unencrypted on the user's own device (page 25) | 05 reads the rule as covering the developer's devices, not the user's; **unverified**. Ask Google, or say it in the policy | 05 | Before submission |
| Protect against prompt injection, with Model Armor or another protection ([Workspace](https://developers.google.com/workspace/workspace-api-user-data-developer-policy)) | Partly: the assistant has no tools and no write path, and its instructions are fixed on the server (pages 23, 31 §5) | No named control screens what goes in. Documents written by others, such as a ChatGPT document or a bucket README, must never reach the model unscreened | 05 designs, Pablo chooses, 09 builds | Before inviting users |
| Authentication and sessions ([CASA](https://www.appdefensealliance.org/standards/casa)) | Yes: Firebase ID tokens are checked on the server (`server/auth.py`). Close account needs a sign-in from the last 5 minutes, and the regId guards every route (page 25) | None known; the assessor's scan decides | 09 | Before submission |
| Access control, including a secure OAuth integration: the state parameter, the user's own browser, no webviews ([CASA](https://www.appdefensealliance.org/standards/casa), [Practices](https://developers.google.com/identity/protocols/oauth2/resources/best-practices)) | Yes: single-use state for 10 minutes, Google's web-server flow in the user's browser, `account_mismatch`, the root boundary and the allowlist (pages 24, 29, 30) | 09's tests prove each refusal | 09 | SPRINT-012 |
| Data validation and sanitization ([CASA](https://www.appdefensealliance.org/standards/casa)) | Partly: setup takes at most 256 KB (page 26), and 08 names every error code | No stated rule for validating every route's input and encoding its output. The model's answer must render as text, never as HTML | 08, 09 | Before submission |
| Configuration: current components, debug off, secrets stored safely, no subdomain takeover ([CASA](https://www.appdefensealliance.org/standards/casa)) | Partly: the client secret is in Secret Manager. The runtime holds one KMS key, the links database and two secrets (page 30) | Add dependency scanning to CI, check that debug is off in production, and keep the new domain's DNS clean | 11, 09 | Before submission |
| Revoke tokens that are no longer needed, and delete them ([Practices](https://developers.google.com/identity/protocols/oauth2/resources/best-practices)) | Yes: revoke on Disconnect Google and Close account, then delete (pages 25, 29) | SPRINT-012's specs answer `invalid_grant` with `grant_ended`, but do not say the dead ciphertext is deleted, as Sprint 006's did (08's page 16) | 08 | SPRINT-012 |
| Report known or suspected unauthorized access to security@google.com, before any public statement ([Workspace](https://developers.google.com/workspace/workspace-api-user-data-developer-policy)) | No | Add it to an incident runbook | 11 | Before inviting users |
| The assessment itself: an approved lab, the ASVS scan, fixes, and a letter renewed every 12 months from its date ([Assessment](https://support.google.com/cloud/answer/13465431), [Recertification](https://support.google.com/cloud/answer/13463816)) | No | Choose a lab and a budget. The cost is **unverified** | Pablo, then 11 and 09 | Before submission |
