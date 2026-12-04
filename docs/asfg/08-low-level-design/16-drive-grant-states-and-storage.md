# Drive grant states, storage and revocation

The server holds at most one grant for the owner: Google's refresh token, its granted scope and the list of picked files. This page specifies how the grant changes, where it lives and how it ends.

```mermaid
stateDiagram-v2
    [*] --> NotConnected
    NotConnected --> Connecting: connect
    Connecting --> Connected: callback stores the grant
    Connecting --> NotConnected: cancelled or failed
    Connected --> NotConnected: disconnect
    Connected --> NotConnected: invalid_grant
```

*Figure: The grant's states. "Connecting" exists only as a live state value; the stored grant is either present or absent. "Failed" covers a bad state, a failed exchange, a refused scope and expiry. Picks and reads keep the grant Connected, and both ways out of it delete the list too.*

## The stored record

`{"version": 1, "refreshToken": "…", "scope": "…", "connectedAt": "<ISO time>", "files": [{"id", "name", "mimeType", "pickedAt"}]}`, with at most 25 files.

| Store | Where the record lives | Used in |
| --- | --- | --- |
| `SecretManagerGrantStore` | Its own secret, for example `lifebuckets-drive-grant`, in the service's region | Production only |
| `MemoryGrantStore` | Server memory, one record per UID, lost on restart | Local runs and tests only |

- Interface: `load() -> Grant | None`, `save(grant)` and `delete()`. A storage failure raises `StoreUnavailable`, answered as 503 `store_unavailable`.
- Secret Manager: `load` returns the newest enabled version, and none means not connected. `save` adds a version, then destroys every older enabled version. `delete` destroys every enabled version.
- The calls use `httpx` with the runtime identity through `google-auth`, both already pinned. The runtime account has Secret Accessor and Secret Version Manager on this secret only.
- The grant is loaded on the first Drive request, not at import, and then cached. The cache is safe because Cloud Run runs at most one instance. The state values need that too, so deploy keeps `--max-instances=1`.
- After a production restart the grant and its list load again, with no new consent (AC13).

## Disconnect, step by step

1. Under the lock, clear the cache, the cached server token and the owner's live states, so reads answer `not_connected` at once.
2. POST the refresh token, in the form body, to `https://oauth2.googleapis.com/revoke`, with a 10-second timeout. Only a 200 counts as `confirmed`; any other status, a timeout or a network error is `unconfirmed`.
3. Delete the stored grant, whatever step 2 returned. If that fails, answer 503 `store_unavailable`; the next disconnect retries, because it reads the store.
4. Answer with Google's result. With `unconfirmed`, the page says Google did not confirm and asks the owner to check their Google account (AC05).

## When Google ends the grant

A refresh answering `invalid_grant` means the owner removed access at Google or the grant expired. Under the lock, and only if `connectedAt` still matches, the server deletes the grant and the list and answers `reconnect_needed` (AC06).
No marker is kept, so a later status call reads `not_connected`. The status call never contacts Google, so the change appears at the next read or Pick.

## Callback state values

A state is issued by connect and spent by the first callback that names it. It expires after 10 minutes, and is discarded when a sixth is issued, at disconnect and at restart.
A cold start between connect and callback therefore asks the owner to connect again. How long Cloud Run keeps an idle instance is unverified.
