# Intended: the approved Sprint 006 definition

![Intended: the objective, then the scope growing from 52 to 60 paths, ending at Pablo's approved restart.](slide.svg)

Planning's job is to say what has been agreed and what comes next. This slide is what is agreed for the current sprint.

Sprint 006 has one objective. Any signed-in Google user links a tracker spreadsheet they own. Their life map then shows its Daily tab for the open day, and writes color changes, the open day and Close day back to the sheet. The server does this as its own Google identity, so nobody grants LifeBuckets access to their Google account.

Pablo approved the current definition on 2 December, when he chose "Approve restart" in 00 Governance's chat. That fixed the scope at 60 exact paths and the acceptance at 19 criteria, S006-AC01 to AC19.

The scope reached 60 in recorded steps. Planning's [page 23](../../../../23-sprint-006-rescope.md) took 52 paths from 08's six tasks. When the sprint started on 1 December, it also took the Assistant journey test that page 23 had flagged, which made 54. After his first hosted check, Pablo added screen fixes. Two of them needed files outside the scope, so the sprint was closed as unfinished and restarted with six more paths.

Two things are still drafts. No Planning page has a human review receipt, because Pablo deferred receipts. And 04's [criteria page](../../../../../04-benchmarks-and-eval-strategy/14-sprint-006-tracker-criteria.md) still says Pablo has not approved its wording, although the running sprint uses that wording.

## Fine print

- **Definition:** [`.asfg/sprint.json`](../../../../../../../.asfg/sprint.json) at commit `7a92fb4`: SPRINT-006, status active, 60 paths, 19 criteria, SHA-256 `ca6158f39c34…`. The objective on the slide is copied from it word for word. Evidence status: current.
- **Approval:** the human decision in the [closeout receipt](../../../../../../../.asfg/sprint-closeouts/0809b0be-4942-4b70-be53-9c70905d789e.json), recorded by 00. It says Pablo chose "Add to this sprint" for the update fix, then "Approve restart". The receipt dates it 2 December 2026 in UTC; the restart commit `212aefa` carries 1 December, 22:56, Pablo's local time.
- **52 paths:** the task table on page 23, identical to 08's [page 24](../../../../../08-low-level-design/24-sprint-006-tracker-browser-and-tasks.md).
- **54 paths:** the closed sprint's snapshot in the same receipt adds `e2e/chatkit/assistant.spec.ts` and its companion page. No record of the start decision itself was found; the start is dated by commit `14558e7`.
- **60 paths:** the restart adds `app/routes/assistant.tsx`, `app/shell/OfflineShell.tsx` and `e2e/build-shell.mjs`, each with its companion page, for screen fixes 3 and 5 on 08's [page 27](../../../../../08-low-level-design/27-sprint-006-screen-fixes.md).
- **Draft status:** page 23 calls itself a final draft and authorizes no code. Receipts were deferred by Pablo, as 00 relayed; `.asfg/document-reviews.json` holds none for these pages.
- **Earlier history:** the Drive-access Sprint 006, closed unfinished on 1 December (receipt `a3078b61`), is superseded and not shown.
