# Sprint 006 plan: Google Drive access

This is the integrated plan for SPRINT-006, for Pablo, the coordinator, 08 Low-Level Design and 09 Build and Test. It lets the LifeBuckets owner connect Google Drive once and have the server read only the files they pick.
**Status.** Draft by ASFG-07 on 30 November 2026. The stage owners have not reviewed it and Pablo has not approved it. The sprint is active, but no product code starts until the [readiness report](18-sprint-006-alignment-report.md) says `READY_FOR_09`. 08's 17 tasks are folded in, quoted on [page 22](22-sprint-006-tasks.md).

```mermaid
flowchart LR
    gate["Gate<br/>spike P1 and P2,<br/>08 specs reviewed"]
    build["Build<br/>WP1 to WP6<br/>inside the 36 paths"]
    check["Check<br/>WP7: all suites,<br/>companions"]
    hosted["Hosted<br/>WP8: Pablo's AC10<br/>after B5, B9, AC11"]
    close["Sprint review,<br/>then Pablo closes"]
    gate --> build --> check --> hosted --> close
```

*Figure: The four phases. Each phase starts only when the one before it is done; the [sequence page](17-sprint-006-sequence-and-gates.md) gives the exact dependencies.*

## Sprint goal and story

- **Goal (Pablo, 30 November 2026):** "The goal is for the signed-in LifeBuckets owner to connect Google Drive explicitly and for the server to read only the resources the owner approves. Google Sheets synchronization is planned separately for Sprint 007."
- **Story outcome** (backlog candidate 006, quoted in [the backlog](04-product-backlog.md)): "The signed-in user can explicitly connect Google Drive and the server can access only the approved resources."
- **Why, 02 Purpose's draft reason** ([review](../02-purpose/06-sprint-006-alignment-review.md)): *"The owner already keeps much of their life in Google Drive folders and keeps them consistent with LifeBuckets by hand. Sprint 006 lets the owner give LifeBuckets read access to exactly the Drive resources they choose, and nothing else, and take it back at any time. It is the first step toward one place that draws on what the owner already keeps."*
- **Use case:** UC-10 Connect Google Drive, in 03's [catalogue](../03-system-model-and-use-cases/02-use-cases.md). Observable outcomes, quoted from 03:
  - [SC-08](../03-system-model-and-use-cases/14-scenario-connect-google-drive.md): "The owner can see at a glance whether Drive is connected, which files are picked, what the last read returned and why a read was refused. Nothing in Drive changes, and nothing from Drive is saved on the device. The life map, local colors and the Assistant behave as before; the Assistant never sees Drive."
  - [SC-09](../03-system-model-and-use-cases/15-scenario-disconnect-or-revoke-drive.md): "After any of these paths, LifeBuckets reads nothing, shows nothing from Drive and keeps no picked file until the owner connects and picks again. After flow A, Google's own list of connected apps no longer includes LifeBuckets."
- **Acceptance:** S006-AC01 to AC13 in `.asfg/sprint.json`. They match 04's [final criteria](../04-benchmarks-and-eval-strategy/11-sprint-006-drive-criteria.md) word for word (Planning checked this by script), so they are not repeated here.

## Definition of done

1. Every criterion holds, shown by the [evidence methods](../04-benchmarks-and-eval-strategy/12-sprint-006-evidence-methods.md) 04 names; AC10 is Pablo's own hosted record.
2. The companions check, quoted from 04: "every maintained source file the sprint adds or changes has a same-stem Markdown companion updated in the same change. Presence is listed from the diff, and a reviewer reads each companion for accuracy."
3. Changes stay inside the 36 scope paths, and the sprint review finds no Drive or Sheets write.

## Decisions this plan carries, relayed by the Team 001 lead on 30 November 2026

- The stored-token design: Google's Picker with `drive.file`, and a refresh token in Secret Manager. The Firebase sign-in design was considered and not chosen.
- All 36 scope paths kept. 03's three defaults: files only, facts not contents, disconnect clears approvals.
- Final criteria AC01 to AC13. One spike for P1 and P2, run outside the repository, with Pablo doing the Google setup.
- This plan and 08's specifications are written in parallel with the spike.

## Pages

- [Work breakdown](16-sprint-006-work-breakdown.md): nine work packages, their paths, 08's tasks, owners and commitment IDs; the tasks are quoted on [page 22](22-sprint-006-tasks.md).
- [Sequence and gates](17-sprint-006-sequence-and-gates.md): dependencies, order, and the hosted-acceptance prerequisites.
- [Alignment and readiness report](18-sprint-006-alignment-report.md): what alignment found; its result is still open.
