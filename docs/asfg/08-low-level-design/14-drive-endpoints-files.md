# Drive endpoints: Picker token, picked files, read and disconnect

The other four contracts. Each needs the owner's ID token and follows the [shared rules](12-drive-endpoint-rules.md). A "server token" is an access token the server refreshes from the stored grant and caches in memory until one minute before Google's `expires_in`.

```mermaid
flowchart LR
    pt["picker-token"] --> fresh["New refresh,<br/>never cached"]
    pk["picked"] --> fg["files.get with<br/>the server token"]
    rd["read"] --> lst{"On the<br/>picked list?"}
    lst -- no --> nop["403 not_picked,<br/>no Google call"]
    lst -- yes --> fg
    dc["disconnect"] --> rv["Revoke, then<br/>delete the grant"]
    fresh & fg -.->|"invalid_grant"| clr["Delete grant and list:<br/>409 reconnect_needed"]
    classDef gate fill:#fef3c7,stroke:#b45309,color:#1f2937
    class lst gate
```

*Figure: What each endpoint asks of Google. The amber check refuses an unpicked file, by ID or by link, before any Google call (AC03).*

## POST /api/drive/picker-token

- Input `{}`. Not connected: 409 `not_connected`.
- Refreshes from the grant on every call and never caches or reuses the result, so the Picker never holds the server's own token.
- 200 `{"accessToken": "<token>", "expiresIn": <seconds, at most 3600>}`. No other response ever carries a Google token, and this one is never logged (AC07).

## POST /api/drive/picked

- Input `{"fileId": "<id>"}`, matching `^[A-Za-z0-9_-]{10,200}$`, taken from the Picker's result. Not connected: 409. A new ID when 25 files are already picked: 409 `list_full`.
- Calls `files.get` with `fields=id,name,mimeType,modifiedTime` and `supportsAllDrives=true`. If Google refuses (403 or 404), the answer is 422 `not_accessible` and nothing is added.
- A folder (`application/vnd.google-apps.folder`) gets 422 `folder_refused` and is not added, even if the Picker let one through (P5c).
- Otherwise it adds or updates `{id, name, mimeType, pickedAt}` under the lock and answers 200 `{"file": {"id", "name", "mimeType"}}`.
- The server cannot tell that an ID came from the Picker. The guard is Google's `drive.file` rule, which refuses files the owner never picked (P3); the page calls this endpoint only from the Picker's callback.

## POST /api/drive/read

- Input: exactly one of `{"fileId": "<id>"}` or `{"link": "<address of at most 2048 characters>"}`.
- A link must be `https://drive.google.com/file/d/<id>/…`, `https://drive.google.com/open?id=<id>` or `https://docs.google.com/<kind>/d/<id>/…`; otherwise 400 `invalid_link`.
- Not connected: 409 `not_connected`, by ID or by link, including after a disconnect. Not on the list: 403 `not_picked`. Neither calls Google.
- Then `files.get` as for picked, and never `alt=media`, an export or any other field. If Google refuses: 422 `not_accessible`, and the file stays on the list.
- 200 `{"file": {"id", "name", "mimeType", "modifiedTime"}, "readAt": "<server ISO time>"}`. A read changes nothing stored.

## POST /api/drive/disconnect

- Input `{}`. It reads the store, not the memory cache, so a retry after a failed deletion finishes the job.
- Nothing stored: 200 `{"state": "not_connected", "google": "not_needed"}`.
- Otherwise it runs the steps on [page 16](16-drive-grant-states-and-storage.md#disconnect-step-by-step). The answer is 200 `{"state": "not_connected", "google": "confirmed"}` or `"unconfirmed"`, or 503 `store_unavailable` if deletion fails.

## When Google refuses the grant

If Drive answers 401 to the cached server token, the server drops that token, refreshes once and repeats the call once; this is the only retry.
On any refresh, `invalid_grant` deletes the grant and the list under the lock and drops the cached server token. The answer is 409 `reconnect_needed`, with no file details (AC06). Any other Google failure answers 502 `google_unavailable` and changes nothing.
