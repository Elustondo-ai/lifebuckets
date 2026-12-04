# Google facts behind the design

These Google pages were fetched and read on 30 November 2026, in three passes; none showed a last-updated date. The design relies only on the facts under "Confirmed".
Everything under "Unverified" goes to 06 ([what 06 must prove](03-proof-for-06.md)) or to 11 for B5 before anyone depends on it.

```mermaid
flowchart LR
    docs["Google pages,<br/>read 30 Nov 2026"]
    ok["Confirmed:<br/>shapes the design"]
    open["Unverified:<br/>06 or 11 checks"]
    docs --> ok
    docs -.-> open
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef warn fill:#fef3c7,stroke:#b45309,color:#1f2937
    class ok ok
    class open warn
```

*Figure: How Google behavior is treated. Only confirmed facts shape the design; the rest is listed for proof.*

## Confirmed on the pages read

- **`drive.file`.** It is non-sensitive, and Google recommends it. It covers files the user opens or shares with the app through the Picker, and allows creating and modifying them. `drive.readonly` is restricted. [Drive scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth).
- **Picker.** Enable the Google Picker API. Supply an OAuth access token with `drive.file`, a developer key, and the Cloud project number as the app ID "to allow the app to access the user's files". A key restricted to websites must include `https://docs.google.com/*`, where the iframe is hosted. DocsView has `setIncludeFolders` and `setSelectFolderEnabled`. Sources: [web Picker](https://developers.google.com/workspace/drive/picker/guides/web-picker) and its DocsView reference.
- **Web-server flow.** `state` is recommended against forged requests, and `access_type=offline` returns a refresh token. Refreshing is a POST to `https://oauth2.googleapis.com/token`, and `invalid_grant` means the token "may have expired or has been invalidated". `expires_in` is the remaining lifetime; no fixed value is given. Source: [OAuth for web server apps](https://developers.google.com/identity/protocols/oauth2/web-server).
- **Revocation.** A POST to `https://oauth2.googleapis.com/revoke`, with an access or a refresh token. Revoking an access token also revokes its refresh token. It "removes all OAuth 2.0 scopes previously granted to a project", for all clients in that project, and it "might take some time". Source: the same page.
- **Expiry.** In Testing status, authorizations expire seven days after consent, including refresh tokens, unless only sign-in scopes are requested. A grant also ends after six months unused, and older tokens stop beyond 100 per account per client. A Personal audience avoids the cap and the expiry, but only the creator can authorize. Sources: [OAuth overview](https://developers.google.com/identity/protocols/oauth2) and [app audience](https://support.google.com/cloud/answer/15549945).
- **Verification.** An app with only non-sensitive scopes need not be verified; brand verification is needed to show its name and logo. The unverified-app warning is described only for sensitive and restricted scopes. Source: [verification](https://support.google.com/cloud/answer/13463073).
- **Firebase Google sign-in.** `addScope` adds a scope to sign-in, and `credentialFromResult(result).accessToken` returns Google's access token after a popup or a redirect. `OAuthCredential` exposes only `accessToken`, `idToken` and `secret`, and no Google refresh token is documented. Sources: [Google sign-in for the web](https://firebase.google.com/docs/auth/web/google-signin) and the [OAuthCredential reference](https://firebase.google.com/docs/reference/js/auth.oauthcredential).
- **Secret Manager.** Secret Accessor (`versions.access`) and Secret Version Manager (`versions.add`, `destroy`, `disable`) can each be granted on a single secret. Source: [access control](https://docs.cloud.google.com/secret-manager/docs/access-control).

## Unverified

- Whether a server token from the same client can read files picked in the Picker, whether `setOAuthToken` accepts a token minted on the server, and whether DocsView hides folders.
- Whether sign-in scopes are merged into the granted scope; what the consent screen shows for an app without brand verification.
- What revocation does to per-file grants, and to Firebase's Google sign-in in the same project.
- Whether the opener can see the popup close, given Google's pages' window policies; the access token's real lifetime.
- Whether Firebase keeps or refreshes Google's access token, whether `reauthenticateWithPopup` can add a scope later, and which OAuth client and default scopes its Google provider uses.
- How long Cloud Run keeps an idle instance, and whether Hosting passes query strings through to Cloud Run.
