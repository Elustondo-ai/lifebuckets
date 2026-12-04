# SC-09 Stop Google Drive access, from LifeBuckets or from Google

The connection lasts across visits, so the owner must be able to take it back at any time and see that it has stopped. They can disconnect inside LifeBuckets, or remove LifeBuckets in their Google account. Google can also end a stored connection by itself. Whichever happens, LifeBuckets ends up reading nothing until the owner connects and picks files again.
Illustrates the proposed [UC-10 Connect Google Drive](02-use-cases.md) in the [system model](01-system-model.md). **Status: not built** (SPRINT-006). It continues [SC-08](14-scenario-connect-google-drive.md). Revised on 30 November 2026 for Pablo's decision on a stored connection.

```mermaid
stateDiagram-v2
    accTitle: Lifecycle of the owner's stored Google Drive connection
    accDescr: Not connected becomes Connected after the owner connects and consents. Connected lasts across visits while files are picked and read. Disconnecting returns to Not connected with picked files cleared. Removal at Google, or Google ending the stored connection, leads to Reconnect needed at the next contact with Google, and connecting again starts with nothing picked.
    [*] --> NotConnected
    NotConnected --> Connected: owner connects and consents at Google
    Connected --> Connected: later visits, pick, read, or be refused
    Connected --> NotConnected: owner disconnects, picked files cleared
    Connected --> ReconnectNeeded: removed or ended at Google, seen at next contact
    ReconnectNeeded --> Connected: owner connects again, nothing picked yet
```

*Storyboard of the connection states the owner sees. A concept drawing of proposed behavior, not a capture of the app. The page itself is shown in SC-08's [mockup](images/drive-panel-mockup.svg).*

## Setting

- **Actors:** the owner; Google, which holds the stored grant and can end it; Firebase Authentication.
- **Trigger:** the owner taps Disconnect; or removes LifeBuckets from the apps with access in their Google account; or Google stops honoring the stored connection.
- **Preconditions:** Drive is connected and at least one file is picked, as in SC-08.

## Main flow A: disconnect in LifeBuckets

1. The owner taps Disconnect. The app asks: "Disconnect Google Drive? LifeBuckets will forget the files you picked and stop reading them."
2. The owner confirms. The status reads "Not connected", and the picked-files list is empty. This holds on every later visit.
3. The owner pastes the link of a file they had picked and taps Read. The page says Drive is not connected.
4. In their Google account, the owner no longer finds LifeBuckets among the apps with access.

*Considered and not chosen:* moving Drive consent into Google sign-in. Pablo chose the stored-token design on 30 November 2026.

## Main flow B: access removed at Google

1. In their Google account, the owner removes LifeBuckets' access.
2. The next time the page contacts Google, for a read or for the Picker, it says access was removed in the Google account and offers to connect again. It shows no earlier result, and the picked-files list is cleared.
3. Connecting again goes through Google's consent screen, and the owner picks files again.

## When Google ends the connection

A stored connection can stop working without the owner doing anything. Google's documentation says this happens after six months unused, and **after seven days while the Google project is in testing**. The owner then sees flow B's reconnect state. If the project stays in testing, "connect once" becomes "reconnect every week" (B5, for Pablo).

## Alternatives and failures

- **Offline when disconnecting:** the page says disconnecting needs a connection, and nothing changes.
- **The next Google sign-in** after a disconnect or a removal may show Google's consent screen again, because sign-in uses the same Google project. 06 will check (P4d).
- **Google does not confirm the revocation:** LifeBuckets still deletes its stored connection and the picked files. It then says Google may still list LifeBuckets and points to the Google account setting.

## Observable outcome

After any of these paths, LifeBuckets reads nothing, shows nothing from Drive and keeps no picked file until the owner connects and picks again. After flow A, Google's own list of connected apps no longer includes LifeBuckets.
Pablo decided that disconnecting clears all picked files. This page applies the same rule to every lost connection, so that reconnecting is always a fresh, explicit start.
Commitments shown: S006-DISCONNECT (flow A), S006-REVOKE (flow B) and the "sees access stop" part of S006-HOSTED (flow A, steps 3 and 4).
