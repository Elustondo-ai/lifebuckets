# Options compared

At commit `0ec542d` the Python service verifies the owner's Firebase ID token for chat, stores nothing durable, holds one secret and runs at most one instance.
Pablo chose option C with option B's lifetime on 30 November 2026. The original four options are kept for the record, followed by the two choices that remained for ASFG-05. Google facts are as read that day ([sources](02-google-facts.md)).

```mermaid
quadrantChart
    x-axis Less code --> More code
    y-axis Commitment change --> Commitments kept
    quadrant-1 Kept, larger
    quadrant-2 Kept, smaller
    quadrant-3 Change, smaller
    quadrant-4 Change, larger
    A memory only: [0.35, 0.8]
    B stored token: [0.6, 0.8]
    C Picker plus stored token: [0.8, 0.3]
    D service account: [0.1, 0.2]
```

*Figure: The options by code size and fit with the original commitments. Positions are relative judgments. Pablo chose C with a stored token and a reworded AC07.*

| Option | First-pass assessment | Outcome |
| --- | --- | --- |
| A. `drive.readonly`, held in memory | Least code, but a restricted scope, and a reconnect at every visit | ASFG-05's recommendation, not chosen |
| B. `drive.readonly`, stored refresh token | All commitments kept; token stored at rest | Lifetime chosen; scope not chosen |
| C. `drive.file` with the Picker | Google enforces per-file access; needs a browser token, so AC07 must change | **Chosen**, with a stored token |
| D. Files shared with a service account | Smallest, but no consent screen and no grant to revoke | Not chosen |
| E. `drive.file` through the Firebase Google sign-in | Assessed later, on [page 16](../../16-sprint-006-sign-in-token-option.md). No refresh token, so a popup on most visits, and seven criteria to rewrite | Raised by Pablo; considered and not chosen |

## Where the Picker token comes from

| | Issued by the server from the stored grant (recommended) | Obtained in the browser |
| --- | --- | --- |
| How | `POST /api/drive/picker-token` refreshes and returns an access token | Google's sign-in script (`initTokenClient`), as in Google's sample |
| Browser needs | The Picker script only | The Picker and sign-in scripts, the client ID, and the site as an authorized origin |
| Owner sees | No extra Google step after connecting | A Google popup each time they pick, maybe silent; unverified |
| Risk | The token passes through one LifeBuckets response. Whether the Picker accepts a server-minted token is unverified | The token never touches the server, but has the same power |

## Where the refresh token lives

| | Secret Manager (recommended) | Firestore, server-only document |
| --- | --- | --- |
| Access for the service | Secret Accessor and Secret Version Manager on that one secret | Project-wide Firestore access, so it could also write the life map |
| Scope | Fits the 36 paths | Adds the conditional rules tests, which are not in the 36 |
| Local and test runs | In-memory store | Firestore emulator |
| Writes | A new version on connect, pick and disconnect; the previous version destroyed | One document |

## Limits of this evidence

Nothing was prototyped, and no Google console was opened. [What 06 must prove](03-proof-for-06.md) lists the checks to make with the real OAuth client.
