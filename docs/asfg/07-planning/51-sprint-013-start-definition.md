# SPRINT-013: start definition

Status: **final for the restart**, rebuilt by 07 on 14 December 2026: 181 scope paths (121 existing at `e7eb7f9`, 60 new) and 35 criteria, after Pablo's Q9 and Q9b answers ([page 46](46-sprint-013-pablos-decisions.md)), from owners' files each owner confirmed final.

```mermaid
flowchart LR
    c["04 page 21<br/>criteria"] --> j["Start definition<br/>JSON"]
    t["08 page 37 path list<br/>(T1 from 09 page 19)"] --> j
    d["Pablo's words<br/>page 46"] --> j
    j --> commit["00 commits the<br/>planning package"] --> setup["Pablo's manual setup<br/>11 page 32"] --> start["asfg sprint start<br/>on the new branch"]
```

*Figure: Where each part of the definition comes from, and what happens before `asfg sprint start` runs.*

**Started on 13 December 2026** on `codex/sprint-013-constrained-drive` from `e3cd640` (169 paths, 34 criteria; 00 also applied page 47's registry rows). Before any product code, AC04 was found to contradict 05's routing, so 00 restarts it with this corrected definition: 04's rows AC03–05, AC12, AC13 and AC23 corrected, AC35 added, and 12 paths added for the migration and routing.

## The definition

| Field | Value |
| --- | --- |
| Id and name | SPRINT-013, "Constrained Google Drive Integration" (Pablo's name) |
| Branch | `codex/sprint-013-constrained-drive` |
| Base | `codex/sprint-012-register-drive-close`, after 00's commit of the planning package: dev's `ab386a8`, SPRINT-012's closure commits and the docs |
| Objective | Composed by 07 from Pablo's words of 13 December and approved by Pablo the same day ("Approve"). Its text is in the JSON |
| Scope | 181 exact paths from [08's path list](../08-low-level-design/37-sprint-013-task-table-paths.json): T1 to T8 (the experiments and the build) plus QA and QB (Q3: "Trust + 3 quick (Rec.)"). QC is left out. No path under `docs/asfg`, which the CLI refuses |
| Acceptance | 35 rows, S013-AC01 to AC35: [04 page 21](../04-benchmarks-and-eval-strategy/21-sprint-013-criteria.md) and [page 23](../04-benchmarks-and-eval-strategy/23-sprint-013-proof-criteria.md), copied exactly as "S013-ACnn: text" |
| Phases | Pablo's seven, on [page 49](49-sprint-013-scope-order-and-owners.md); the gate after phase 1 stops the build for Pablo's review |

## Values settled for the setup

- **Proof callback:** the only redirect is the static page `https://lifebuckets-dev.web.app/proof-callback.html`, 06's final choice with 09 (06 page 18). It POSTs the code to `/api/proof/callback`, which accepts POST only, so no code reaches the request log. 11's S9 exclusion stays as a backstop.
- **Integration account:** `lifebuckets-drive` in lifebuckets-dev, created on 13 December with no keys and no project roles.
- **Scopes the code requests:** `openid` and `drive.file` only.

## Before 00 runs the start

1. Done: every owner confirmed their pages final, and the JSON's sources carry those hashes.
2. Pablo approved the objective on 13 December.
3. 00 commits the planning package, applies [page 47](47-sprint-registry-rows-proposal.md)'s registry rows, and leaves the tree clean.
4. Pablo does the manual steps on [11 page 32](../11-operational-reality-devops-and-user-acceptance/32-sprint-013-manual-setup-before-start.md) that phase 1 needs: S2, S4, S5, S6 and S7, with S9 by 11 on Pablo's yes. S1 and S8 are done.
5. 00 creates the branch and runs `asfg sprint start` with the id, objective, each scope path and each acceptance string.
