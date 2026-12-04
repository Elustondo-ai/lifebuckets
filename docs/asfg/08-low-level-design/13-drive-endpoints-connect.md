# Drive endpoints: status, connect and callback

The contracts for the first three Drive endpoints. The [shared rules](12-drive-endpoint-rules.md) apply to all of them, except that the callback proves the owner with its single-use state instead of an ID token.

```mermaid
sequenceDiagram
    participant P as Drive page
    participant S as Server
    participant G as Google
    P->>S: POST connect, mode
    S->>S: issue state: owner, mode, 10 minutes
    S-->>P: consent address
    P->>G: open it in the popup or the tab
    G->>S: GET callback with code and state
    S->>S: spend the state
    S->>G: exchange the code, with the client secret
    G-->>S: refresh token and granted scope
    S->>S: check the scope, store the grant
    S-->>P: page that closes, or 303 to /drive
```

*Figure: Connecting, from the page's request to the stored grant. Only the server sees the code, the client secret and the refresh token.*

## GET /api/drive: status

- No input, and never a Google call.
- 200 `{"state": "not_connected"}`, or `{"state": "connected", "connectedAt": "<ISO time>", "files": [{"id", "name", "mimeType"}], "picker": {"apiKey", "appId"}}`.
- `files` is the stored list as recorded at pick time. `picker` holds the public Picker settings, the restricted API key and the project number, and appears only when connected.

## POST /api/drive/connect

- Input `{"mode": "popup"}` or `{"mode": "redirect"}`. Already connected: 409 `already_connected`; the owner disconnects first.
- Issues a state: 32 random bytes in URL-safe base64, held in memory with the owner's UID, the mode and an expiry 10 minutes ahead. An owner has at most five live states; a sixth discards the oldest.
- 200 `{"url": "<consent address>"}`. For real Google that is `https://accounts.google.com/o/oauth2/v2/auth` with exactly `client_id`, `redirect_uri`, `response_type=code`, `scope=https://www.googleapis.com/auth/drive.file`, `access_type=offline`, `prompt=consent` and `state`.
- No `include_granted_scopes` and no `login_hint`. One pure function builds these parameters, so tests check them directly. Simulated Google returns a local address instead ([page 17](17-drive-simulated-google-and-settings.md)).

## GET /api/drive/callback

The steps run in this order:
1. Look up `state`, then delete it, whatever follows. If it is missing, unknown, expired or already used, answer 400 with "LifeBuckets could not confirm this connection. Return to Drive and connect again." Google is not called and nothing is stored.
2. If `error` is present (the owner cancelled at Google), store nothing; the result is `cancelled`.
3. Exchange `code` at `https://oauth2.googleapis.com/token` with the client secret. If that fails, or Google returns no refresh token, store nothing; the result is `failed` (502).
4. Split the granted `scope` on spaces. It must contain `drive.file`. The only other values allowed are `openid`, `email`, `profile`, `https://www.googleapis.com/auth/userinfo.email` and `https://www.googleapis.com/auth/userinfo.profile`. Anything else: revoke the received token, store nothing; the result is `refused` (403, AC02).
5. Under the lock, store `{refreshToken, scope, connectedAt, files: []}` for the state's UID; the result is `connected` (200).

- **Popup mode** answers with the status above and a small page that states the result in words, then calls `window.close()`.
- **Redirect mode** answers 303 to `/drive#connect=<result>`. A bad state in step 1 cannot know the mode, so it always gets the 400 page, with a link to `/drive`.
- Both carry `no-store` and `Referrer-Policy: no-referrer`, and load nothing from another site, so the code in the address goes nowhere else.
- Cloud Run's request log still records the callback address with its single-use code ([review question R4](11-sprint-006-drive-specs.md#review-questions)).
