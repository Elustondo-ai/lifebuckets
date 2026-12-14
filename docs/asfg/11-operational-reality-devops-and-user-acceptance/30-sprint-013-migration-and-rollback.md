# SPRINT-013: moving dev's full-drive grants to `drive.file`, and rollback

This page answers the migration part of 07's ask (assignment §7; 00's point 6). It plans how dev users who granted the full `drive` scope move to the hybrid model, and how to go back. Identity and consent are on [page 28](28-sprint-013-integration-identity-and-consent.md).
**Status.** ASFG-11, 13 December 2026. Planning only: no grant revoked, no sharing removed. **Revoking happens only when Pablo explicitly authorizes it, account by account, inside the approved sprint.** Production holds no grants.

## What exists today (read-only, 13 December; correcting "three grants")

- **One stored grant**, `credentials/…` kind `google`, with the scopes `drive`, `userinfo.email`, `userinfo.profile` and `openid`. It belongs to the family tester's first account. The three connect rounds at 00:13, 00:22 and 00:23 UTC were that same account, so one record remains.
- **Members:** one `linked` (that tester), one `linked_no_folder` (Pablo's main account, no grant) and one `local`. The tester's second account has no member and no grant.
- **UNVERIFIED:** whether Google holds a grant that never reached the callback. Each user checks their Google Account's third-party connections.

```mermaid
flowchart LR
    m0["M0 baseline<br/>rev 00012-4bl kept"] --> m1["M1 deploy<br/>drive.file code"] --> m2["M2 revoke old grant<br/>(Pablo's yes)"] --> m3["M3 share root with<br/>lifebuckets-drive"] --> m4["M4 re-consent<br/>drive.file"] --> m5["M5 checks, then remove<br/>drive from consent screen"]
    m2 -. "fails" .-> rb["Rollback: traffic to 00012-4bl;<br/>shared tracker or local mode"]
```

*Figure: The old grant is revoked before the narrow one is asked for, so `drive` cannot ride along.*

## Steps

| # | Step | Notes |
| --- | --- | --- |
| M0 | Record the counts and keep `00012-4bl` (image `ab386a8`, client secret `:2`; it replaced `00011-qqw` on 14 December, whose secret was deleted) as the rollback revision. After the next rotation, the rollback revision is the one on `:3` | Read-only |
| M1 | Deploy the sprint's `drive.file` code to dev | The new connect never sets `include_granted_scopes=true` while a broad grant exists. The server refuses to store a grant whose scopes include `drive` |
| M2 | Revoke the old grant through the app's **Disconnect Google**, signed in as the user | It revokes at Google, then deletes the record. The membership, root, tracker and files stay. **Only with Pablo's yes for that account.** Fallback: the user removes LifeBuckets in their Google Account; the next call gets `invalid_grant` |
| M3 | The user shares the existing root with `lifebuckets-drive` as Editor | Files the old grant created stay reachable through the share. **UNVERIFIED** whether `drive.file` also counts them as the app's files. 06's read-only step "M" checks this on files **inside the registered folder only** (Q9b) |
| M3b | **A D3 member** (tracker outside any folder) **first moves or copies the tracker into the registered folder** in Drive, by hand (Pablo's Q9b, 13 December: no reading outside the registered folder) | The new code never reads a tracker outside the root. The old copy is left untouched |
| M4 | Re-consent with `drive.file`, without `include_granted_scopes`; the recorded root resumes, with the tracker found inside it | Check the new record's `scopes` metadata: no `drive`. **06's M step** (06 page 23) also records the scopes Google returns, which must be only `openid` and `drive.file`. This is a sanity check only (05); the server's refusal is the control. It runs only here, on the real legacy grant, because Pablo ruled out any full-Drive authorization on a test account |
| M5 | Tracker read, cycle and changes OK; one file created as the user. Then, with Pablo's yes, remove `drive` from the consent screen (page 28) | 11 records the evidence on page 26's model |
| M5b | **The move isn't complete while `lifebuckets-chat` can still read the tracker** (05's threat T16, page 48). Release 1's legacy shares point at it: dev records 1 link and 1 sheet today (13 December). | **Check (05 page 48, Q9b):** only if the folder walk finds the old tracker inside the folder (the user **moved** it), the runtime account's own `files.get` with `fields=id` on it must fail (403 or 404). If the user **copied** it in, the old file stays outside and LifeBuckets makes no call on it: the user checks the old file's Share dialog in Drive, removes the share, and confirms. No collaborator list or email is read, and nothing lists "shared with me". **Removal:** the user removes the share in Drive with guidance (Pablo for the tracker in Pablo's Drive, each tester for theirs). Or, if 06's G2 shows it works, the runtime account deletes its own permission after the user confirms, **only on a file the folder walk finds inside** (moved). In the copied case, removing the share is always the user's job, in the Share dialog. Each removal needs Pablo's yes, after M4 works for that user, because it ends the D3 fallback. The integration account never lists its own "shared with me"; it reaches folders only by a bound ID |

## Rollback

- **Before M2:** send traffic back to `00012-4bl`. Nothing else changed.
- **After M2:** traffic back to `00012-4bl`. Pablo's rule "No full-Drive OAuth authorization" (13 December) means **no full-`drive` re-consent**: the user stays on the shared tracker (the runtime share, kept until M5b) or in local mode until the fix lands. `drive` stays listed until M5 (Q4, decided A), but it is never requested.
- **Never part of the migration:** deleting or moving files, unsharing anything other than M5b's legacy runtime share, or changing the KMS key or the secret.
- **If a revoke fails** (`revoke_failed`), nothing is deleted. Retry, or the user removes access at Google.
