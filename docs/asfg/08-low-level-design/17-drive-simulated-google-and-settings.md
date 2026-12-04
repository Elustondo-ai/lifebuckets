# Simulated Google and Drive settings

Tests and local runs never reach Google. This page specifies the Google interface, the simulated Google that replaces it, and the settings rules that keep the simulation out of production.

```mermaid
flowchart TD
    s["Server starts"] --> p{"Production?<br/>same rule as chat"}
    p -- yes --> any{"Any Drive<br/>setting present?"}
    any -- no --> off["Drive off:<br/>503 not_configured,<br/>chat unaffected"]
    any -- yes --> all{"All present,<br/>provider google?"}
    all -- no --> stop["Refuses to start"]
    all -- yes --> real["Real Google,<br/>Secret Manager store"]
    p -- no --> sim{"Provider unset<br/>or simulated?"}
    sim -- no --> stop
    sim -- yes --> fake["Simulated Google,<br/>memory store"]
```

*Figure: Start-up choices in `configured_app()`. Production never runs the simulation, and nothing outside production reaches real Google (AC07).*

## The Google interface

`server/drive/` defines one interface with two implementations, `GoogleOAuth` and `SimulatedGoogle`:
- `consent_url(state)`, `exchange(code)`, `refresh(refresh_token)`, `file_facts(access_token, file_id)` and `revoke(token)`.
- Errors: `GrantEnded` for `invalid_grant`, `TokenRejected` for a Drive 401, `FileRefused` for a Drive 403 or 404, and `GoogleUnavailable` for anything else.
- No method writes, downloads, exports or calls Sheets, so neither implementation can (AC08).

## Simulated Google

- **Consent.** It records the parameters the real address would carry, then returns the relative address `/api/drive/callback?state=<state>&code=<code>`, so the popup consents at once. A switch returns `error=access_denied` instead.
- **Canaries** that the leak scan looks for: refresh tokens `sim-refresh-<n>`, access tokens `sim-access-<n>`, the client secret `sim-client-secret` and the file name `sim-file-name`.
- **Switches:** grant another scope, omit the refresh token, end the grant so later refreshes raise `GrantEnded` and earlier access tokens raise `TokenRejected`, and fail the revocation.
- **Files.** `sim-file-1` is a picked Google Sheet named `sim-file-name`; `sim-file-2` exists but was never picked; `sim-folder-1` is a picked folder. `file_facts` refuses anything not picked, as `drive.file` would.
- **Record.** Every call is recorded with its kind, scope and resource, so a test can show that a refused request made no Google call.
- **Browser switch.** Only while the simulation runs, `POST /api/drive/simulated` with `{"endGrant": true}` or `{"revoke": "fail"}` sets the switches for the browser journey. It sits behind the owner check and otherwise does not exist.
- **Picker.** Browser tests route `https://apis.google.com/js/api.js` to a stand-in in `e2e/drive/`, which records the token it receives and returns `sim-file-1`.

## Settings

| Setting | Production | Local and test |
| --- | --- | --- |
| `DRIVE_PROVIDER` | `google` | Unset or `simulated` |
| `DRIVE_CLIENT_ID` | The OAuth client ID, a public value | Not used |
| `DRIVE_CLIENT_SECRET` | From Secret Manager through `--set-secrets` | Not used; no real secret exists |
| `DRIVE_REDIRECT_URI` | The Hosting site's `/api/drive/callback` | Not used |
| `DRIVE_PICKER_API_KEY`, `DRIVE_APP_ID` | The restricted key and the project number, both public | Fixed fake values |
| `DRIVE_GRANT_SECRET` | The grant secret's resource name | Not used |

`configured_app()` checks these before it creates any client, as it does for chat. In production it refuses the simulated provider, the memory store and an incomplete set. Outside production it refuses `google`.
`scripts/chatkit/run.py` needs no change: outside production Drive defaults to the simulation, as chat does.
