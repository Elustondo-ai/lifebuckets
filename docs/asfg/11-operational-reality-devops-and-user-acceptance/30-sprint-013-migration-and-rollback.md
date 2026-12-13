# SPRINT-013: moving dev's full-drive grants to `drive.file`, and rollback

This page answers the migration part of 07's ask (assignment §7; 00's point 6). It plans how dev users who granted the full `drive` scope move to the hybrid model, and how to go back. Identity and consent are on [page 28](28-sprint-013-integration-identity-and-consent.md).
**Status.** ASFG-11, 13 December 2026. Planning only: no grant revoked, no sharing removed. **Revoking happens only when Pablo explicitly authorizes it, account by account, inside the approved sprint.** Production holds no grants.

## What exists today (read-only, 13 December; correcting "three grants")

- **One stored grant**, `credentials/…` kind `google`, with the scopes `drive`, `userinfo.email`, `userinfo.profile` and `openid`. It belongs to the family tester's first account. The three connect rounds at 00:13, 00:22 and 00:23 UTC were that same account, so one record remains.
- **Members:** one `linked` (that tester), one `linked_no_folder` (Pablo's main account, no grant) and one `local`. The tester's second account has no member and no grant.
- **UNVERIFIED:** whether Google holds a grant that never reached the callback. Each user checks their Google Account's third-party connections.

```mermaid
flowchart LR
    m0["M0 baseline<br/>rev 00011-qqw kept"] --> m1["M1 deploy<br/>drive.file code"] --> m2["M2 revoke old grant<br/>(Pablo's yes)"] --> m3["M3 share root with<br/>lifebuckets-drive"] --> m4["M4 re-consent<br/>drive.file"] --> m5["M5 checks, then remove<br/>drive from consent screen"]
    m2 -. "fails" .-> rb["Rollback: traffic to 00011-qqw;<br/>shared tracker or local mode"]
```

*Figure: The old grant is revoked before the narrow one is asked for, so `drive` cannot ride along.*

## Steps

| # | Step | Notes |
| --- | --- | --- |
| M0 | Record the counts and keep `00011-qqw` (image `ab386a8`) as the rollback revision | Read-only |
| M1 | Deploy the sprint's `drive.file` code to dev | The new connect never sets `include_granted_scopes=true` while a broad grant exists. The server refuses to store a grant whose scopes include `drive` |
| M2 | Revoke the old grant through the app's **Disconnect Google**, signed in as the user | It revokes at Google, then deletes the record. The membership, root, tracker and files stay. **Only with Pablo's yes for that account.** Fallback: the user removes LifeBuckets in their Google Account; the next call gets `invalid_grant` |
| M3 | The user shares the existing root with `lifebuckets-drive` as Editor | Files the old grant created stay reachable through the share. **UNVERIFIED** whether `drive.file` also counts them as the app's files: add it to 06's experiments as "M" |
| M4 | Re-consent with `drive.file`; the recorded root and tracker resume | Check the new record's `scopes` metadata: no `drive` |
| M5 | Tracker read, cycle and changes OK; one file created as the user. Then, with Pablo's yes, remove `drive` from the consent screen (page 28) | 11 records the evidence on page 26's model |
| M5b | **No folder or file is still shared with the runtime identity `lifebuckets-chat`** (05's threat T16). Release 1's legacy shares point at it: dev records 1 link and 1 sheet today (13 December). | **The owner removes the share** in Google Drive (Share → remove `lifebuckets-chat@…`): Pablo for the tracker in Pablo's Drive, and each tester for theirs. Each removal needs Pablo's yes, given after M4 works for that user, because removing it ends the D3 fallback. Check: the members list shows no `linked_no_folder` left, and the owner sees no `lifebuckets-chat` in the file's sharing. A one-time audit of the runtime identity's "shared with me", run by 11 with Pablo's yes, confirms nothing is left. The integration account never lists its own "shared with me"; it reaches folders only by a bound ID |

## Rollback

- **Before M2:** send traffic back to `00011-qqw`. Nothing else changed.
- **After M2:** traffic back to `00011-qqw`. Pablo's rule "No full-Drive OAuth authorization" (13 December) means **no full-`drive` re-consent**: the user stays on the shared tracker (the runtime share, kept until M5b) or in local mode until the fix lands. `drive` stays listed until M5 (Q4, decided A), but it is never requested.
- **Never part of the migration:** deleting or moving files, unsharing anything other than M5b's legacy runtime share, or changing the KMS key or the secret.
- **If a revoke fails** (`revoke_failed`), nothing is deleted. Retry, or the user removes access at Google.
