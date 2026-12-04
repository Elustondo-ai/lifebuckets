# What 06 must prove with the real OAuth client

Pablo chose the Picker with `drive.file`, noting "Needs proving". This page lists exactly what the stage 06 proof of concept must show before Sprint 006 code depends on it.
Each check needs the real Google OAuth client, the Picker API key and a Drive account used only for testing, all set up under B5 with Pablo's approval. Local simulation cannot answer any of them.

```mermaid
flowchart LR
    p1["P1 Picker opens<br/>with a server token"] --> p2["P2 Server reads<br/>a picked file"]
    p2 --> p3["P3 Unpicked file<br/>refused by Google"]
    p2 --> p4["P4 Revoke and<br/>reconnect"]
    p1 --> p5["P5 Consent and<br/>publishing"]
    p2 -.->|"if it fails"| back["Back to drive.readonly,<br/>option A or B"]
    classDef must fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    class p1,p2 must
```

*Figure: The order of the checks. P1 and P2, in red, decide whether the chosen approach works at all. If P2 fails, the decision goes back to Pablo.*

| # | What to prove | Pass when |
| --- | --- | --- |
| P1 | The Picker accepts an access token the server refreshed from its stored grant, with the API key and the project number as the app ID | The Picker opens on the site and returns the picked file's ID |
| P2 | A later server token, refreshed separately from the same grant, reads the picked file's name, type and modified time | `files.get` succeeds from the server |
| P3 | The same server token cannot read a file the owner did not pick | Google refuses it. LifeBuckets' list refuses it earlier anyway |
| P4a | Revoking the refresh token at `/revoke` ends the grant | Refreshing returns `invalid_grant`, and LifeBuckets disappears from the Google account's list |
| P4b | Removing access in the Google account ends the grant | Refreshing returns `invalid_grant`; record how long it takes |
| P4c | After reconnecting without picking again, previously picked files | Record whether the server can still read them. LifeBuckets clears its list either way |
| P4d | The effect of revocation on Google sign-in in the same project | Record whether the next sign-in asks for consent again |
| P5a | Consent asks only for `drive.file`, and the granted `scope` is exactly that | The token response's `scope` lists only `drive.file`; record any sign-in scopes |
| P5b | With the app "In production" and no brand verification, the consent screen shows no unverified-app warning | Screenshot of the consent screen |
| P5c | Folders cannot be picked with the chosen DocsView settings | No folder is selectable |
| P5d | A popup connect returns to the page, and the page notices | The status reads Connected without a reload |

## If Pablo chooses the sign-in token design instead

These replace P1, P2, P4a and P5a for the [sign-in token design](../../16-sprint-006-sign-in-token-option.md). P3, P4b to P4d, P5b and P5c still apply.

| # | What to prove | Pass when |
| --- | --- | --- |
| S1 | Re-running the Firebase popup with `drive.file` added to a signed-in owner asks only for Drive | The result's `accessToken` works for Drive; the sign-in session is unchanged |
| S2 | The Picker accepts that token, and the server reads the picked file with the same token passed to it | `files.get` succeeds from the server |
| S3 | What renewing the token after expiry or a reload costs the owner | Record whether the popup shows Google's consent screen again |
| S4 | Revoking that token ends the Drive access | Drive refuses the token; record the effect on the next sign-in |

## Not for 06

The 7-day Testing expiry and the six-month expiry are documented, so they need no proof. Publishing "In production" removes the first.
A refresh token kept for weeks cannot be shown within a spike; the hosted check (AC10) and later use will show whether it holds.
