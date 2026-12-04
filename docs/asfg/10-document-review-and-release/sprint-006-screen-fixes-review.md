# Sprint 006 screen fixes: review

This is ASFG-10's independent review of the six screen fixes 09 built after Pablo's first hosted check of the tracker sheet. They cover numbered link steps, the share address shown once with Copy, the user's own initial, the Assistant link for the owner only, updating without closing tabs, and the release branch. 00 Governance asked for this review before any commit. The reviewer is an AI agent that neither designed nor built the change, and Pablo decides whether that counts as independent.
**Revision.** The uncommitted worktree on `codex/sprint-006-screen-fixes` over commit `212aefa`, reviewed on 2 December 2026. Its 37 changed files, 34 modified and 3 new, are fingerprinted in the [reviewed-files list](evidence/sprint-006-screen-fixes-reviewed-files-sha256.txt). The other 23 scope paths match `212aefa`. `.asfg/sprint.json` is sprint state and was not reviewed. The commit should match the list file for file.
**Status.** This is a recommendation only. It accepts nothing, authorizes no commit, merge or release, and writes no review receipt.

```mermaid
flowchart TB
    rel["A new release<br/>is deployed"] --> act["The new worker takes over at once<br/>and keeps the previous release's files"]
    act --> one["Reloaded tab: network first,<br/>so one reload shows the new release"]
    act --> old["Other tabs: a Reload notice,<br/>and they keep working meanwhile"]
    act --> off["Offline reload: this release's<br/>saved shell and AC08's view"]
    old -.-> n2["N2: two releases behind, React Router<br/>reloads the tab by itself"]
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef note fill:#fef9c3,stroke:#a16207,color:#1f2937
    class rel,act,one,old,off ok
    class n2 note
```

*Figure: Fix 5, the riskiest change, as probed. The main path held in the browser test and in both probes. The yellow note marks an edge case outside the app's own code.*

## Verdict: ready to commit

The recommendation is **ACCEPT WITH CONDITIONS**. All six fixes match 08's [page 27](../08-low-level-design/27-sprint-006-screen-fixes.md), all five of 00's concerns hold, and every suite passes on Node 24. Nothing found blocks a commit. AC01 to AC15 show no regression in the suites.
There are two conditions. Commit exactly the files in the reviewed-files list. And treat the change as unreleased until the items under "Before release" are done.

## Findings

| ID | Severity | Where | Finding | Proposed |
| --- | --- | --- | --- | --- |
| L1 | Low, tests | `e2e/app.spec.ts:129` | AC19's browser test changes only `index.html`, so both builds share every asset file. It never shows an old tab loading a file the new release dropped, which is the reason the previous release's files are kept. My probe covered that case, and it worked. | 09 may add the case. It does not block a commit. |
| N1 | Nit, criteria | AC17, 04's page 14, line 47 | "No email address appears" would also forbid the share address AC16 requires, which is the service account's email address. The tests check only the users' addresses, which is the intent. | 04 restates AC17 as "the user's email address". |
| N2 | Nit | React Router, not the app | A tab two releases behind needs a file that neither kept release still has. React Router's own recovery then reloads the tab, which lands on the newest map instead of the Assistant. The page is never blank, and this happens only after the tab ignored a Reload notice. | Nothing proposed. Noted because of concern 2. |

## The five concerns

| Concern | Result | Evidence |
| --- | --- | --- |
| 1. The Assistant flag | Holds | `may_use_assistant` (`server/app.py:112`) is the one owner rule. The chat route's 403 (`:272`) and the tracker's flag (`:186`) both call it with the same verified UID. Only true or false leaves the server. The saved copy keeps parsed rows only, and the link needs the live map with the browser online (`app/routes/home.tsx:25`). |
| 2. The new worker | Holds | Install skips waiting, pages try the network first with a 3-second fallback, the current and previous releases stay, `/api/` is never intercepted, and nothing is cached at fetch time. The app reloads only from the Reload button (`app/shell/OfflineShell.tsx:40`). See the evidence page for the probes. |
| 3. No email on the page | Holds | Only `initialOf` reads the email (`app/data/client.ts:38`), and the state keeps one letter. The tests search both pages' HTML for both users' addresses. |
| 4. The link messages | Holds | Only two strings changed (`server/tracker.py:42`, `:45`), and `not_editor` keeps the address. The refusal code is unchanged, and the test of every ownership failure still stores nothing. |
| 5. The release branch | Holds | Only `RELEASE_BRANCH` changed (`scripts/chatkit/deploy.py:19`). The test accepts it and refuses the old branch, other branches, an uncommitted tree, another commit and none. |

## Before release, outside the code

- **11's decision on the release state.** `.env.chatkit-release.json` is bound to `c272413`, and `deploy.py` refuses another commit while it exists (08's note on page 27).
- **Pablo's hosted check of AC16 to AC19** after the release. AC19 counts only from the release after this one, because this release still loads through the old worker.
- **Old tabs during that release** may also show the old "Close all LifeBuckets tabs" note once. That note comes from the old page code, which this change cannot reach (*inferred*, not probed).
- **The merge into main** waits for the hosted check, as AC14 says.

[Evidence and method](sprint-006-screen-fixes-review-evidence.md) lists the suite runs, the probes and what this review did not cover.
