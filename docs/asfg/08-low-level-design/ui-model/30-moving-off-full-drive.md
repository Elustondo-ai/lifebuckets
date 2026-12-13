# Moving off full Drive

Accounts that connected under SPRINT-012's full `drive` scope move to the four steps. LifeBuckets revokes the old grant first; then the member shares the recorded folder and allows file creation. A tracker kept outside the folder under D3 must move into it. This is 08's task T8, for S013-AC13.

**Status.** ASFG-08's UI Model proposal of 13 December 2026 for SPRINT-013. Planning only: not reviewed, not built. It follows:
- GUI 36's "Moving today's full-Drive grant";
- 05's page 43;
- 11's page 30 (M0 to M5);
- 03's US17 to US20, and its decision 3.

Dev holds one stored full-Drive grant, and production none (11). Each revoke needs Pablo's yes for that account (11's M2). Two questions are **Open for Pablo**: Q4, retiring full Drive, and Q9, the D3 tracker. Everything here is **Proposed** by 08 or **Open**.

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

`GET /api/registration` reports `legacyGrant: true` (for 05) for a `linked` member whose stored grant holds the full `drive` scope. It does so once the four-step flow is on for that account and Pablo has said yes for it. That member's tracker routes then answer 403 `grant_ended` with `reason` `move_needed` (for 05), so Drive work pauses until the move ends (US17). The saved copy, steps and views stay, and marks queue.

## The steps

| State | What happens |
| --- | --- |
| `less` | GUI 36's screen, with Continue and Not now |
| `paused` | After Not now, the band offers Continue on every screen; nothing else changes |
| `revoking` | The queue is sent. Then `POST /api/drive/disconnect` revokes the old grant and deletes its record, keeping the membership and the folder, tracker and History IDs. The step list reads "Old full-Drive access removed ✓". A refusal, 502 `revoke_failed`, returns to `less` with GUI 36's "nothing changed" |
| `share`, `link` | Step 2 for the recorded folder. Step 3 names that folder, with no paste, and runs [page 27](27-checking-the-folder.md)'s checks on its recorded ID, so it can only be the same folder |
| `allow` | Step 4, with no earlier scope folded in. A grant holding full Drive stores nothing (`scope_too_broad`, 11's M1) |
| `finishing` | `owner-check` and `binding`. Then the recorded tracker and History are found by ID inside the folder, through the share. Nothing is made, copied or moved (US18) |

## Recovery

- **Stopped after the revoke.** The member is `linked`, under `grant_ended` with `reason` `disconnected`, and `legacyGrant` is false. Reconnect resumes where the move stopped, as `connect` reports it ([page 26](26-connecting-in-four-steps.md)), using the IDs kept (US20).
- **The recorded folder fails a check,** for example after it was moved to a shared drive. The move stops at step 3 with that refusal, and the member stays disconnected with nothing lost.
  - **Open for Pablo and 03:** whether to offer another folder, which would be a new connect.
- **Close copies of the moved tracker.** Whether `drive.file` reaches a tracker made under the old grant is experiment C4's question (S013-AC23). It stays **Open** until 06 records the answer.

## A D3 tracker outside the folder (Q9)

- **The four steps replace the folder step.** A `linked_no_folder` member's Close day folder step becomes page 26's four steps.
- **`tracker-outside`.** At `finishing`, if the recorded tracker's parents don't reach the bound folder, the page shows: "Your tracker is outside {folder}. In Google Drive, move it into {folder}, then check again." It offers Open in Google Drive ↗ and Check again (the wording is GUI Specs').
- **LifeBuckets moves nothing** (AC13, 05's page 44). The user moves the tracker, which keeps its ID and links (03's recommendation).
- **Check again** reruns the ancestry walk. Once the tracker is inside, the member becomes `linked`, and the by-ID exception ends for them.
- **Until then,** the member stays `linked_no_folder` and the exception keeps working, since retiring it earlier would stop their tracker. This is for 05 and Pablo to settle under Q9.
- **Open:** AC13's "start a new one". It could be an empty tracker, or one filled from the old.
- **Open for 05 and 11:** the tracker's old share with LifeBuckets' earlier runtime account, which the migration must leave removed (05's page 43). Who removes it, and how does a check confirm it?
