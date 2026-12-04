# Connect popup, redirect fallback and the Picker token handoff

This page says what the Drive page does when the owner taps Connect or Pick. The server's side is on [page 13](13-drive-endpoints-connect.md) and [page 14](14-drive-endpoints-files.md).

```mermaid
sequenceDiagram
    participant P as Drive page
    participant S as Server
    participant G as Google
    Note over P: Connect opens a blank popup
    P->>S: connect, popup mode
    S-->>P: consent address
    P->>G: popup loads it, owner consents
    G->>S: callback, popup closes
    P->>S: status, every 3 s and on focus
    Note over P: Pick files
    P->>S: picker-token
    S-->>P: short-lived token
    P->>G: Picker: token, key, app ID
    G-->>P: picked file ID
    P->>S: picked, file ID
```

*Figure: Connecting once, then picking. The page never sees the code or the refresh token; it holds the Picker token only while the Picker is open.*

## Connect

1. In the click handler itself, before any `await`, the page calls `window.open('', 'lifebuckets-drive', 'popup,width=520,height=640')`, so the browser treats the popup as the owner's own action.
2. If it opened, POST connect with `mode: "popup"`, then load `url` in the popup. If the POST fails, close the popup and show the error.
3. The page shows "Waiting for Google…" with Cancel. It polls `GET /api/drive` every 3 seconds and when the window regains focus, for at most 10 minutes, the state's lifetime. It stops at `connected`, at Cancel or at the limit.
4. It does not rely on `window.opener` or `popup.closed`, because Google's pages may cut the link between the windows (unverified; 06's P5d).
5. **Redirect fallback.** If `window.open` returned nothing, POST connect with `mode: "redirect"` and call `location.assign(url)`. Google returns to `/drive#connect=<result>`. The page reads the result once, removes the fragment with `history.replaceState`, and shows it.
6. On a device that is not trusted, the sign-in lived in memory and is gone after the redirect, so the page says "Sign in on your life map to use Drive". After signing in, Drive reads Connected, because the grant was stored (03's SC-08).

## Pick: the Picker token handoff

1. On the first Pick, load `https://apis.google.com/js/api.js`, then `gapi.load('picker')`. No Google script loads with the page (AC01). The Picker types are declared in `app/features/drive/`; no package is added.
2. POST picker-token just before building the Picker. On 409 or any error, show the matching state and open nothing.
3. Build the Picker with `setOAuthToken(token)`, and `setDeveloperKey(apiKey)` and `setAppId(appId)` from the status response. Use one `DocsView` with `setIncludeFolders(true)` and `setSelectFolderEnabled(false)`, single selection, and a callback.
4. The token lives only in a local variable of that function. It never goes into React state, storage, cookies, an address, the console or an error report. The reference is dropped when the Picker reports `picked` or `cancel` (AC07).
5. On `picked`, POST picked with `docs[0].id` and update the list from the answer. On `cancel`, nothing changes.
6. If the token expires while the Picker is open, Google shows its error inside the Picker. Closing it and picking again fetches a new token.

## Depends on the spike

Steps 2 to 4 assume P1: the Picker accepts a token the server minted. If P1 fails, 06 sends the choice back to 05 and Pablo, and this section and the picker-token contract change ([overview](11-sprint-006-drive-specs.md#if-the-spike-fails)).
