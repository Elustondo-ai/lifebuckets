# Firebase verification

[Source: auth.py](auth.py) verifies a Firebase ID token for the declared environment only, and returns who signed in.

| Class | Responsibility | Collaborators |
| --- | --- | --- |
| `FirebaseVerifier(project)` | Accepts emulator tokens only for `demo-lifebuckets` at `127.0.0.1:9099`, and refuses any emulator for a live project. | `firebase_admin.auth` |
| `verify(token) -> uid` | Used by the Assistant route. | [app.py](app.md) |
| `claims(token) -> {uid, email, email_verified, provider}` | Used by the tracker routes. `provider` is `firebase.sign_in_provider`, such as `google.com` or `password`. | [app.py](app.md) `verified_email` |
| `AuthenticationError` | Raised for any refused token, with no detail from Firebase. | |

```mermaid
flowchart LR
    token["ID token"] --> v["FirebaseVerifier.claims"]
    v -->|"verify_id_token, in a thread"| fb["firebase_admin"]
    v --> c["uid, email, email_verified, provider"]
    c --> chat["Assistant: uid only"]
    c --> tracker["Tracker: verified email check"]
```

*Figure: One verification serves both routes; the tracker also needs the email claims.*

The returned claims never include the token. `email_verified` is true only when Firebase says exactly `true`.

```python
verifier = FirebaseVerifier("demo-lifebuckets")   # needs FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
claims = await verifier.claims(id_token)
```

**SPRINT-012.** `claims` also returns `auth_time`, the time of the user's last sign-in as a number, or None. Close account's start compares it with the last 5 minutes and answers `recent_sign_in_needed` when it is older (05's page 25; [membership.md](membership.md)).

**SPRINT-013.** `google_subject(uid)` reads the user's `providerData` through the Admin SDK and returns the `uid` of the `google.com` entry: Google's subject ID, the namespace of an OAuth ID token's `sub` (05's page 43). None when there is no Google sign-in or the lookup fails, so the caller refuses. A Firebase uid is never compared with it.
