# Sprint 006 review: the tracker sheet

This is ASFG-10's independent review of the Sprint 006 implementation. In it, each signed-in user links a tracker spreadsheet they own, and the life map reads and writes it. 00 Governance asked for this review before any commit or release. The reviewer is an AI agent that neither designed nor built the change, and Pablo decides whether that counts as independent.
**Revision.** The uncommitted worktree on `codex/sprint-006-tracker-sheet` over commit `fa6c20e`, re-reviewed after 09's fixes on 30 November 2026. Its 54 scope paths, 23 modified and 31 new, are fingerprinted in the [reviewed-files list](evidence/sprint-006-reviewed-files-sha256.txt). The commit Pablo approves should match that list file for file. Any other content needs a fresh look.
**Status.** This is a recommendation only. It accepts nothing, authorizes no commit, merge or release, and writes no review receipt.

```mermaid
flowchart TB
    a["No valid ID token: 401,<br/>before any Google call"] --> e["Verified Google<br/>email, else 403"]
    e --> l["Stored link<br/>for this uid only"]
    l --> o["Owner re-check<br/>on Drive"]
    o --> k["Per-sheet lock,<br/>fresh read, 409"]
    k --> w["One RAW cell, or the<br/>guarded column-F clear"]
    o -.-> L1["L1 fixed: a throttled<br/>403 keeps the link"]
    k -.-> M1["M1 fixed: the lock waits<br/>for a timed-out call"]
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef fixed fill:#e0f2fe,stroke:#0369a1,color:#1f2937
    class a,e,l,o,k,w ok
    class L1,M1 fixed
```

*Figure: The checks every tracker request passes after linking. All of them held under review. Blue notes mark the two fixes on this path.*

## Verdict: ready to commit

The recommendation is now **ACCEPT WITH CONDITIONS**. 09 fixed M1, L1, L2, L3 and N1, each with a new test. I confirmed each fix by reading the code and its test. For M1, L1 and L3 I also re-ran my probes. L4 and L5 stay open as Low follow-ups and do not block a commit.
There are two conditions. Commit exactly the files in the reviewed-files list. And treat the change as unreleased until the items under "Before release" are done, starting with the hosted check S006-AC15.
Earlier the same day, the first pass found "ready after fixes" (CHANGES REQUIRED, for M1).

## Findings

| ID | Severity | Where, first pass | Finding | Status |
| --- | --- | --- | --- | --- |
| M1 | Medium | `server/tracker.py:212` | After the timeout, the per-sheet lock was released while the write thread ran on. The write landed after the 502 (AC05, AC12). | Fixed. The lock now waits for every call still running on the sheet, and a timed-out write answers `unconfirmed`, saying it may not have been saved. In the probe, a second writer waited until the late write landed. |
| L1 | Low | `server/tracker.py:614` | With a hidden owner email, any 403 from `permissions.list` deleted the link, though Drive also answers 403 for rate limits. | Fixed. Only the error's reason is read. A throttled 403 answers 502 and keeps the link, at link time too. Probed with both reasons. |
| L2 | Low | `app/data/client.ts:132` | Sign-out deleted the saved tracker only after the old Firestore cache cleared (AC08). | Fixed. Saved trackers and colors go first. A browser test covers a blocking tab. |
| L3 | Low | `server/app.py:120` | Tracker and chat log lines never reached Cloud Run, because the root logger stays at WARNING. | Fixed. The `lifebuckets` loggers write at INFO to stderr, message only. Probed under uvicorn's settings. |
| L4 | Low | `server/tracker.py:671` | After an ownership transfer, a stale sheet record refuses the new owner until the old account returns. | Open, a recorded follow-up. |
| L5 | Low, spec | `server/tracker.py:136`, `:733` | Rows after row 1000 are ignored when row 1000 is blank, and Close day leaves their Day cells. 08 decides. | Open, a recorded follow-up. |
| N1 | Nit | `server/app.py:119` | Concurrent requests shared the logged Google status. | Fixed with a per-request context variable, and tested. |

## Before release, outside the code

- **S006-AC15**, Pablo's hosted walk-through. It is also the first run of the real Google client, which so far is tested only against fakes (09's note 3).
- **05's first condition**: on the hosted service, the runtime identity gets a token with the Sheets and `drive.metadata.readonly` scopes, and Drive shows owners' emails.
- **The link database's rules deploy** has never run. In firebase-tools 15.30.0's source, `--only firestore:lifebuckets-links` selects only that database's rules (*inferred*).
- **11's checks**: the identity has no other Firestore grant, so the conditional `roles/datastore.user` really limits it, and it has no user-managed keys.
- **Out of scope**: `scripts/production/initialize-owner.mjs` still reads the old taxonomy path, already recorded as 09's follow-up.

[Evidence and method](sprint-006-review-evidence.md) lists both passes' suite re-runs, each security check and what this review did not cover.
