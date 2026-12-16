# SPRINT-012: Verifiable by Design, a non-functional requirement and ADR-09

On 12 December 2026 Pablo set the principle, as 00 relays: "Our objective is to make LifeBuckets verifiable by design", not verified by Google today. He accepts the unverified-app warning during personal use, and keeps the full `drive` scope, "provided we follow Google's documented OAuth architecture". **NFR-VBD:** every SPRINT-012 Google integration meets Google's published verification requirements by design, so it can be submitted without redesign once public distribution becomes a goal. **ADR-09** adopts this alongside [page 29](29-sprint-012-proposed-adrs.md)'s ADRs.

**Status.** ASFG-05, 12 December 2026. Google's and OpenAI's pages were read that day. Not reviewed; nothing is built.

```mermaid
flowchart LR
    p["1 Personal: Pablo and people he knows,<br/>warning shown, allowlist"] --> e["2 Invited users: privacy policy<br/>and deletion help published"] --> v["3 Verified: brand and restricted-scope<br/>verification, yearly assessment"]
    classDef now fill:#dbeafe,stroke:#1d4ed8,color:#1f2937
    class p now
```

*Figure: SPRINT-012 builds stage 1 in a way that stages 2 and 3 can rely on.*

## 1. Why `drive`, and which category applies

LifeBuckets must find and change existing files in the user's root, such as trackers, ChatGPT documents and bucket READMEs, without the user picking each one. `drive.file` cannot reach files that LifeBuckets neither created nor had picked. Google permits restricted Drive scopes only for certain app types, and LifeBuckets fits **"Productivity and education"**: task management and note-taking ([Qualifications for restricted scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth)). Verification will ask why narrower scopes are not sufficient, and this paragraph is that answer. *SPRINT-012 records it; submitting it is future work.*

## 2 and 3. Controls, consent, revoke and Disconnect: SPRINT-012 builds them

Page 30 holds the controls: the root boundary, the closed operation list, KMS-encrypted tokens, the least-privilege runtime, audit records and the allowlist. Consent is Google's web-server flow, with the account checked against the sign-in (pages 24 and 29). Revoke happens on Disconnect Google and on Close account, before anything is deleted (pages 25 and 29). Google also asks that tokens be encrypted, which page 24 already does.

## 4. The data lifecycle

| Where | What | How long |
| --- | --- | --- |
| Firestore: membership, link | IDs, state, dates, the local counts | Until Close account |
| Firestore: grant | Refresh token as KMS ciphertext, and scopes | Until Disconnect or Close account, after revoke |
| Firestore: callback state, challenge | Hashes and expiry times; from SPRINT-013, the state also holds the member's Google subject ID (page 43) | Valid 10 and 5 minutes, enforced in code; deleted when used, replaced or expired, or at Close account |
| Firestore: close records, audit | Copy IDs, fingerprints; call kind, file ID and outcome, no content | Until Close account deletes them. 05 proposed TTLs of 30 and 90 days; Pablo **declined** on 12 December ("No, keep until closed") |
| Firestore: allowlist | An email per invited account | Until 11 removes it |
| Firestore: former-link marker | A date only, for a linked user not migrated | Until they register |
| Logs and server memory | Codes only; content and tokens only during a request | Cloud Logging's retention (not checked) |
| The browser | Local store, saved copy and queue | Until the user clears it; a local-only member's copy goes at Close account |
| The member's Drive | Tracker and copies, the member's own | Never deleted by LifeBuckets |

**Close account is the deletion mechanism.** After revoking, one transaction deletes the membership, link, grant, close records, challenges and any pending callback state. 05 adds the member's audit records to that transaction. No separate deletion request is needed for a member who can sign in. *SPRINT-012 builds this in R4.*

## 5. Content sent to OpenAI

The ask route (page 23) is owner-only and uses the server's key. It sends what the screen shows: names, colors, phase, outcomes, reflections shown, and the check-in on Feel. The code sets `store=False`, so OpenAI keeps no 30-day application state. OpenAI does not train on API data unless the account opts in, which LifeBuckets never does. Abuse-monitoring logs may keep content for up to 30 days, and zero retention needs OpenAI's approval. So the comment in `server/provider.py`, "OpenAI keeps no copy", overstates it; 09 should correct it.

Google's Limited Use rules allow a transfer only to provide a user-facing feature, and forbid ads, human reading and training models beyond that user's own ([User Data Policy](https://developers.google.com/terms/api-services-user-data-policy), [Workspace policy](https://developers.google.com/workspace/workspace-api-user-data-developer-policy)). The ask route meets them only if the transfer is disclosed. Documents made by others can carry prompt injection, so the assistant has no tools and no write path. Team 002's "everything to OpenAI on the user's key" must follow the same rules.

## 6. Future obligations

- **Before stage 2:** a public home page and privacy policy covering Drive access, the AI transfer and retention, and help pages on managing and deleting data. Google requires the policy for verification, not for personal use.
- **Before stage 3:** brand verification, a demo video, the scope justification, and a security assessment by a Google-approved assessor, renewed at least every 12 months.
- **Deletion for a member who cannot sign in:** a support contact in the privacy policy.
