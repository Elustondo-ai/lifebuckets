# Why both permissions, checking them in Google, and recovery

The four steps give LifeBuckets two separate permissions. The user should understand both, and be able to check and remove each one in Google, outside LifeBuckets. This page gives the "Why both?" explainer, the "Check it yourself" guide, a band for each missing permission, what Disconnect and Close account leave in place, and the move for today's full-Drive grant. It ends with what is still open and the app-made folder, an option only at the gate.

**Status.** New on 13 December 2026 for SPRINT-013 planning, with [page 34](34-connect-your-folder-four-steps.md)'s sources, §6 to §8 above all. It follows Pablo's Q2 decision ([07 page 46](../../07-planning/46-sprint-013-pablos-decisions.md)), 05's pages 42 and 43, 03's US11 to US20 and 11's page 30. Pablo authorized SPRINT-013 to start on 13 December, with no Google Picker, no Google tokens in the browser, no full-Drive authorization and no production changes (07 page 46). These are proposed screens: not reviewed, and not built. Everything here is **Proposed** by GUI Specs or **Open**; codes not in 05's pages are marked "for 05". [Page 32](32-account-menu-and-drive-approval.md) stays as it is; the hybrid wording for its three controls is given here.

```mermaid
stateDiagram-v2
    direction LR
    Connected --> NoSharing: sharing removed or below Editor
    Connected --> NoFiles: file permission revoked or expired
    NoSharing --> Connected: shared again, Check again
    NoFiles --> Connected: Reconnect Google, step 4
    Connected --> SharingStillOn: Disconnect, file permission revoked
    SharingStillOn --> FullyDisconnected: a check finds the share gone
    SharingStillOn --> Connected: step 4 only
    FullyDisconnected --> Connected: steps 2 to 4, same folder
```

*Figure: The two permissions fail separately, and each has its own way back; when both are missing, the user fixes one, then the other. Disconnect leaves the sharing on until a check finds it gone. Reconnecting rechecks the recorded folder, so it makes no new tracker (03's US14).*

## Why both?

| Part | Exact text |
| --- | --- |
| Sharing | Sharing your folder decides which folder LifeBuckets can see. LifeBuckets can open and update what's inside it, including files you add later, and nothing else in your Drive. |
| File creation | Allowing file creation lets LifeBuckets make new files that belong to you, such as your tracker and each day's copy, and keep working on them. Google gives this permission file by file, for the files LifeBuckets makes, not for a whole folder. |
| Why not one | LifeBuckets' integration account has no storage of its own in Google Drive, so files it made couldn't be yours. File creation alone can't see what you keep in the folder. |
| Your control | Each works on its own, and you can remove either one in Google, without LifeBuckets. |

A sheet headed "Why LifeBuckets asks for two permissions" holds these texts. It opens from "Why both?" on page 34's intro and step 2, and on page 35's step 4. The per-file sentence follows §6 and the PDF's page 2 footnote.

**Check it yourself** opens from "Why both?", the Connected screen and the account menu, as "Check your permissions in Google" (Proposed). In Google Drive, the folder's own Share dialog lists {integration address} as an Editor, with **Open folder in Google Drive ↗**. In the Google Account, Google's list of apps with access shows LifeBuckets, and the user can remove its access there, with **Open Google's list of apps with access ↗**, which opens https://myaccount.google.com/linkedapps (11's [page 28](../../11-operational-reality-devops-and-user-acceptance/28-sprint-013-integration-identity-and-consent.md)). Notes, not copy: Google calls it the linked apps page, and LifeBuckets appears in its "Access to your Google Account" section; both names are Google's and may change.

## When a permission is missing

A removed or narrowed share answers 409 `folder_unshared`, and an ended file permission answers the existing `grant_ended` (05's page 43). That stops the tracker at once, because LifeBuckets reads and writes the tracker it made through the file permission (05's page 41). Each band sits under the header on every screen, as page 32's band does, and says what still works. LifeBuckets never uses one permission to do what the removed one allowed. Once sharing is gone, for example, it doesn't open the tracker through the file permission, even though LifeBuckets made that file (05, US12).

| Missing | Band text | What still works | Buttons |
| --- | --- | --- | --- |
| Sharing, removed or below Editor | LifeBuckets can't open {folder}, so it can't open or save your tracker. Share it with {integration address} as an Editor again. | On a trusted device: the saved copy, steps and views. Marks queue, and the chip reads "Paused · {n}" ([page 24](24-sync-chip.md)). Close day is disabled | **Share again**, which opens step 2 for the recorded folder · **Check again** |
| File permission, revoked or expired | LifeBuckets needs your file permission again to open and save the tracker it made for you, and to save each day's copy. | As for sharing: on a trusted device, the saved copy, steps and views. Marks queue, and the chip reads "Paused · {n}". Close day is disabled with "Allow file creation again to close the day.", and the day stays open. Uploads wait | **Reconnect Google**, which opens step 4 only |
| Both | LifeBuckets can't open {folder} or create files in it. | As for sharing | A checklist: "Share {folder} again" with Check again, then "Allow file creation" with Reconnect Google, each ticked ✓ when fixed |

## Disconnect and Close account: the sharing stays until it's removed

Page 32's dialog and order stay. Revoking the file permission ends every LifeBuckets scope at Google (US11), but not the folder's sharing: until that is removed, LifeBuckets' integration account can still read {folder} (05's pages 43 and 46). Pablo's line applies: "Never promise that unregistering revokes Google sharing", so no copy says or implies that Disconnect, Sign out or Close account ends the sharing by itself. Page 32's lines become, for **Disconnect Google:** "Ends LifeBuckets' file permission at Google. LifeBuckets stops using {folder}, but can still see it until you remove {integration address} from its sharing. Your account, your files in Drive and the work in this browser all stay." **Sign out:** unchanged; nothing is revoked, and the folder stays shared. **Close account:** "Ends your LifeBuckets account and its file permission at Google. Your Drive files stay, and so does the folder's sharing until you remove it." Close account shows the same sharing step afterwards (US15), and page 30's sharing steps would name {integration address}. Afterwards, the account menu and a band read **"Disconnected · sharing still on"**, with: "LifeBuckets can still see {folder} until you remove {integration address} from its sharing in Google Drive." The buttons are **Open sharing for {folder} ↗** and **Check again**. If anyone with the link can open {folder}, the band keeps that warning beside it: "Anyone with the link can open {folder}, so LifeBuckets still can too. To end that, change its general access to Restricted." (UI Model's page 29). "Fully disconnected. LifeBuckets can no longer see {folder}. Your files are still in Drive." shows only after a check confirms the share is gone (04's AC12, US16). While sharing is still on, reconnecting needs step 4 only. Who ends the share is Q8, **Open for Pablo**, so both versions are drawn:

- **(a) The user removes it in Drive (05's default).** The Disconnect dialog adds: "Afterwards, remove {integration address} from {folder}'s sharing in Google Drive. LifeBuckets can't do that for you." After Disconnect comes the band above, with its link and check.
- **(b) LifeBuckets removes its own share, only if experiment G shows it works and Pablo chooses it.** The dialog adds: "LifeBuckets will also remove itself from {folder}'s sharing. Anyone else you shared it with stays." Its button is **Disconnect and remove sharing**, the user's explicit confirmation. The check still runs: "Fully disconnected" shows only once it confirms, and until then the band above stays. If removal fails, 502 `sharing_remove_failed` (for 05): "LifeBuckets couldn't leave {folder}'s sharing. Remove {integration address} there yourself." with (a)'s link and check. (b) adds one row to [page 33](33-consequential-operations.md): LifeBuckets removing only itself, at Disconnect and Close account.

## Moving today's full-Drive grant

11 counts one stored full-Drive grant on dev (its page 30), and 03 owns the stories (US17 to US20), so this flow stays light. At the next sign-in after the release, one screen: **"LifeBuckets now asks for less access."** It says: "LifeBuckets used to have access to all of your Google Drive. Now it needs only your folder, {folder}, and permission to create files there. Your tracker and saved days stay where they are." The buttons are **Continue** and Not now; with Not now, Drive work stays paused behind the same band. Continue saves waiting changes, then revokes the old grant through Disconnect Google, so full Drive can't ride along into the new grant (11's M2 to M4; it runs only with Pablo's yes for that account). The step list reads "Old full-Drive access removed ✓". Then come step 2 for the recorded folder, step 3 with {folder} already filled in and checked to be the same folder, and step 4. A recorded tracker LifeBuckets didn't make then gets [page 37](37-move-into-a-new-tracker.md)'s offer to move into a new tracker; otherwise no tracker is made, copied or moved.

**`tracker-outside`**, for a D3 tracker outside {folder}, comes first: "Your tracker "{name}" is outside {folder}. In Google Drive, move or copy it into {folder}, then check again." with **Open folder in Google Drive ↗** and **Check again**. LifeBuckets moves nothing, and never reads a file outside {folder} (**Confirmed by Pablo**, Q9b, [07 page 46](../../07-planning/46-sprint-013-pablos-decisions.md)). While it's still outside, Check again adds "It's still outside {folder}." Until then the member stays `linked_no_folder`. Once it's inside, page 37's offer follows. If the member copied it, the original stays where it was, and LifeBuckets never reads it. If the move stops after the revoke, the user is disconnected with nothing lost, and Reconnect finishes it (US20). A failed revoke shows `revoke_failed`: "Google didn't remove the old access, so nothing changed. Try again." This revokes first, as 05, 11 and 03 do, so nothing broader is kept silently (§7).

## Still open, each with a recommended option

- **A folder anyone with the link can open.** Recommended: warn, as page 35 draws it (05's page 42). Other: block until it's Restricted. Pablo's to choose.
- **Q8, who ends the share at Disconnect and Close account.** Recommended: (a), the user removes it in Drive, with the link and the check (05's default). Other: (b), only if experiment G shows it works. Pablo's to choose.
- **The unverified-app row.** Still Open: 11's two consent screenshots are tasks inside the sprint, and 11 will say when they're taken (its page 28). Meanwhile it stays as drawn, left out, as 05's page 47 finds Google shows that screen only for sensitive or restricted scopes. Other: keep page 28's row 4a until the screenshots exist.

## The app-made folder: only if experiment C1 fails and Pablo chooses it at the gate

If `drive.file` can't create files directly in the registered folder, the gate's options are Q12's create-then-place (experiment C6), which runs on the server and needs no screen, and this one ([07 page 46](../../07-planning/46-sprint-013-pablos-decisions.md)). Google's Picker was ruled out by Pablo on 13 December. The app-made folder is not in Pablo's words.

- With the file permission, LifeBuckets creates a folder named "LifeBuckets" in the user's My Drive, and it belongs to the user. Step 4 comes first, and there's no "pick an existing folder".
- Sharing it: either the user shares it with {integration address}, as in step 2, or LifeBuckets adds that one share and shows it: "LifeBuckets shared {folder} with its integration account, as an Editor. You can see it in the folder's sharing." Adding a share is a permission change, so it would join page 33 with its own confirmation.
- Then: "Move into {folder} anything you want LifeBuckets to see." Step 3's link check isn't needed, because the server knows the folder it made. The cost: an existing folder can't be used as it is.
