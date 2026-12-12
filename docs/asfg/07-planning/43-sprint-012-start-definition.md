# SPRINT-012 start definition: register, connect Drive, close safely

On 12 December 2026 Pablo removed the Drive proof gate and asked for the build: "please implement the right architecture and writ unit tests and i will test de app live in dev". 00 treats that as his order to start SPRINT-012 once the owner pages reflect the full-drive decision. This page restates the approved scope ([page 40](40-sprint-012-decisions-and-scope.md)) as the sprint's start definition, for 00 to pass to `asfg sprint start`. The exact strings are in [43-sprint-012-start-definition.json](43-sprint-012-start-definition.json).
**Status.** ASFG-07, 12 December 2026. **Ready for `asfg sprint start`:** objective approved, 19 criteria and 198 paths final. It writes no sprint state and commits nothing.

```mermaid
flowchart LR
    t["08's task table:<br/>198 paths"] --> k["00's docs commit:<br/>a clean tree"] --> s["asfg sprint start<br/>SPRINT-012"] --> b["Build with<br/>unit tests"] --> live["Pablo's live<br/>test on dev"]
    ds["Dev setup by 11,<br/>each with Pablo's yes"] --> live
    classDef wait fill:#fef3c7,stroke:#b45309,color:#1f2937
    class ds wait
```

*Figure: What stands between today and Pablo's live test. Amber steps are not done yet.*

## The definition

| Field | Value |
| --- | --- |
| ID | `SPRINT-012` (D1) |
| Branch | `codex/sprint-012-register-drive-close`, from Team 001's current branch after 00's docs commit; it holds everything `dev` has plus SPRINT-010's closure and the docs |
| Objective | Approved by Pablo on 12 December ("Approve"); the exact string is in the JSON's `objective` |
| Criteria | 19, S012-AC01 to AC19, copied exactly from 04's [page 20](../04-benchmarks-and-eval-strategy/20-sprint-012-criteria.md) (`27ab21c78e28`), in the JSON's `acceptance` |
| Scope | 197 exact files from 08's [task table](../08-low-level-design/34-sprint-012-task-table.md) (`6f6b0a8adbf5`): 98 existing at `7a338b8`, including the starter at `lifebuckets-master/lifebuckets-tracker-template-v1.xlsx`, and 100 new, in `server/gwi/`, `app/features/account/`, `e2e/account/` and elsewhere. Planning expanded every entry and matched 08's counts. None is a directory or under an `asfg` folder. `server/provider.py` is in T2, only for 05's comment fix |
| Tasks | 08's T1 to T8: the Google integration component first, then membership, connecting a folder and closing into a copy side by side, then browser data, screens and journeys, with hosting and the starter any time before T8. Skip to Do and the R5 composer stay out |

## Dev setup: tasks for 11, each needing Pablo's yes

| # | Task in `lifebuckets-dev` | Note |
| --- | --- | --- |
| DS1 | Add the `drive` scope to the OAuth consent screen | Restricted scope. Dev stays In production, unverified, so refresh tokens don't expire after 7 days as they would in Testing |
| DS2 | Create a web OAuth client with the redirect `/api/drive/callback` on dev's address | Dev only; production stays separate |
| DS3 | Put the client secret in Secret Manager, readable by the runtime identity | No secret in the repository or in any log |
| DS4 | Create a KMS key for refresh tokens, usable by the runtime identity | 05's page 24 |
| DS5 | Set the allowlist of Google accounts that may connect Drive | Pablo's "Anyone locally": registration and local mode are open to anyone |
| DS6 | Prepare disposable Google accounts for the live test | Pablo; no personal data in any record |

## Before and after the start

1. **Before:** 00's docs commit for a clean tree, then the branch and `asfg sprint start` with the JSON's values, then a read-back of `sprint status`.
2. **Skipped:** the sprint align. 00 decided this, because Pablo wants implementation.
3. **In parallel with coding:** DS1 to DS6, which 00 takes to Pablo one at a time. 03 confirmed UC-17 to UC-22 on 12 December and added UC-23, Disconnect Google, now covered by S012-AC19, which Pablo approved ("Add it (Rec.)").
4. **If 04's page 20 or 08's page 34 changes before the start,** Planning refreshes the JSON.
