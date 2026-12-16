# Registration

[Source: registration.ts](registration.ts) reads and creates the LifeBuckets registration, apart from the Google sign-in (UI model page 14, 05's page 25). A sign-in alone writes nothing. The page reads `GET /api/registration` first, and only Register creates a membership. Every later request carries the page's regId in the `X-LifeBuckets-Registration` header; the server answers 403 `not_registered` without a membership and 409 `membership_changed` for a missing or different regId (T2, `54814b4`).

```mermaid
stateDiagram-v2
    direction LR
    [*] --> none: Google sign-in
    none --> local: Register (request key)
    local --> linked: Connect Google Drive
    linked_no_folder --> linked: folder step at Close day
    local --> none: Close account
    linked --> none: Close account
```

*Figure: The four states `GET /api/registration` answers. A closed account returns to `none`, and its old regId is refused.*

| Name | Contract |
| --- | --- |
| `Registration` | `{state, regId, driveAllowed, formerLink, local}`, plus `flow: 'four_steps'` and `integrationAddress` in SPRINT-013's Connect. GET answers the first four; `local` holds the membership's content-free markers once `recordLocal` has read them. |
| `parseRegistration` | Throws unless the state is known and a regId is present exactly when registered. Reads `local`, the markers (ec4500f), or null for a non-member. |
| `readRegistration(call)` | `GET /api/registration`; offline and refusals throw `RegistrationError` with the code. |
| `register(call, key)` | `POST /api/register {requestKey}`. The same key returns the same regId. A member's 409 `already_registered` answers `already: true`, and the page continues as Log in. |
| `recordLocal(call, report)`, `parseMarkers` | `POST /api/registration/local {started?, snapshotDay?, snapshots?}`, best effort: `started` at the first local write, each local close's day and count, or `{}` to only read. It answers `{started, snapshotDay, snapshots}`, as GET does, read as `{startedAt, snapshotDay, snapshotCount}`, or null when it failed. |
| `REG_HEADER`, `SIGN_OUT_CODES` | The header, and `not_registered` and `membership_changed`, after which the page signs out. |

These names are T2's, as 09 built them. Tests: [registration.test.md](registration.test.md).
