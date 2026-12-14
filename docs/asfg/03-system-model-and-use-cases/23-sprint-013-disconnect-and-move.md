# SPRINT-013 user stories: disconnect, revoke, and move from full Drive

A user should be able to take back either of LifeBuckets' two permissions and see LifeBuckets respect it, and the accounts that granted full Drive access should move to the narrower model without losing anything. These stories continue [page 22](22-sprint-013-connect-in-four-steps.md) as deliverable 9, then list which use cases change and three decisions for Pablo.
**Status.** Proposed by ASFG-03 on 13 December 2026, aligned on 14 December with Pablo's decisions on Planning's [page 46](../07-planning/46-sprint-013-pablos-decisions.md) and 06's [gate page](../06-viable-proof-of-concept/21-sprint-013-proof-gate-and-options.md) (`0ccd5beca679`), for planning only, from the sources on page 22, the baseline UC-22 and UC-23 on [page 20](20-sprint-012-close-and-leave.md), 05's pages [41](../05-high-level-design-and-architecture/41-sprint-013-components-and-routing.md) (`c35f575105d1`) and [43](../05-high-level-design-and-architecture/43-sprint-013-credential-lifecycle.md) (`7fbfb8a856ab`), and 11's [page 30](../11-operational-reality-devops-and-user-acceptance/30-sprint-013-migration-and-rollback.md) (`258a845a91b6`). Nothing here revokes a real grant or removes a share: that runs only inside an approved sprint.

```mermaid
stateDiagram-v2
    accTitle: Connection states under the hybrid model
    accDescr: A new member connects in four steps. A full-Drive account moves at its next sign-in; if it stops after the old grant is revoked, it waits as disconnected. A connected user who removes the share, or ends the file permission, is paused until they restore it. Disconnect Google ends both; Reconnect restores both for the same folder. Close account ends both and the membership.
    [*] --> Connected: new member, four steps
    FullDrive --> Moving: next sign-in after the release
    Moving --> Connected: old grant revoked, shared, drive.file granted
    Moving --> Disconnected: stopped after the revoke
    Connected --> NoShare: share removed in Drive
    NoShare --> Connected: share again, same folder
    Connected --> NoGrant: file permission ended at Google
    NoGrant --> Connected: allow file creation again
    Connected --> Disconnected: Disconnect Google
    Disconnected --> Connected: Reconnect, steps 2 and 4
    Connected --> [*]: Close account, both ended
```

*Figure: Connection states. Connected needs both the share and the file permission; NoShare and NoGrant are the paused states of US12 and US13.*

## Disconnect and revoke (S013-US11 to US16)

| ID | As a connected member, I want… | Done when |
| --- | --- | --- |
| US11 | one Disconnect Google that ends both permissions | it sends waiting changes first and revokes the file permission at Google, which ends every LifeBuckets scope (UC-23); the share is ended as decision 1 says; the page shows each permission's state, says "Google is disconnected. Your files are still in Drive." and where to check each in Google |
| US12 | LifeBuckets to stop when I remove the share myself | at its next access LifeBuckets says it can no longer see the folder (`folder_unshared`) and shows step 2 again; it never reaches the folder through the file permission instead, even files it created (05's page 43); my files stay as they are |
| US13 | to be told plainly when I revoke only the file permission | the tracker pauses at once (`grant_ended`), since LifeBuckets reads and writes the tracker it made only through my own grant (05's page 41); the day stays open, nothing is lost, Close day and uploads wait, and "Allow file creation again" brings it back; the share is never used for the tracker instead, and nothing asks for broader access |
| US14 | Reconnect to ask only for what is missing | a missing share returns to step 2 and a missing permission to step 4; the recorded folder is rechecked, never picked again, and no second tracker is made |
| US15 | Close account to end both permissions as well | as UC-22, with the share ended as in US11; a recent sign-in and two confirmations stay; no file is deleted, moved or re-shared |
| US16 | an honest report of what is still active | if Google refuses the revoke (`revoke_failed`), nothing is deleted and the page offers Try again; while the share is still in place, the page says so and checks again, and calls Google fully disconnected only once both have ended |

## Moving from full Drive (S013-US17 to US20)

Dev holds one stored full-Drive grant, the family tester's first account (11's page 30, correcting the count of three); Pablo's main account is linked with no folder yet. Production holds no grants, and SPRINT-013 deploys nothing there (§15). Each revoke needs Pablo's yes for that account.

| ID | As a member who granted full Drive, I want… | Done when |
| --- | --- | --- |
| US17 | to be told LifeBuckets now asks for less, and moved in one guided flow | at my next sign-in after the release a page explains the change; waiting changes are saved, and Drive work pauses until the move ends |
| US18 | my folder, tracker, History and open day kept as they are | the move shares my recorded root folder (steps 2 and 3, checked to be the same folder); the History copies are reached through the share; the tracker LifeBuckets made under full Drive is used through my new grant if experiment M shows `drive.file` still counts it as LifeBuckets' (11's M3), and otherwise is copied once as US21; nothing is moved or deleted |
| US19 | the old full-Drive permission gone for good | LifeBuckets revokes the old grant through Disconnect Google and deletes its record before asking for `drive.file` (11's M2 to M4); the new request carries no earlier scope forward, and the server refuses to store a grant that includes full Drive (M1) |
| US20 | a failed move to leave me safe | the tracker is untouched and the move resumes at the failed step; stopped after the revoke, I'm disconnected with nothing lost, and Reconnect finishes it (US14); full Drive is never asked for again (Pablo's "No full-Drive OAuth authorization"): 11's rollback keeps me in local mode, or on the shared tracker if Pablo allows it (Q14) |

## Which use cases change

| Use case | SPRINT-013 change |
| --- | --- |
| UC-04 Sign out, UC-17 Register, UC-19 Start locally | none |
| UC-18 Log in | "Drive needs approval" splits in two: the folder isn't shared, or file creation isn't allowed (US12 to US14) |
| UC-20 Connect a folder | replaced by the four-step connect (US01 to US10); SC-11's connect step follows once Pablo approves |
| UC-21 Close into a copy | the copy is created under the user's own account, so without the file permission the day stays open (US13); D3's folder step becomes the four steps. A tracker LifeBuckets didn't make is first copied once into a LifeBuckets-made one (US21, Pablo's Q9), so later Close copies are native |
| UC-22 Close account, UC-23 Disconnect Google | both end both permissions, and UC-23 adds the partial states (US11 to US16) |
| UC-11 linked trackers | move or copy the tracker into the folder by hand, then connect and copy it once as US21 (decision 3): Pablo's main account on dev, production's after this sprint |

## Decisions for Pablo, through 07 (03's recommendation first)

1. **Who ends the share at Disconnect and Close account, open (07's Q8, experiment G2).** Recommended, as 05's page 43: the page shows the user how to remove it in Drive and checks it has gone; if experiment G shows LifeBuckets can remove its own entry, it does so once the user confirms. Either way the disconnect isn't complete while an Editor stays (§8 G). That narrows UC-22's "never sharing" to LifeBuckets' own entry.
2. **Full-Drive mode (07's Q4), decided 13 December:** retired. Pablo's start constraints say "No full-Drive OAuth authorization", as 05's ADR-14 recommended.
3. **D3's tracker outside the root (Q9b), decided 13 December:** no exception. Pablo: "instruct them to move or copy it into their shared LifeBuckets folder first". LifeBuckets then finds it there and copies it once (US21); nothing outside the folder is read (11's M3b).
