# Sprint 006 option: Drive access through the Firebase Google sign-in

On 30 November 2026 Pablo described how his earlier LifeBuckets worked: sign in with Google, and the app "will ask you for permission to access Google Drive". This page assesses the Team 001 lead's reading of that as a design, and compares it with the [stored-token design](12-sprint-006-oauth-and-revocation.md). Pablo chooses between them.
Firebase and Google pages were read on 30 November 2026 ([facts](decisions/Google%20Drive%20access%20for%20the%20server/02-google-facts.md)). Anything those pages do not state is marked unverified.
**Considered and not chosen.** On 30 November 2026 Pablo chose the stored-token design, as relayed by the Team 001 lead. This page is kept as the record of the option.

```mermaid
flowchart LR
    signin["Firebase Google popup<br/>with drive.file added"] --> tok["Google access token<br/>in browser memory"]
    tok --> picker["Picker"]
    tok -->|"sent with each read,<br/>plus the ID token"| srv["Python service:<br/>owner check, picked list"]
    srv -->|"the passed token"| drive["Drive API"]
    classDef warn fill:#fef3c7,stroke:#b45309,color:#1f2937
    class tok warn
```

*Figure: The sign-in token design. The only Google token is the one Firebase returns to the browser, shown in amber; the server holds no Google credential of its own.*

## What Firebase documents

- `addScope` on the Google provider adds a scope to sign-in, and `GoogleAuthProvider.credentialFromResult(result).accessToken` returns Google's access token, after a popup or after a redirect.
- `OAuthCredential` exposes `accessToken`, `idToken` and `secret`. **No Google refresh token appears in the documented API**, which confirms the lead's understanding as far as the documentation goes. `user.refreshToken` is described only as being used "to reauthenticate the user".
- Whether Firebase keeps or refreshes the Google access token is not stated; the only documented source is the sign-in result. Adding a scope later with `reauthenticateWithPopup` is not documented and is unverified.

## What changes against the commitments

- **AC01.** Adding `drive.file` at sign-in makes every sign-in ask for Drive, which AC01 forbids. A separate Connect button that re-runs the popup with the extra scope keeps AC01, but Firebase does not document it.
- **AC02.** The same consent carries the sign-in scopes as well as `drive.file`, so "nothing else" needs rewording.
- **AC03 (approved files only).** The server still checks the picked list before using the passed token, and Google enforces per-file access as well. Keeping approvals across visits still needs a store, such as the same Secret Manager secret without a token. Without one, AC03 and AC05 would have to rely on Google alone.
- **AC05 and AC06.** No credential is stored, so disconnect means: revoke the current token, the browser forgets it, and the server clears the list. Revocation removes every scope the project was granted, sign-in included. Tokens also lapse when Google's `expires_in` runs out (its sample shows about an hour) or on reload, so the owner reconnects through a popup on most visits.
- **AC07.** A Google token sits in the browser and travels to the server with every read. AC07 must allow both, in memory and in request headers only, never stored or logged. There is no client secret at all.
- **AC13, and Pablo's "Stored refresh token".** Neither can hold: without a refresh token, the connection does not survive the token's expiry or a reload. AC10's second read, an hour later, works only if the renewal popup skips Google's consent screen, which is unverified.
- **F6.** Solved: every step is a popup, and the existing sign-in already uses `signInWithPopup`.
- **Paths.** About 32 of the 36, and none missing. `app/data/client.ts` and `.md` become needed for the scope and the token, while `server/drive/` loses the OAuth and storage code. Local runs sign in by email, so tests need a simulated Google token.

## With the trusted-device box ticked or unticked

Pablo's phone screenshots of the live sign-in screen, taken at 17:50 local time on 30 November 2026, show one "Sign in with Google" button and a ticked "Remember data on this trusted device" box. This is the owner's observation; no build or revision is visible. *Code shows* that ticking the box keeps sign-in in browser storage, and leaving it unticked keeps it in memory only (`app/data/client.ts`).

| | Stored-token design | Sign-in token design |
| --- | --- | --- |
| Ticked: later visits stay signed in | Drive still reads Connected and works with no Google step | Signed in, but holding no Google token after a reload, so a popup is needed before the Picker or a read |
| Unticked: sign in at every visit | Connected is kept on the server; the connect popup keeps the in-memory session, and the redirect fallback means signing in again | Each sign-in can bring a fresh token, but only by asking for Drive at sign-in, which AC01 forbids. Otherwise, a Connect popup at every visit |

Pablo's own setting, the ticked box, is where the two designs differ most: only the stored-token design keeps Drive ready between visits.

## Comparison and recommendation

| | Stored-token design | Sign-in token design |
| --- | --- | --- |
| Owner experience | Connect once; it lasts until disconnect, revocation or 6 months unused | Popup on most visits |
| Server pieces | Client secret, callback with state, refresh, Secret Manager grant | Drive calls with the passed token; a picked list |
| Criteria to rewrite | None | AC01 or the Connect design, AC02, AC05, AC06, AC07, AC10, AC13 |
| 06 must prove | P1 to P5 ([list](decisions/Google%20Drive%20access%20for%20the%20server/03-proof-for-06.md)) | S1 to S4 (same list) |

**Recommendation: keep the stored-token design.** It delivers what Pablo chose, "connect once", and fits 04's criteria as they stand. The sign-in token design means less server code, but connecting at nearly every visit and seven criteria rewritten. If Pablo prefers it, use a separate Connect popup, not consent at sign-in.
