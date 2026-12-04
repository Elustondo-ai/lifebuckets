# Sprint 006 design: where Google Drive access runs

This is ASFG-05's design for SPRINT-006, revised on 30 November 2026 to follow Pablo's choices: the Google Picker with the `drive.file` scope, a stored refresh token, all 36 scope paths, and 03's defaults. It is not built, and nobody has accepted it.
It is for the one signed-in owner, who connects Drive once, picks files in Google's Picker, and reads their name, type and modified time.
The flows are on [page 12](12-sprint-006-oauth-and-revocation.md). The [decision record](decisions/Google%20Drive%20access%20for%20the%20server/README.md) explains what was chosen.

```mermaid
flowchart LR
    subgraph browser["Owner's browser, /drive page"]
        panel["Drive panel"]
        picker["Google Picker<br/>iframe"]
        panel --> picker
    end
    subgraph run["Existing Cloud Run service"]
        check["Owner check,<br/>shared with chat"]
        drive["server/drive/<br/>OAuth, picked list,<br/>metadata reads"]
        check --> drive
    end
    grant[("Secret Manager:<br/>refresh token,<br/>picked list")]
    google["Google OAuth,<br/>Drive and Picker"]
    panel -->|"/api/drive/*<br/>Firebase ID token"| check
    drive <--> grant
    drive -->|"drive.file"| google
    picker -.->|"short-lived token<br/>from the server"| google
    classDef ours fill:#dbeafe,stroke:#1d4ed8,color:#1f2937
    class panel,check,drive ours
```

*Figure: Where the parts run. Blue parts are new or changed code. Hosting rewrites `/api/drive` to the existing service, and the chat path is unchanged.*

## Responsibilities

| Part | Responsible for | Never does |
| --- | --- | --- |
| Drive page: `app/routes/drive.tsx`, with the panel in `app/features/drive/`, linked from `home.tsx` | Connect in a popup; open the Picker; show the status, the picked files and a read; read by link; disconnect | Store or log the Picker token; call Drive itself |
| Owner check in `server/app.py` | Apply the chat's 401 and 403 rule to every endpoint the browser calls, using the existing `FirebaseVerifier` | Change `server/auth.py` |
| `server/drive/` package | State for the callback, code exchange, scope check, token refresh, the picked list, metadata reads, revocation; simulated Google and an in-memory store outside production | Write to Drive or Firestore; pass anything to the Assistant |
| Secret Manager grant secret | The refresh token, its granted scope and the picked list, as one JSON version | Reach the browser |
| `scripts/chatkit/deploy.py` | Create the grant secret and its IAM; bind the client secret; set the client ID, redirect address, Picker key and project number; accept the sprint branch | Create the OAuth client or API key (B5) |

## Interfaces

| Endpoint | Result |
| --- | --- |
| `GET /api/drive` | Connected or not, the picked files' ID, name and type, and the Picker settings: the API key and the project number, which are public values |
| `POST /api/drive/connect` | Google's consent address with a single-use `state` |
| `GET /api/drive/callback` | Google's redirect. It checks `state`, exchanges the code, checks the scope, stores the grant, and returns a page that closes the popup |
| `POST /api/drive/picker-token` | A fresh `drive.file` access token for the Picker, only for the owner. It is the one Google token the browser ever receives |
| `POST /api/drive/picked` | Adds the picked file ID to the list, then reads its metadata with the server's own token |
| `POST /api/drive/read` | Takes a file ID or a pasted link. Anything not on the picked list is refused before any Drive call; otherwise it returns name, type and modified time |
| `POST /api/drive/disconnect` | Revokes the grant at Google and destroys the stored grant and picked list |

Every answer carries the chat's `no-store` headers, and file IDs travel in request bodies, never in URLs. Without production Drive settings, these endpoints answer 503 and chat keeps working.
