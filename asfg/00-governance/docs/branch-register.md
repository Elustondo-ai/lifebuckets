# Branch register: tracking branches without owning them

A project often has several branches and worktrees at once: sprint branches, team worktrees, an integration branch and a stable branch. The branch register is one table that says what each branch is for, whether it is ready to move on, and what would be lost if it disappeared.
07 Planning keeps it current. Keeping it grants no Git authority: 07 observes and proposes, and the human decides and acts, or directs a session to act.

```mermaid
flowchart LR
    W["Work branch<br/>sprint, feature or team"] -- "ready; the human merges" --> I["Integration branch"]
    I -- "ready; the human promotes" --> S["Stable branch"]
    S -- "releases come only from here" --> R(["Production"])
    P["07 Planning"] -. "reads, records, reports, proposes" .-> W & I & S
```

*Work moves left to right only through human decisions; 07 watches every branch and reports.*

## Branch names come from the project

The project's root instructions name its integration branch and its stable branch. The register uses those names and never assumes them.
New work branches start from the integration branch. Releases come only from the stable branch.

## One row per active branch

| Column | What it records |
| --- | --- |
| Branch | The local name, and whether the remote has it and is ahead or behind |
| Purpose | The sprint, story or task it serves, with a link |
| Owner | The team or person, and the worktree that has it checked out |
| Target | The branch it merges into next |
| Unique commits | Commits not yet in the target, and commits the target has that it lacks |
| Only here | Whether its worktree holds changed or ignored files that exist nowhere else; never their contents |
| Readiness | Working, Ready, Merged or Drift, with the evidence and the date observed |

Merged means the target already contains the branch, so it is a cleanup candidate. Drift means Git, the remote and the team registry disagree.

| Ready for | Evidence, on the branch's exact commit |
| --- | --- |
| The integration branch | Its stories' review evidence passes, 10 has reviewed it, and nothing needed exists only in its worktree |
| The stable branch | The human has tried it, every suite passed, 10 has reviewed it, its records are committed and 11's release preconditions hold |

## Refreshing it

Read live Git (`git worktree list`, `git for-each-ref`, `git ls-remote`), the team registry (team IDs, worktrees and recorded branches only) and the plan's issues. Do not fetch, check out or write.
Where a record disagrees with live Git, live Git wins and the row says Drift. Record the observation time; without one, the register's freshness is unknown.
07 saves the register in its owned documentation directory.

## Tracking is not authority

| 07 Planning may | Only the human, or a session the human directs, may |
| --- | --- |
| Read branches, worktrees, the remote and the team registry | Create, switch, merge, rebase, delete or push a branch |
| Record each row and its readiness evidence | Promote the integration branch into the stable branch |
| Propose a merge, a promotion or a cleanup | Release, or retire a worktree |

[Sprint start](../../skills/asfg-sprint-start/SKILL.md) still creates sprint branches and Create Team still creates team worktrees. A request that 07 change a branch returns `OUT_OF_SCOPE` to the coordinator.
