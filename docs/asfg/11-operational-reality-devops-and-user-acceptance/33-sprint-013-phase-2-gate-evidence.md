# SPRINT-013: operations evidence for the phase 2 gate

07 asked on 15 December (07 page 53) for read-only evidence on AC24 and AC25, so that 04 can decide AC32. This page records it, with no values, emails, uids or file IDs.
**Status.** ASFG-11, read-only, on 15 December 2026 after phase 1 ended at 20:27 UTC. 11 changed nothing.

```mermaid
flowchart LR
    run["Cloud Run<br/>lifebuckets-chat"] -- "GenerateAccessToken<br/>(audit-logged)" --> sa["lifebuckets-drive<br/>no key, no project role"]
    sa -- "Drive calls" --> folder["Registered folder only"]
    logs["Phase 1 logs<br/>15 Dec"] -. "searched: 0 codes,<br/>tokens, secrets, emails, file IDs" .-> run
```

*Figure: The integration account's only way in is a token minted by the runtime; the phase 1 logs hold no secrets.*

## AC24: the deployed proof, and who it lets in

- `lifebuckets-chat-00016-jgk` serves 100% on image `a938046` (page 22). `LIFEBUCKETS_PROOF` is `on`.
- `LIFEBUCKETS_PROOF_UIDS` holds 2 distinct uids. Both exist in dev's Firebase Auth as Google sign-ins, not disabled, created 00:01:15 and 00:02:46 UTC on 15 December: T1 and T2's first sign-ins, as 00 recorded (page 32, S6). No other account can use `/api/proof`.
- **Production unchanged:** `lifebuckets-bd43d` serves `00003-rx7` at 100%.

## AC25: the integration account and the logs

- **IAM:** `lifebuckets-drive` has 0 user-managed keys and 0 project roles. Its only binding is Token Creator, held only by `lifebuckets-chat`.
- **F7 audit logs:** Data Access logging for the IAM API is on (S8, 13 December). Since 14 December noon UTC there are 3 `GenerateAccessToken` calls for `lifebuckets-drive`: 01:50, 19:12 and 20:14 UTC on 15 December. All 3 came from `lifebuckets-chat` (python-requests, the Cloud Run code) and succeeded. No other principal minted its tokens. Tokens last an hour, so 3 calls fit two session days.
- **Log search:** 755 Cloud Run entries for `lifebuckets-chat`, from 00:01 to 20:26 UTC on 15 December, including 392 `proof step=` lines. A pattern search found 0 OAuth codes, 0 access or refresh tokens, 0 ID-token JWTs, 0 bearer headers, 0 client secrets, 0 email addresses (service accounts excluded) and 0 Drive-style file IDs. 0 request lines carry a `/callback` URL (S9's exclusion and the static callback page). **Limit:** a pattern search can miss an unusual format; it is not proof of absence.

## The hybrid proof client's first secret

Read on the client page, 15 December: "LifeBuckets hybrid proof" (created 11:44 GMT-5 on 14 December) has **one** secret, created 11:46:34 GMT-5 and enabled. That is the second secret, stored as version 1 at 16:48 UTC. The first secret, the one in S2's screenshot, is **no longer on the client**, so it's deleted. The client was last used on 15 December.

## After the gate

- The "D4 folder" the integration account owns stays until the clean-up (Q17, gate decision 8, Pablo: "Accept all nine"). The account trashes it then, with Pablo's yes (page 32, S13).
- Dev's temporary `firebaseauth.viewer` grant was removed by 00 at about 20:57 UTC on 15 December (Q16, gate decision 7). 11 read back: runtime IAM is `roles/datastore.user` only; `/`, health and `/proof` return 200, and `/api/proof/status` returns 401.
