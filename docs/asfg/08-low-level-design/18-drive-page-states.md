# The Drive page and its states

The signed-in owner uses the Drive page at `/drive`. When the map is ready, a "Drive" link sits beside "Assistant ↗". The page shows whether Drive is connected, the picked files and the last read, and says why anything was refused.

![Concept mockup of a phone page titled "Google Drive", under an amber banner reading "Concept mockup · not implemented · sample names". A card shows "Connected" with a Disconnect button. Under "Picked files", one Google Sheets file has a Read button, followed by "+ Pick files in Google Drive". A green card shows the file's name, type and modified time. Under "Read a file by link", a pasted link has produced a red refusal: "Not picked. LifeBuckets reads only files you picked."](../03-system-model-and-use-cases/images/drive-panel-mockup.svg)

*Concept mockup by 03 Use Cases for SC-08, not a screenshot; the page is not built. This specification adopts its layout and wording.*

```mermaid
stateDiagram-v2
    [*] --> Loading
    Loading --> NotConnected: not connected
    Loading --> Connected: connected
    NotConnected --> Connecting: Connect
    Connecting --> NotConnected: Cancel or failure
    Connecting --> Connected: Google done
    Connected --> NotConnected: Disconnect
    Connected --> ReconnectNeeded: access ended
    ReconnectNeeded --> Connecting: Connect
```

*Figure: The main states. Signed out and Restricted end the page after Loading; Offline and Unavailable can replace any state; read results and refusals appear inside Connected.*

| State | When | The owner sees |
| --- | --- | --- |
| Loading | Session or status loading | "Opening Drive…" |
| Signed out | No session, or `signed_out` | "Sign in on your life map to use Drive." and a link to the map |
| Restricted | `restricted` | "Drive is restricted to the personal owner." |
| Not connected | Status `not_connected` | "Not connected"; that LifeBuckets reads only the files picked and never changes Drive; that Google's screen may mention changing picked files; Connect Google Drive |
| Connecting | Popup or redirect under way | "Waiting for Google…" and Cancel |
| Connected | Status `connected` | "Connected", Disconnect, the picked files each with Read, "Pick files in Google Drive" and "Read a file by link" |
| Read result | Read answered 200 | Name, type, modified time and "Read from Google Drive just now"; no contents |
| Refused | `not_picked`, `invalid_link`, `not_accessible`, `folder_refused` or `list_full` | "Not picked. LifeBuckets reads only files you picked." · "That is not a Google Drive file link." · "Google Drive did not let LifeBuckets read this file. It may have been deleted or moved." · "Folders cannot be picked. Pick a file." · "You have picked 25 files. Disconnect to start again." |
| Reconnect needed | `reconnect_needed` | "Google Drive access was removed in your Google account or has ended. Connect again to pick files." The list and the earlier result are cleared |
| Google did not confirm | Disconnect answered `unconfirmed` | Not connected, plus "Google did not confirm that it removed LifeBuckets' access. Check the apps with access in your Google account and remove LifeBuckets if it is still listed." |
| Offline | `navigator.onLine` is false, or a request cannot reach the server | "Drive needs a connection. Nothing read earlier is shown." Buttons are off; Disconnect says it needs a connection and changes nothing |
| Unavailable | 502, 503 or an unknown code; 429 | "Google Drive is unavailable right now. Try again." · for 429, "Too many requests. Wait a minute and try again." |

## Rules

- Disconnect asks first: "Disconnect Google Drive? LifeBuckets will forget the files you picked and stop reading them." (03's SC-09).
- The last read result lives only in the panel's memory. It is cleared on every state change and when the page unloads, and never saved to storage, cookies or an address. No file detail reaches the Assistant (AC12).
- On load the page makes one call, `GET /api/drive`, and no Google request (AC01).
- `app/routes/drive.tsx` follows `assistant.tsx`: it boots the client, waits for `phase: "ready"` and renders the panel from `app/features/drive/`.
