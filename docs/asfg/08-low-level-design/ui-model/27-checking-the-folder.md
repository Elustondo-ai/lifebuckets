# Checking the folder, and binding it

Step 3 sends the pasted link to the server, which checks it as LifeBuckets' integration account. This page gives the order of Pablo's five checks, the state each outcome opens, the provisional claim, and when the folder becomes bound to the member. GUI 35 holds the wording, and 05's [page 42](../../05-high-level-design-and-architecture/42-sprint-013-registration-sequence.md) designs the checks.

**Status.** ASFG-08's UI Model proposal of 13 December 2026 for SPRINT-013. Planning only: not reviewed, not built. Codes are 05's unless marked "for 05". The rest is **Proposed** by 08 or **Open**.

**Confirmed by Pablo** on 13 December (07's [page 46](../../07-planning/46-sprint-013-pablos-decisions.md)): the five checks, all on the backend; folders the signed-in user owns only; and that having the link, or our account's access, never proves ownership.

```mermaid
stateDiagram-v2
    direction LR
    state "No claim" as none
    state "Claimed, 15 minutes" as claimed
    state "Bound" as bound
    none --> claimed: every check passes, or the owner is pending
    claimed --> claimed: the same member checks again
    claimed --> none: 15 minutes, Use another folder, Cancel setup
    claimed --> bound: after step 4, the owner check passes
    claimed --> none: the owner check fails
    bound --> none: Close account
```

*Figure: The folder binding on the server. Only a bound folder is the member's root. A claim only keeps others out while the member finishes.*

## The order, and where each outcome leads

The page's `link` state has five substates: `entering`, `checking`, `found`, `warned`, and `refused`, which holds the code. The checks run in this order, and the first failure stops them. Our account can read the item's type only once it reaches the item, so reaching comes first (Proposed by 08).

| # | Check | Refusal, and the step it points to |
| --- | --- | --- |
| 0 | A Drive folder link at all, checked in the page and on the server | 400 `not_folder_link` (for 05); stays in step 3 |
| 1 | It exists, isn't in the trash, and our account reaches it | 409 `folder_not_shared`, which shows step 2's address and Copy again; or `folder_trashed` (for 05) |
| 2 | A Drive folder in My Drive, not a file or a shortcut | 422 `not_a_folder`, with `reason` `file` or `shortcut` (for 05) |
| 3 | Effective editing capabilities, `canEdit` and `canAddChildren` | 409 `folder_not_editable`, with the address and Copy |
| 4 | Its owner is the signed-in Google identity | 403 `not_folder_owner`, here or at `owner-check` |
| 5 | No other member has the folder, one inside it, or one around it | 409 `folder_in_use`, `folder_nested` or `folder_contains_other`; or `folder_too_large`, past 1,000 folders |
| – | General access: anyone with the link | Not a refusal: `found` becomes `warned`, with Check again and Connect anyway. Warn or block is Q10, **Open for Pablo** |
| – | Google didn't answer; offline | 502 `drive_unavailable` (for 05). Offline disables Check folder |

`found` shows the folder's name and "LifeBuckets can edit". It adds "Owned by you" once check 4 is final, and opens Next.

## The claim, the owner check and the binding

- **The claim.** When check 5 passes, the server makes a provisional claim, keyed by folder and holding the member's uid and `regId`, for 15 minutes (05). A member has one claim: checking another folder replaces it. Another member's check on a claimed folder answers `folder_in_use`, with GUI 35's text, which reveals nothing.
- **The owner check.** 05 compares Drive permission IDs only, never emails, Firebase UIDs or OAuth subjects (ADR-12). Our account reads the owner's ID at step 3, and the user's own ID comes from their `drive.file` grant, after step 4. So check 4 is `pending` at step 3 and finishes at `owner-check`. If experiment F shows the owner's email can be compared at step 3 (04's AC02), `found` says "Owned by you" there. A shared-drive folder has no owner, so it always fails.
- **Bound only after step 4, whichever path check 4 took** (Proposed by 08). So a member who stops never holds a folder past 15 minutes. `binding` re-reads reach, capabilities and owner once, failing closed (Pablo's Q1). Then one transaction makes the binding final.
- **A lapsed claim.** If consent returns after 15 minutes, `binding` reruns checks 1 to 5 on the member's last folder. If another member claimed that folder meanwhile, the answer is `folder_in_use`, and the page goes back to step 3.

## Check again, and retries

- **Check again** reruns only the check that failed and those not yet run. Checks already passed stay passed and keep their ✓ (US08, AC15). The server keeps each passed check against the member and folder for the claim's 15 minutes; the browser never says which checks passed, since it is untrusted (05's page 44).
- **A late share** answers `folder_not_shared` with GUI 35's "Sharing can take a moment". It is never shown as a failure.
- **Retries are idempotent** (US09, AC06): repeats by the same member on the same folder renew one claim; the binding is one record per folder; and created files carry the `regId` and role, so a retry finds them and creates nothing twice.

## Open

- **Shared drives, for 05.** 05's page 42 refuses them with `not_a_folder` at check 2, and also says they fail the owner check, while GUI 35 shows `not_folder_owner`. Recommended: `not_folder_owner`, whose text names shared drives.
- **For GUI Specs:** wording for `folder_contains_other` (recommended: `folder_in_use`'s text) and for `folder_too_large`.
- **For 03:** US07 still maps a Viewer share to `folder_not_shared`, where 05 and GUI 35 use `folder_not_editable`.
