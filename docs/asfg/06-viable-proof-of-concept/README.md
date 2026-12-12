# LifeBuckets proofs of concept

A proof of concept settles one important uncertainty with a small, bounded experiment before the project commits to a solution. A successful proof supports a decision; it does not make code ready for production.
LifeBuckets has run one: the **ChatKit Assistant proof** in Sprint 004 (September 2026). It tested whether a GPT chat page could join the static React app with a small Python server, the existing Firebase sign-in and a key kept on the server. It worked, and its code then went on to become the production Assistant.
For Sprint 006, Pablo approved one short **Google Drive spike** (pages 07 to 10). It never ran and is superseded: the rescoped sprint reads and writes each user's own tracker sheet through the server, and its proof is the hosted walk-through (page 11).
For the proposed daily-cycle sprint, the one-request Close day needs no proof of concept; Pablo's dev walk-through checks it (page 12).

```mermaid
flowchart TB
    q["Uncertainty: can GPT chat join a static Firebase app safely?"] --> x["Experiment: local ChatKit server, simulated and live GPT"]
    x --> f["Finding: 5 hypotheses supported, 2 checks never made"]
    f --> d["What followed: hardened, released, dictation added"]
    d --> r["Still open: 6 risks, 2 experiment candidates"]
```

*Figure: The one proof LifeBuckets has run, from question to what remains open. Each box has its own page below.*

## Reading order

| Page | What it answers |
| --- | --- |
| [The ChatKit Assistant proof](01-chatkit-assistant-proof.md) | Why it was run, the five hypotheses, and how the experiment was set up |
| [What the proof showed](02-chatkit-proof-results.md) | Evidence for each hypothesis, what the run uncovered, what was never checked |
| [The proof versus the code today](03-proof-versus-code-today.md) | How the proof became production, and where old records disagree with the code |
| [Risks the proof left open](04-open-risks.md) | Six open risks and two experiments worth running only if a decision needs them |
| [Where this material came from](05-migration-record.md) | Old sources migrated and skipped, with reasons |
| [Handoffs and open questions](06-handoffs.md) | Findings for other stages |
| [Sprint 006: is a proof needed?](07-sprint-006-poc-decision.md) | The decision, the hypothesis, and why the spike sits outside the sprint's code |
| [Sprint 006 spike: method](08-sprint-006-spike-plan.md) | Permitted paths and data, the session, pass thresholds, stop rules |
| [Sprint 006 spike: Google setup](09-sprint-006-spike-setup.md) | Cloud changes Pablo approved, who does what, expected evidence |
| [Sprint 006 spike: run guide](10-sprint-006-spike-run-guide.md) | Console checklist in order, terminal commands, what each check should show |
| [Sprint 006 rescope: the proof](11-sprint-006-rescope-proof.md) | No separate spike; what the hosted walk-through must show, and when the design goes back to 05 |
| [Daily cycle: the one-request Close day](12-daily-cycle-close-poc-decision.md) | Why no proof is needed, what the dev walk-through must show, and the open risk of a History tab that keeps growing |
| [SPRINT-012 Drive proof: plan](13-sprint-012-drive-proof-plan.md) | The proof Pablo set as SPRINT-012's start condition: hypothesis, checks P0 to P6, thresholds, stop rules |
| [SPRINT-012 Drive proof: setup](14-sprint-012-drive-proof-setup.md) | Accounts A and B, the dev project changes Pablo approved, who does what, the evidence |
| [SPRINT-012 Drive proof: steps](15-sprint-012-drive-proof-steps.md) | What dev has today, Pablo's eight steps with the exact commands, and the dummy proof tracker |
| [SPRINT-012 Drive proof: what the docs settle](16-sprint-012-drive-proof-docs-research.md) | P3 to P6 and refresh tokens from Google's documentation, and what still needs the real run |

## How claims are labeled

These pages follow the [Context package](../01-context-and-domain-analysis/README.md). **Code shows** means read in the source at commit `5737a9b` (30 November 2026). **Documents report** means stated in the Sprint 004 records and not re-checked, which covers every test result and every cloud fact. **Inferred** and **unknown** are said where they apply.
Old documents are cited by path at commit `5737a9b`, because the old folders are due to be deleted. The old, pre-ASFG POC folder, `docs/06-proof-of-concept/`, holds only a generic README; the proof's own records were in the old Planning and Engineering folders.

## Status

Proposed by ASFG-06 (POC) on 30 November 2026 for review; no person has reviewed or accepted these pages. Approvals recorded in the old documents do not carry over to them.
No experiment is running or planned. The Sprint 006 Drive spike never ran and is superseded; the rescoped sprint's proof is part of its hosted walk-through. The daily-cycle Close day needs no proof (page 12, 8 December 2026). Pablo stopped the SPRINT-012 Drive proof on 12 December 2026 after P0 to P2 passed. SPRINT-012's unit tests and his live test on dev replace the rest (pages 13 to 16).
