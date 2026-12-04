# Handoffs and open questions from the planning migration

The old planning folder held much more than plans: acceptance criteria, component contracts, task lists and deployment plans.
Under ASFG those belong to other stages, so Planning did not copy them and lists them here for their owners. The coordinator decides the actual routing.
The old folders are due to be deleted. Material no owner migrates stays retrievable from Git at commit `5737a9b`; the [migration record](06-migration-record.md) names every file.
The questions at the end need Pablo's answer before the next sprint can be proposed.

```mermaid
flowchart TB
    p07["07 Planning migration"]
    subgraph scope["Decide scope and stories"]
        direction TB
        p02["02 Purpose<br/>Assistant and sync in scope?<br/>color meanings"] ~~~ p03["03 Use Cases<br/>stories for 006, 007,<br/>day closing"]
    end
    subgraph records["Adopt the old records"]
        direction TB
        p04["04 Benchmarks<br/>old acceptance IDs<br/>and e2e gate"] ~~~ p05["05 Architecture<br/>sprint contracts,<br/>ChatKit runtime"] ~~~ p08["08 Detailed Design<br/>task history,<br/>LB-004, LB-011"]
    end
    subgraph delivery["Close delivery gaps"]
        direction TB
        p09["09 Build and Test<br/>broken taxonomy path"] ~~~ p10["10 Review<br/>no independent review"] ~~~ p11["11 Operations<br/>deployment plans,<br/>mic check, releases"] ~~~ p00["00 Governance<br/>old sprint rules,<br/>dev branch, numbering"]
    end
    p07 --> scope
    p07 --> records
    p07 --> delivery
```

*Figure: Where each finding from this migration should go next.*

## Handoffs

| To | Proposal |
| --- | --- |
| 02 Purpose | The old intent (`docs/02-intent/intent.md`) excludes "automatic source synchronization, AI automation", yet Sprints 004 and 005 delivered a GPT Assistant and the backlog proposes Drive and Sheets sync. Decide whether these are in scope. OD-01, color meanings, is still open. |
| 03 Use Cases | Write owner stories for Drive access, Sheets sync and day closing, so Planning can quote them instead of the old backlog. OD-02, OD-03, OD-04, OD-07 and OD-08 are interaction decisions. |
| 04 Benchmarks | Adopt or retire the old acceptance IDs: S1-01 to S1-09 and the one-command `npm run test:e2e` gate, Sprint 003's acceptance list, and S005-AC01 to AC07. |
| 05 Architecture | The sprint component contracts, the Sprint 004 integration design and its Python ChatKit runtime decision are architecture records kept in the planning folder. OD-05, OD-06, OD-09 and OD-12 need a recorded decision. |
| 08 Detailed Design | The sprint task lists are historical tasks. LB-004's row order no longer matches Sprint 003's design, and LB-011 must be settled before any server sync. |
| 09 Build and Test | The broken taxonomy path probably breaks the end-to-end gate that every next sprint relies on. |
| 10 Review and Release | No sprint has a recorded independent review. |
| 11 Operations | The deployment plans and tasks for Sprints 001, 002 and 004 sit in the planning folder. Sprint 005's hosted microphone check is pending, and the release commits are missing from this repository. |
| 00 Governance | The old rules (Plan committed before Tasks, previous sprint merged and its branches removed before the next, branches named `codex/sprint-NNN-short-name`) differ from ASFG sprint start. There is no `dev` branch here. The old registry is stale and was left untouched pending deletion of the old folders. |

## Questions for Pablo

1. Was Sprint 005 merged and its branch removed, and did the hosted microphone check pass?
2. Should Sprints 001 to 005 stay accepted as they are, or be independently reviewed before the next sprint?
3. Where is the `dev` integration branch for this repository, or should `main` take its place?
4. Should the next ASFG sprint continue the numbering at 006?
5. Which comes next: Google Drive access and Sheets sync, server-saved color edits, or day closing?

See the [delivery gaps](02-delivery-gaps.md) and [Product Backlog candidates](04-product-backlog.md) for the evidence behind these questions.
