# Sprint 006 spike: run guide for Pablo

> **Superseded on 30 November 2026.** This Drive spike never ran. The rescoped Sprint 006 reads and writes each user's own tracker sheet through the server's service account; see [page 11](11-sprint-006-rescope-proof.md). Pablo may delete the folder below.

Pablo approved the Google setup and the spike on 30 November 2026, relayed by the Team 001 lead. The script is ready in `/Users/pabloelustondo/lifebuckets-drive-spike-006/`, outside the repository: `spike.py`, with its page built in, and a short `README.md`. Nothing has run.
[Page 08](08-sprint-006-spike-plan.md) has the thresholds and stop rules, and [page 09](09-sprint-006-spike-setup.md) gives the reason for each setup step.

```mermaid
flowchart TB
    a["Console, in this order:<br/>G0 look, then G3, G1, G2, G5, G4"] --> b["Drive: G6 test folder"]
    b --> c["Terminal: set three values,<br/>start spike.py"]
    c --> d["Spike page: connect, pick,<br/>read the other file, revoke"]
    d --> e["Ctrl+C; check third-party access<br/>in the Google account"]
    e --> f["Screenshots to the team;<br/>06 records the result"]
```

*Figure: The whole run, from the console to the record. Only G0 leaves the project unchanged.*

## Console checklist, project `lifebuckets-bd43d`

| Step | Kind | Where and what |
| --- | --- | --- |
| G0 | Look only | Google Auth Platform, Overview and Audience: does a configuration exist? Note its user type, publishing status and test users, and the project number on the dashboard |
| G3 | Change | APIs and Services, Library: enable the Google Drive API and the Google Picker API |
| G1 | Change | Google Auth Platform, Data access: add `…/auth/drive.file` and save. If Audience says Testing, add the spike account as a test user. Leave the publishing status alone |
| G2 | Change | Google Auth Platform, Clients, Create client: a Web application named "LifeBuckets Drive", with redirect URI `http://localhost:8765/callback`. Save the client ID and secret in your password manager straight away |
| G5 | Change, optional | The same client's authorized JavaScript origins: `http://localhost:8765`. It is used only if P1 fails |
| G4 | Change | APIs and Services, Credentials, Create credentials, API key. Restrict it to the websites `http://localhost:8765/*` and `https://docs.google.com/*`, and to the Google Picker API |
| G6 | Change, in Drive | In the spike account: a folder holding the Google Docs "spike-picked" and "spike-not-picked" and one subfolder. Copy the address of "spike-not-picked" |

Older consoles call Google Auth Platform "OAuth consent screen"; the settings are the same.

## In your own terminal

The commands are in the folder's `README.md`. Set `SPIKE_CLIENT_ID` and `SPIKE_API_KEY`, type the secret hidden with `read -rs` (zsh), then run `python3 spike.py` and open exactly `http://localhost:8765`.

| Page step | Terminal shows | Pass looks like |
| --- | --- | --- |
| Start | `Spike ready`, and the project number from G0 | The page loads |
| 1 Connect | `code exchange: HTTP 200; refresh token received: yes`, then the scope | Google asks only about the Drive files you use with this app (screenshot). The page says P5a PASS |
| 2 Open the Picker | `refresh 1, token for the Picker: HTTP 200` | The subfolder opens but cannot be selected (screenshot). Picking "spike-picked" gives P1 PASS, then P2 PASS with its name and a separate token |
| 3 Read it | `files.get, unpicked file: HTTP 404` | P3 PASS |
| 4 Revoke | `revoke: HTTP 200`, then `HTTP 400 invalid_grant` | P4a PASS. LifeBuckets is gone from the account's third-party access page; note how many minutes that took |

A FAIL, a broader consent request or anything that looks like a token on screen means stop: revoke, then Ctrl+C. Ctrl+C also revokes a grant the script still holds.
Optional P4d: the next time you sign in to LifeBuckets with Google, note whether Google asks for consent again.

## Afterwards

Send the screenshots and terminal lines, with email addresses and file IDs hidden. 06 records the result in this folder, then the spike folder is deleted. Page 09 says what to keep in the console.
