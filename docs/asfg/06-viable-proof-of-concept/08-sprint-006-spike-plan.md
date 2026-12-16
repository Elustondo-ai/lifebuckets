# Sprint 006 spike: method, thresholds and stop rules

> **Superseded on 30 November 2026.** This Drive spike never ran. The rescoped Sprint 006 reads and writes each user's own tracker sheet through the server's service account; see [page 11](11-sprint-006-rescope-proof.md).

This is the plan for the spike decided on [page 07](07-sprint-006-poc-decision.md). It tests that page's hypothesis once, on Pablo's computer, against the real Google. Pablo approved it on 30 November 2026, and nothing has run yet. The [run guide](10-sprint-006-spike-run-guide.md) has the steps.

```mermaid
sequenceDiagram
    participant B as Pablo's browser
    participant S as Spike script
    participant G as Google
    B->>G: consent to drive.file, offline
    G->>S: code and state
    S->>G: exchange the code
    S->>G: refresh 1
    S-->>B: token for the Picker
    B->>G: pick a file in the Picker (P1)
    B->>S: picked file ID
    S->>G: refresh 2, then files.get (P2)
    S->>G: files.get, unpicked file (P3)
    S->>G: revoke, then refresh (P4a)
```

*Figure: The whole session, on `http://localhost:8765`. The grant stays in the script's memory. Refresh 2 yields a separate token, so P2 shows that access to the file belongs to the grant, not to the Picker's token.*

## Permitted paths and data

- **Code:** one Python script of about 160 lines using only the standard library, with its page built in (about 50 more), in `/Users/pabloelustondo/lifebuckets-drive-spike-006/`, outside the repository. It is deleted once the result is recorded. No package is installed, and no repository file changes except pages in this folder.
- **Google:** only the items on [page 09](09-sprint-006-spike-setup.md), and only the calls in the figure. There is no write, download or export, and `files.get` asks only for `id,name,mimeType,modifiedTime`.
- **Drive data:** a test folder holding two dummy files and one subfolder, in a Google account Pablo chooses. Nothing else is opened.
- **Secrets:** the client secret reaches the script only through an environment variable that Pablo sets in Pablo's own terminal. Tokens stay in the script's memory. The script prints each call's purpose and HTTP status, the granted scope and whether the two tokens differ, but never a token or the secret.

## Thresholds

| Check | Pass when | If it fails |
| --- | --- | --- |
| P1 | The Picker opens with the server's token, the API key and the project number, and returns one picked file ID | Stop after at most two setup fixes (the key's site list, the app ID, the enabled APIs). With G5 approved, try the browser token once so that P2 is still answered |
| P2 | Refresh 2 gives a different token, and `files.get` with it returns 200 and the dummy file's name | Stop. Back to Pablo: `drive.readonly`, 05's options A or B |
| P3 | `files.get` on the unpicked file returns anything other than 200 (404 expected) | LifeBuckets' list still refuses it (AC03); 05 corrects "Google enforces per-file access" |
| P5a | The token response's `scope` is exactly `https://www.googleapis.com/auth/drive.file` | 05 and 04 revisit the callback's scope check and AC02 |
| P5c | The subfolder opens but cannot be picked | 08 adds a server-side refusal of folders |
| P4a | Revoke answers 200, the next refresh returns `invalid_grant`, and LifeBuckets leaves the account's third-party access list | AC05's "Google did not confirm" path covers it; record the delay |

## Stop at once if

- Google's screen asks for more than access to the files the owner picks: cancel the consent and take a screenshot.
- A token, the secret or file content appears on the page, in browser storage, in the console, in the terminal or in a log. Revoke, and Pablo replaces the client secret.
- A step would need a deployment, a Cloud Run, IAM or billing change, a Drive write, or any Google change Pablo did not approve.
- Two hours pass after setup, or Pablo says stop. The run is recorded as inconclusive.

Every session ends by revoking the grant and stopping the script, whatever the outcome.
