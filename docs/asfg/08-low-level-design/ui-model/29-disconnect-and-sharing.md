# Disconnect and Close account: the sharing stays until it's gone

Disconnect Google and Close account revoke the member's file permission at Google. The folder's sharing with the integration account, though, is the user's own setting in Drive. This page models what follows, in both versions of Q8: "sharing still on" until a check finds the share gone, then "fully disconnected". [Page 23](23-drive-access-events.md) keeps the three events, and [page 19](19-closing-an-account.md) keeps Close account's confirmations.

**Status.** ASFG-08's UI Model proposal of 13 December 2026 for SPRINT-013. Planning only: not reviewed, not built. It follows GUI 36, 05's page 43, 03's US11, US15 and US16, and 04's S013-AC12. Pablo's earlier line applies to every state, as 07's [page 45](../../07-planning/45-sprint-013-owner-answers-and-decisions.md) relays it: "Never promise that unregistering revokes Google sharing". Q8, who ends the share, is **Open for Pablo**, so both versions are modelled. The rest is **Proposed** by 08 or **Open**.

```mermaid
stateDiagram-v2
    direction LR
    state "Sharing still on" as stillon
    state "Fully disconnected" as gone
    connected --> disconnecting: Disconnect, confirmed
    disconnecting --> connected: revoke_failed, nothing changed
    disconnecting --> stillon: grant revoked, version (a)
    disconnecting --> removing: grant revoked, version (b)
    removing --> gone: share removed and checked
    removing --> stillon: sharing_remove_failed
    stillon --> gone: a check finds no access
    stillon --> connected: Reconnect, step 4 only
    gone --> connected: Reconnect, steps 2 to 4
```

*Figure: After Disconnect Google. The member stays `linked`, with the binding, tracker and History recorded. Only a check through the integration account leads to "fully disconnected".*

## Disconnect Google

| State | What happens | The page |
| --- | --- | --- |
| `disconnecting` | The queue is sent first, or the member agrees to leave it waiting. Then `POST /api/drive/disconnect` revokes the grant and deletes its record | Progress. If Google refuses, 502 `revoke_failed`: nothing is deleted, with Try again (US16) |
| `removing`, version (b) only | Our account removes only its own permission on the bound folder, never anyone else's, then checks | Only if experiment G shows it works and Pablo chooses it. The dialog's button is "Disconnect and remove sharing", the member's explicit confirmation |
| `stillon` | Every tracker route answers 403 `grant_ended`, `reason` `disconnected`. LifeBuckets reads no content through the share | "Disconnected · sharing still on", with Open sharing for {folder} ↗ and Check again |
| `gone` | A check through our account can't reach the folder | "Fully disconnected. LifeBuckets can no longer see {folder}. Your files are still in Drive." |

- **The check** is `GET /api/drive/access` (05's [page 48](../../05-high-level-design-and-architecture/48-sprint-013-api-answers-for-ui-model.md)). It runs on Check again, and once at each load of a disconnected member. It allows one call every 10 seconds per member, because of the shared quota, so Check again stays disabled for 10 seconds after each check (Proposed by 08).
  - It tests whether our account can still reach the folder, not only its sharing list. So a folder anyone with the link can open stays `stillon`, with a line saying so (the wording is GUI Specs').
  - The server touches only the bound folder.
- **Version (a)**, 05's default: the dialog adds that the member should remove {integration address} from the folder's sharing, which LifeBuckets can't do for them.
- **Version (b)** adds one row to [page 25](25-authorized-users-and-consequential-operations.md) and GUI 33: LifeBuckets removing only itself.
- **Reconnect** while sharing is still on needs step 4 only; then the recorded folder is rechecked silently. Once the share is gone, Reconnect is steps 2 to 4 for the recorded folder, with no paste (US14).

## Close account

- Page 19's `closing` gains two steps before its transaction: version (b)'s removal, then one check of the folder. The transaction then deletes, as before, the membership, the binding, the stored permission ID, the close records and the grant record.
- `signed_out` shows that check's result, either:
  - "LifeBuckets can still see {folder} until you remove {integration address} from its sharing.", with Open sharing ↗;
  - or "LifeBuckets can no longer see {folder}."
- There is no later Check again: the account is gone, and the server never touches a folder with no binding (05's page 43). This is Proposed by 08; the wording is GUI Specs'.
- Files stay where they are, owned by the user (S013-AC18). Sign out stays as page 23 says: nothing is revoked, and the sharing stays.

## Never promised

No state's text says or implies that Disconnect, Sign out or Close account ends the sharing by itself. Version (b) promises only that LifeBuckets removes itself, and the check decides what the page says (AC12).
