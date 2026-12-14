# Checking the folder, and binding it

Step 3 sends the pasted link to the server, which checks it as LifeBuckets' integration account. This page gives the order of Pablo's five checks, the state each outcome opens, the provisional claim, and when the folder becomes bound to the member. GUI 35 holds the wording, and 05's [page 42](../../05-high-level-design-and-architecture/42-sprint-013-registration-sequence.md) designs the checks.

**Status.** ASFG-08's UI Model proposal of 13 December 2026 for SPRINT-013. Planning only: not reviewed, not built. Updated the same day for 05's revised page 42: the claim is now made when step 4's consent starts, not at step 3, and shared drives answer `not_folder_owner`, as GUI 35 does. Codes are 05's; 05's [page 48](../../05-high-level-design-and-architecture/48-sprint-013-api-answers-for-ui-model.md) adopted the last ones the same day. The rest is **Proposed** by 08 or **Open**.

**Confirmed by Pablo** on 13 December (07's [page 46](../../07-planning/46-sprint-013-pablos-decisions.md)): the five checks, all on the backend; folders the signed-in user owns only; and that having the link, or our account's access, never proves ownership.

```mermaid
stateDiagram-v2
    direction LR
    state "Nothing held" as none
    state "Checked, 15 minutes" as checked
    state "Claimed, 15 minutes" as claimed
    state "Bound" as bound
    none --> checked: checks 0 to 5 pass, owner pending
    checked --> checked: Check again
    checked --> none: 15 minutes, Use another folder
    checked --> claimed: step 4's consent starts
    claimed --> none: 15 minutes, owner check fails, Cancel setup
    claimed --> bound: after step 4, the owner check passes
    bound --> none: Close account
```

*Figure: The folder on the server. A check record blocks nobody. A claim keeps others out while the member consents and finishes. Only a bound folder is the member's root.*

## The order, and where each outcome leads

The page's `link` state has five substates: `entering`, `checking`, `found`, `warned`, and `refused`, which holds the code. The checks run in this order, and the first failure stops them. Our account can read the item's type only once it reaches the item, so reaching comes first (Proposed by 08).

| # | Check | Refusal, and the step it points to |
| --- | --- | --- |
| 0 | A Drive folder link at all, checked in the page and on the server | 400 `not_folder_link`; stays in step 3 |
| 1 | It exists, isn't in the trash, and our account reaches it | 409 `folder_not_shared`, which shows step 2's address and Copy again; or 409 `folder_trashed` |
| 2 | A Drive folder, not a file or a shortcut; a shared-drive folder passes here and fails check 4 | 422 `not_a_folder`, with `reason` `file` or `shortcut` |
| 3 | Effective editing capabilities, `canEdit` and `canAddChildren` | 409 `folder_not_editable`, with the address and Copy |
| 4 | Its owner is the signed-in Google identity | 403 `not_folder_owner`, here or at `owner-check` |
| 5 | No other member has the folder, one inside it, or one around it | 409 `folder_in_use`, `folder_nested` or `folder_contains_other`; or `folder_too_large`, past 1,000 folders |
| – | General access: anyone with the link | Not a refusal: `found` becomes `warned`, with Check again and Connect anyway. Warn or block is Q10, **Open for Pablo** |
| – | Google didn't answer; offline | 502 `drive_unavailable`. Offline disables Check folder |

`found` shows the folder's name and "LifeBuckets can edit". It adds "Owned by you" once check 4 is final, and opens Next.

## The claim, the owner check and the binding

- **The check record and the claim.** Step 3 keeps a check record for the member and folder, for 15 minutes, which blocks nobody; checking another folder replaces it. The claim is made when step 4's consent starts, keyed by folder and holding the member's uid and `regId`, and it lapses after 15 minutes (05's pages 42 and 48). Check 5 answers `folder_in_use` for a bound folder, and also for one another member has claimed (Proposed by 08), with GUI 35's text, which reveals nothing.
- **The owner check.** 05 compares Drive permission IDs only, never emails, Firebase UIDs or OAuth subjects (ADR-12). Our account reads the owner's ID at step 3, and the user's own ID comes from their `drive.file` grant, after step 4. So check 4 is `pending` at step 3 and finishes at `owner-check`. If experiment F shows the owner's email can be compared at step 3 (04's AC02), `found` says "Owned by you" there. A shared-drive folder has no owner, so it always answers `not_folder_owner` (settled with GUI 35 and 05).
- **Bound only after step 4, whichever path check 4 took** (Proposed by 08). So a member who stops never holds a folder past 15 minutes. `binding` re-reads reach, capabilities and owner once, failing closed (Pablo's Q1). Then one transaction makes the binding final.
- **A lapsed claim.** If consent returns after 15 minutes, `binding` reruns checks 1 to 5 on the member's last folder. If another member claimed that folder meanwhile, the answer is `folder_in_use`, and the page goes back to step 3.

## Check again, and retries

- **Check again** reruns only the check that failed and those not yet run. Checks already passed stay passed and keep their ✓ (US08, AC15). The server keeps each passed check against the member and folder in the check record; the browser never says which checks passed, since it is untrusted (05's page 44).
- **A late share** answers `folder_not_shared` with GUI 35's "Sharing can take a moment". It is never shown as a failure.
- **Retries are idempotent** (US09, AC06): repeats by the same member on the same folder renew one check record, and a repeated consent start renews one claim; the binding is one record per folder; and created files carry the `regId` and role, so a retry finds them and creates nothing twice.

## Open

- **For GUI Specs:** wording for `folder_contains_other` (recommended: `folder_in_use`'s text) and for `folder_too_large`.
- **For 03:** US07 still maps a Viewer share to `folder_not_shared`, where 05 and GUI 35 use `folder_not_editable`.
