# Sprint 006 screen-fix release

This page plans the second Sprint 006 release. It ships the six screen fixes, AC16 to AC19, on top of release 1 ([page 16](16-sprint-006-tracker-release.md)), from `codex/sprint-006-screen-fixes`. It covers the release-state decision, the steps, rollback and the hosted checks.

**Baseline.** `scripts/chatkit/deploy.py` and `.gitignore` in the working tree over `212aefa`, where only `RELEASE_BRANCH` changed; 10's [review](../10-document-review-and-release/sprint-006-screen-fixes-review.md), which recommends ACCEPT WITH CONDITIONS; 08's [page 27](../08-low-level-design/27-sprint-006-screen-fixes.md); and 00's report of release 1.
**Status.** ASFG-11 proposes this page; nobody has reviewed it, and nothing in it has run.

```mermaid
flowchart TB
    keep["Rename the state file<br/>with a c272413 suffix"] --> fresh["The four steps<br/>with a fresh state"]
    fresh --> check["Pablo: AC15's other steps,<br/>AC16 to AC18"] --> merge["Merge into main<br/>once AC15 passes"]
    merge --> next["The release after this one:<br/>AC19 counts from there"]
    fresh -. "stop condition" .-> rb["Roll back to 00003-rx7<br/>and a8fcfb09f93974bc"]
```

*Figure: The release order. The rename keeps release 1's rollback record, and the fresh state records release 1 as this release's rollback target.*

## Release state: rename it, with five conditions

**Code shows** `deploy.py` refuses every changing step while `.env.chatkit-release.json` names another commit (line 218), and `.gitignore` ignores `.env*` (line 5), so the renamed file stays out of Git. 11 confirms 00's proposal: rename the file, then run the four steps with a fresh state. A fresh `provision` enables APIs that are already on, finds the database, re-adds the same conditional grant and republishes `firestore.links.rules`, which is unchanged since `c272413` (**inferred**: none of these changes anything). Its one new effect is another OpenAI key version, read from `.env.local` (line 101).
1. **Rename, don't copy:** `mv` keeps the file's 0600 mode. `git check-ignore` should name the renamed file before any step runs.
2. **Keep the old key version:** the OpenAI version that `lifebuckets-chat-00003-rx7` binds stays enabled while that revision is a rollback target.
3. **Check the key:** if `.env.local` holds a different key from the live one, the Assistant switches keys. So Pablo's Assistant check after `backend` counts.
4. **Check the rollback targets:** the new state should show `previousTraffic` `lifebuckets-chat-00003-rx7` and `previousHostingRelease` `a8fcfb09f93974bc`. Stop if it doesn't.
5. **Exact commit:** commit exactly 10's reviewed files, push them, and release that full SHA (10's condition).

**Not recommended:** writing a new state file by hand with the old `secretVersion` would avoid the extra key version. But it hand-edits a file the script owns, outside the reviewed procedure.

## Release steps

The same four steps as [page 16](16-sprint-006-tracker-release.md#release-steps), each with Pablo's approval, from `codex/sprint-006-screen-fixes` (line 19, AC14). The server changes too, with the Assistant flag and the link messages, so `backend` is a real change. During this release, old tabs may show the old "Close all LifeBuckets tabs" note once (10, **inferred**).

## Rollback

Roll back to release 1: Hosting to `a8fcfb09f93974bc` and Cloud Run traffic to `lifebuckets-chat-00003-rx7`, both saved in the new state. The tracker keeps working on release 1, and no Google or Firestore change needs undoing (**inferred**). Going further back uses the renamed file's targets, as on page 16.

## Hosted checks

Record what AC15 records ([page 16](16-sprint-006-tracker-release.md#ac15-hosted-check-record)), naming this release for each step:
- **AC15, the steps still to do:** version history, the overnight day and Close day, offline, and the second account. Pablo and 10 decide whether the steps done on release 1 count. The link persists; reading and both writes are quick to repeat.
- **AC16:** on the second account's first visit, the link steps are numbered from 1 and the share address appears once. After its refused link to Pablo's tracker (AC15), it still appears once.
- **AC17:** each account's avatar shows its own upper-case initial, and neither user's email address appears on the page. The share address is the service account's, which 10's N1 says AC17 does not forbid.
- **AC18:** for Pablo, online with the live map, the Assistant link shows. It hides when the network drops and returns with it, and the second account never sees it.
- **AC19, not on this release:** it counts only from the release after this one, because this release still loads through the old worker. With two LifeBuckets tabs open, reloading one shows the new release, and the other keeps working or asks for a reload, never blank. AC08's offline view still opens afterwards.

Sources: [`deploy.py`](../../../scripts/chatkit/deploy.py), [`.gitignore`](../../../.gitignore), [`firestore.links.rules`](../../../firestore.links.rules), 10's [review](../10-document-review-and-release/sprint-006-screen-fixes-review.md), 08's [page 27](../08-low-level-design/27-sprint-006-screen-fixes.md), 04's [criteria](../04-benchmarks-and-eval-strategy/14-sprint-006-tracker-criteria.md).
