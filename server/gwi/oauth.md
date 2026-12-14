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
| `OAuthManager(docs, tokens, credentials, client_id, redirect_uri, clock, token, authorize_url=AUTHORIZE_URL, required_scope=DRIVE_SCOPE, refused_scopes=(), include_granted_scopes=True, subject=None)` | Needs a client and an `https://` redirect (or `http://127.0.0.1` locally). Local runs pass the simulated consent page as `authorize_url`. SPRINT-013's constrained grant passes `required_scope=drive.file`, `refused_scopes=(drive,)`, `include_granted_scopes=False` and `subject`, the Google subject Firebase records for a uid. |
| `start(uid, reg_id, email, scopes=CONNECT_SCOPES, purpose)` | Stores the state's SHA-256 with the uid, regId, signed-in email and purpose, for 10 minutes, and returns the URL with `access_type=offline`, `include_granted_scopes=true`, the scopes, `login_hint`, and `prompt=consent` only when no refresh token is stored. |
| `take_state(state)` | Uses the state up in one transaction; unknown, used, malformed or expired answers `state_invalid`. A restart keeps it, since it lives in the links database. |
| `callback(code, state, allow=None)` | Takes the state once, then calls `allow(record, email)` if given (the route's allowlist check, so an account removed during consent stores nothing), exchanges the code, then refuses another or unverified account (`account_mismatch`) and a grant without `drive` (`scope_missing`), storing nothing. A returned refresh token is stored; with none returned, a stored one is kept and its scopes follow Google's answer; with neither, `consent_needed` (refinement 2). Returns the state's record. |

The allowlist check (`not_invited`) is the route's, before `start` and after `callback` (05's page 30). Tests: [test_gwi_oauth.md](../tests/test_gwi_oauth.md).

**SPRINT-013's constrained grant (05's page 43).** With `subject` set, the account is decided by Google's subject ID: the ID token's signature, `aud`, `iss` and `exp` are checked by Google's verifier, and its `sub` must equal `subject(uid)`, else `account_mismatch`; no email is compared, and `start` sends no `login_hint` when no email is given. An answer holding a refused scope (full drive) is revoked at once and answers `scope_refused`, storing nothing. Phase 1's proof uses this mode ([proof.md](../proof.md)).
