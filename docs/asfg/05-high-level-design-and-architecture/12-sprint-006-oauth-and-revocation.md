# Sprint 006 OAuth flow, storage and revocation

This page continues the [Sprint 006 design](11-sprint-006-drive-design.md), revised on 30 November 2026 for Pablo's choices. Google behavior comes from documentation read that day ([Google facts](decisions/Google%20Drive%20access%20for%20the%20server/02-google-facts.md)), and anything not confirmed there is marked unverified. [What 06 must prove](decisions/Google%20Drive%20access%20for%20the%20server/03-proof-for-06.md) lists the risks.

```mermaid
sequenceDiagram
    actor O as Owner
    participant P as Drive page
    participant S as Python service
    participant G as Google
    O->>P: Connect
    P->>S: POST connect
    S-->>P: consent address, single-use state
    P->>G: popup: consent to drive.file, offline
    G->>S: callback with code and state
    S->>G: exchange the code with the client secret
    S->>S: store the refresh token in Secret Manager
    O->>P: Pick files
    P->>S: POST picker-token
    S-->>P: short-lived access token
    P->>G: Picker with token, key, project number
    P->>S: POST picked, file ID
    S->>G: metadata, with the server's own token
    O->>P: Read, or paste a link
    P->>S: POST read, refused unless picked
    O->>P: Disconnect
    S->>G: revoke the refresh token
```

*Figure: Connect once, pick, read and disconnect. The browser receives only the short-lived Picker token; the refresh token and client secret never leave the service.*

## How each part works

- **Connect.** Google's web-server code flow, with `access_type=offline` and `prompt=consent` so that a refresh token is issued. It opens in a popup, so the page stays put, and on an untrusted device the in-memory sign-in survives (F6). If the popup is blocked, a full-page redirect is used: the owner signs in again and sees Connected, because the grant is already stored. Whether Google's pages let the opener see the popup close is unverified, so the page also checks the status when it regains focus.
- **State (AC04).** As in 04's wording: random, single use, valid for ten minutes, bound to the owner's UID and held in memory on the single instance. A bad state is refused before any Google call, and nothing is stored. Every other endpoint requires the owner's ID token.
- **Scope.** Exactly `https://www.googleapis.com/auth/drive.file`. The callback refuses a token with any other granted scope. Without `include_granted_scopes`, whether sign-in scopes are merged in is unverified. `drive.file` allows modifying picked files, but the server makes no write call (AC08).
- **Picker token (recommended: issued by the server).** It is refreshed from the stored grant, given only to the owner, never logged, and kept in memory while the Picker is open. It cannot be revoked on its own, because revoking an access token also revokes its refresh token. It lasts for Google's `expires_in`; no fixed lifetime is stated. Whether `setOAuthToken` accepts a token minted on the server is unverified. The alternative, a browser token from Google's sign-in script, is in the [options](decisions/Google%20Drive%20access%20for%20the%20server/01-options.md).
- **Server reads.** The server uses its own refreshed token for `files.get` (name, MIME type, modified time) on picked IDs only. A read by link extracts the ID and checks the list first. Whether a server token sees files picked through the Picker is the main thing 06 must prove.
- **Store.** One Secret Manager secret holds the refresh token, its scope and the picked list. Each change adds a version and destroys the previous one, and the service caches the value in memory. The runtime account gets Secret Accessor and Secret Version Manager on that secret only. Firestore was set aside: it would need project-wide data access and rules tests that are not in scope.
- **Publishing status (B5, Pablo).** Use "In production". `drive.file` is non-sensitive, so verification is not mandatory, and refresh tokens no longer expire after 7 days as they do in Testing. A "Personal" audience also avoids the expiry, but only the project creator's account can then authorize. Six months without use still ends a grant.
- **Disconnect.** Reads stop, the refresh token is posted to `https://oauth2.googleapis.com/revoke`, and the stored grant and picked list are destroyed even if Google fails, which the page reports. Google says revocation removes every scope the project was granted, for all its clients, so Google may ask the owner to consent again at the next Google sign-in (effect on Firebase sign-in unverified). Its effect on per-file grants is unverified. LifeBuckets forgets the picked files either way.
- **Revoked or expired at Google.** A refresh that returns `invalid_grant` destroys the stored grant and picked list and shows the reconnect state, whether it came from the Picker or from a read. Google says a revocation "might take some time" to apply fully.
- **Local and test runs.** A simulated Google and an in-memory store; browser tests replace the Picker script with a fake. Production refuses both.

## What the browser needs

- **Script.** Only `https://apis.google.com/js/api.js`, then `gapi.load('picker')`, loaded at run time and unpinned, as `chatkit.js` already is. Google's sample also loads its sign-in script, but only to get a token, which the server supplies here.
- **Settings.** The Picker API is enabled (B5). An API key, restricted to the Picker API and to the site plus `https://docs.google.com/*`, where the Picker's iframe is hosted. The project number serves as the app ID. Both arrive from `GET /api/drive`, so no build setting changes. The Picker types are declared in `app/features/drive/`; no package is added.
- **CSP and offline.** LifeBuckets has no content security policy, so nothing blocks the Picker; a future policy must allow it. The shell ignores cross-origin and `/api/` requests, so Drive works only online. Reloading `/drive` while offline fails, as `/assistant` does today.
