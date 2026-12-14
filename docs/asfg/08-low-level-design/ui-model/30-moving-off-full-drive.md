# Moving off full Drive

Accounts that connected under SPRINT-012's full `drive` scope move to the four steps. LifeBuckets revokes the old grant first; then the member shares the recorded folder and allows file creation. A tracker kept outside the folder under D3 must move into it. This is 08's task T8, for S013-AC13.

**Status.** ASFG-08's UI Model proposal of 13 December 2026 for SPRINT-013. Planning only: not reviewed, not built. It follows:
- GUI 36's "Moving today's full-Drive grant";
- 05's page 43;
- 11's page 30 (M0 to M5);
- 03's US17 to US20, and its decision 3.

Dev holds one stored full-Drive grant, and production none (11). Each revoke needs Pablo's yes for that account (11's M2). Pablo's start terms of 13 December rule out full-Drive OAuth authorization, which 00 reads as Q4 answered (07's page 46). Q9 and Q9b are **Confirmed by Pablo** (07's page 46): a one-time migration into a new tracker, and nothing read outside the folder. Updated the same day for 05's revised pages 41 and 42: a D3 tracker gets [page 33](33-copying-into-a-new-tracker.md)'s offer. Everything here is **Proposed** by 08 or **Open**.

```mermaid
stateDiagram-v2
    direction LR
    state "LifeBuckets now asks for less access" as less
    less --> paused: Not now
    paused --> less: Continue
    less --> revoking: Continue, queue sent
    revoking --> less: revoke_failed, nothing changed
    revoking --> share: old grant revoked and deleted
    share --> link: Next
    link --> allow: the recorded folder passes
    allow --> finishing: file creation allowed
    finishing --> connected: the recorded tracker found
```

*Figure: The move. After `revoking`, the steps are page 26's, for the recorded folder. If the move is interrupted from there, the member is left disconnected with nothing lost.*

## Who sees it

`GET /api/registration` reports `legacyGrant: true` (05's page 48) for a `linked` member whose stored grant holds the full `drive` scope. It does so once the four-step flow is on for that account and Pablo has said yes for it. That member's tracker routes then answer 403 `grant_ended` with `reason` `move_needed` (05's page 48), so Drive work pauses until the move ends (US17). The saved copy, steps and views stay, and marks queue.

## The steps

| State | What happens |
| --- | --- |
| `less` | GUI 36's screen, with Continue and Not now |
| `paused` | After Not now, the band offers Continue on every screen; nothing else changes |
| `revoking` | The queue is sent. Then `POST /api/drive/disconnect` revokes the old grant and deletes its record, keeping the membership and the folder, tracker and History IDs. The step list reads "Old full-Drive access removed ✓". A refusal, 502 `revoke_failed`, returns to `less` with GUI 36's "nothing changed" |
| `share`, `link` | Step 2 for the recorded folder. Step 3 names that folder, with no paste, and runs [page 27](27-checking-the-folder.md)'s checks on its recorded ID, so it can only be the same folder |
| `allow` | Step 4, with no earlier scope folded in. A grant holding full Drive is neither stored nor used (`scope_too_broad`, 11's M1). The page returns to `revoking`, which runs only after the member confirms (05's page 48) |
| `finishing` | `owner-check` and `binding`. Then the recorded tracker and History are found by ID inside the folder, through the share. Nothing is made, copied or moved (US18). If experiment C4 shows `drive.file` can't reach this tracker, page 33's offer follows |

## Recovery

- **Stopped after the revoke.** The member is `linked`, under `grant_ended` with `reason` `disconnected`, and `legacyGrant` is false. Reconnect resumes where the move stopped, as `connect` reports it ([page 26](26-connecting-in-four-steps.md)), using the IDs kept (US20).
- **The recorded folder fails a check,** for example after it was moved to a shared drive. The move stops at step 3 with that refusal, and the member stays disconnected with nothing lost.
  - **Open for Pablo and 03:** whether to offer another folder, which would be a new connect.
- **The moved tracker.** Whether `drive.file` reaches a tracker made under the old grant is experiment C4's question (S013-AC23). It stays **Open** until 06 records the answer; if it can't, the tracker gets page 33's offer.

## A D3 tracker outside the folder (Q9b)

- **The four steps replace the folder step.** A `linked_no_folder` member's Close day folder step becomes page 26's four steps.
- **`tracker-outside`.** At `finishing`, if the recorded tracker's parents don't reach the bound folder, the page shows: "Your tracker is outside {folder}. In Google Drive, move it or copy it into {folder}, then check again.", with Open in Google Drive ↗ and Check again (the wording is GUI Specs'). LifeBuckets reads nothing outside the folder and moves nothing (Pablo's Q9b).
- **Check again** looks only inside the folder: for the recorded tracker, moved in, or for a copy of it, found by discovery as on page 24. Either way, [page 33](33-copying-into-a-new-tracker.md)'s offer follows, with 05's page 49 method. An original left outside is never read.
- **Until the tracker is inside,** the member stays `linked_no_folder`. On the `legacy` flow, a D3 account keeps SPRINT-012's released behaviour, daily reads of the outside tracker included, until 11 moves it to `four_steps` with Pablo's yes. `four_steps` never reads outside the folder, and 05's page 41 ends that path with T8.
- **Not now at the offer** keeps the tracker that is now inside the folder on our account's path (page 33's `kept`), so the member becomes `linked` with it (Proposed by 08). A retried copy finds its tagged tracker and makes no second one.
- **The old share with LifeBuckets' earlier runtime account.** The move isn't complete while that account can still open the old tracker. Its own read of the tracker is the check, so no collaborator's address is read. By default the user removes the share in Drive, with guidance. If experiment G2 shows an account can remove its own share, that account may do so after the user confirms. 11's step M5b owns the check, and each removal needs Pablo's yes (05's [page 48](../../05-high-level-design-and-architecture/48-sprint-013-api-answers-for-ui-model.md)). The check is negative: it sends only the ID already held, reads no content, and is expected to be refused. 00 mentions it to Pablo for information.
