# Drive endpoints: shared rules

These rules apply to all seven Sprint 006 Drive endpoints, which join the existing Python service under `/api/drive`. Each endpoint's contract is on [page 13](13-drive-endpoints-connect.md) or [page 14](14-drive-endpoints-files.md).
They make 05's [design](../05-high-level-design-and-architecture/11-sprint-006-drive-design.md) precise. Nothing here is built, and nobody has reviewed it.

```mermaid
flowchart TD
    r["Request to /api/drive"] --> v{"Sign-in verifier<br/>configured?"}
    v -- no --> n1["503 not_configured"]
    v -- yes --> cb{"The callback?"}
    cb -- yes --> st["State check only,<br/>page 13"]
    cb -- no --> t{"Valid Firebase<br/>ID token?"}
    t -- no --> e401["401 signed_out"]
    t -- yes --> o{"The owner?"}
    o -- no --> e403["403 restricted"]
    o -- yes --> d{"Drive<br/>configured?"}
    d -- no --> n2["503 not_configured"]
    d -- yes --> b{"Body valid,<br/>under 4 KB?"}
    b -- no --> e400["413 or 400"]
    b -- yes --> ep["Endpoint logic:<br/>Google is called<br/>only from here on"]
```

*Figure: The order of checks for every browser call. No Google call and no stored change happen before the owner check passes (AC04).*

## Requests and responses

- `GET /api/drive` and `GET /api/drive/callback`; every other endpoint is `POST` with a JSON object body of at most 4 KB (413 `too_large`, otherwise 400 `invalid_request`).
- Browser calls send `Authorization: Bearer <Firebase ID token>`, fetched just before each call with the existing `getChatToken()`. The check is the chat's: `FirebaseVerifier.verify` and `allowed_owner`, so `server/auth.py` and `app/data/client.ts` do not change.
- File IDs and links travel only in request bodies, never in LifeBuckets addresses.
- Every response carries the chat's headers, `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`.
- An error is `{"error": "<plain sentence>", "code": "<code>"}`. The page picks its state from `code`, not from the status alone, avoiding the chat's misleading messages ([Assistant errors](09-assistant-errors-and-configuration.md)).

| Status | Codes |
| --- | --- |
| 400 | `invalid_request`, `invalid_link` |
| 401 | `signed_out` |
| 403 | `restricted`, `not_picked` |
| 409 | `not_connected`, `already_connected`, `reconnect_needed`, `list_full` |
| 413 | `too_large` |
| 422 | `folder_refused`, `not_accessible` |
| 429 | `rate_limited`: more than 20 requests a minute to connect, picker-token, picked, read and disconnect together |
| 502 | `google_unavailable`: Google did not answer within 10 seconds, or answered unexpectedly |
| 503 | `not_configured`, `store_unavailable` |

## Server rules

- Google calls have a 10-second timeout and no retries, apart from one refresh after Drive rejects a cached token ([page 14](14-drive-endpoints-files.md#when-google-refuses-the-grant)). Google's response bodies are never logged or returned.
- One `asyncio.Lock` serializes every change to the stored grant. A change first checks that the grant's `connectedAt` is still the one its request started with; otherwise it answers 409 `not_connected`. A pick or a clean-up therefore cannot revive a grant that a disconnect removed.
- Logs go to the `lifebuckets.drive` logger: request ID, endpoint, outcome code, the Google calls made and the duration. A refresh logs `drive token refreshed`, which AC10's record uses.
- No log line holds a token, an authorization code, a state value, the client secret, a file ID, a file name or a link.
- The Drive code never imports the chat server, its provider or its store, nor Firestore (AC08, AC12).
