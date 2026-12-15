# OAuth manager

[Source: oauth.py](oauth.py) runs Google's web-server authorization-code flow on the server (05's page 29, refinement 4), so no Google token ever reaches the browser.

```mermaid
sequenceDiagram
    participant P as Page
    participant S as Server
    participant G as Google
    P->>S: Connect Google Drive
    S->>S: state, hashed, 10 minutes, single use
    S-->>P: authorization URL
    P->>G: consent (pop-up or redirect)
    G->>S: /api/drive/callback?code&state
    S->>G: exchange the code with the client secret
    S->>S: same account? drive granted? then store the grant
```

*Figure: Only the callback, after its checks, stores anything.*

| Method | Contract |
| --- | --- |
| `OAuthManager(docs, tokens, credentials, client_id, redirect_uri, clock, token, authorize_url=AUTHORIZE_URL, required_scope=DRIVE_SCOPE, refused_scopes=(), include_granted_scopes=True, by_subject=False, recorded=None, observe=None)` | Needs a client and an `https://` redirect (or `http://127.0.0.1` locally). Local runs pass the simulated consent page as `authorize_url`. SPRINT-013's constrained grant passes `required_scope=drive.file`, `refused_scopes=(drive,)`, `include_granted_scopes=False` and `by_subject=True`. While the claim is unverified on dev it also passes `recorded`, the subject Firebase records for a uid, and `observe`, which receives booleans only. |
| `start(uid, reg_id, email, scopes=CONNECT_SCOPES, purpose, google=None)` | Stores the state's SHA-256 with the uid, regId, purpose and, by subject, the start token's `google` claim (else, in SPRINT-012's flow, the signed-in email), for 10 minutes. The new state replaces the member's others in one transaction. Returns the URL with `access_type=offline`, `include_granted_scopes=true` (SPRINT-012 only), the scopes, `login_hint` when an email is given, and `prompt=consent` only when no refresh token is stored; by subject, always. By subject, without a single non-empty `google` claim it answers `account_mismatch` before writing anything. |
| `take_state(state)` | Uses the state up in one transaction; unknown, used, malformed or expired answers `state_invalid`. A restart keeps it, since it lives in the links database. |
| `callback(code, state, allow=None)` | Takes the state once, exchanges the code, then refuses another or unverified account (`account_mismatch`), an account `allow(email)` refuses (`not_invited`, the route's allowlist check, so an account removed during consent stores nothing) and a grant without the required scope (`scope_missing`), storing nothing. A returned refresh token is stored; with none returned, a stored one is kept and its scopes follow Google's answer; with neither, `consent_needed` (refinement 2). In SPRINT-012's flow, every refusal after the exchange revokes the grant Google just made, unless the account is the member's own and a grant of theirs is stored, which the revoke would end too (06's page 24, finding 8). By subject, the rules below apply. Returns the state's record. |
| `sweep_states(docs, uid, now)` | Deletes the member's expired states, both formats. The account and Drive routes and the proof's routes call it at the member's next request. |

The allowlist check (`not_invited`) is the route's, before `start` and after `callback` (05's page 30). Tests: [test_gwi_oauth.md](../tests/test_gwi_oauth.md).

**SPRINT-013's constrained grant (05's page 43).** With `by_subject`, the account is decided by Google's subject ID. The start reads it from the verified Firebase ID token's `firebase.identities["google.com"]` claim ([auth.md](../auth.md)), and the state keeps it, never an email. The callback's ID token (signature, `aud`, `iss` and `exp` checked by Google's verifier) must carry that `sub`, else `account_mismatch`. `recorded(uid)` is looked up only to tell `observe` whether the claim also equals the subject Firebase records; it never decides, and goes once the claim passes on dev. Phase 1's proof uses this mode ([proof.md](../proof.md)).

**By subject, consent and refusals (05's page 43, after 06's findings 8 and 9 and G3, where one revoke ended every grant the account held for the project).** The start, which runs only when the member taps Connect, always asks `prompt=consent` with `access_type=offline`, since a stored record can be dead at Google. The new refresh token replaces the stored one, and the old one is never revoked, since that would end the new one. An answer without one stores and revokes nothing and answers `consent_needed`, keeping any stored grant. The callback checks the account before the scopes. `account_mismatch` revokes nothing, since that account may be another member's: its tokens are dropped unstored and unlogged. `scope_refused` (the answer still holds full drive; page 48 asks the member first) and `scope_missing` (decided from the scopes Google returned; sign-in scopes only) revoke nothing either, and store nothing. A grant is revoked only when its `sub` matched, it holds drive.file that LifeBuckets won't keep (`not_invited`, or a store failure while saving it), and the member holds no stored grant. `allow`, by subject, is asked with no email.

**Consent states are personal data.** A state holds a Google subject or, in SPRINT-012's format, an email, so it is deleted when taken, when the member starts again, at the member's next request once expired, and at Close account ([membership.md](../membership.md)). There is no Firestore TTL. A member who never returns and never closes their account is left to the production backlog's cleanup job (05's page 48).
