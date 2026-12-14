# SPRINT-013 — Constrained Google Drive Integration: the plan for Pablo

Status: 07's consolidated plan, 13 December 2026, for Pablo's approval through 00. It summarizes the owners' pages and links them. The start definition is [page 51](51-sprint-013-start-definition.md), and Pablo's decisions are word for word on [page 46](46-sprint-013-pablos-decisions.md).

```mermaid
flowchart LR
    you["Your setup<br/>S2, S4–S7"] --> e["1 Experiments<br/>on dev"] --> g{"2 Your<br/>go/no-go"}
    g -->|"go"| b["3–4 Build: access,<br/>four steps"] --> t["5 Tests"] --> d["6 Deploy<br/>to dev"] --> u["7 You test it live"]
    g -->|"blocker"| alt["Alternatives<br/>for you"]
```

*Figure: Your setup, then the experiments and your gate, then the build, and finally your own test on lifebuckets-dev.*

## What you get at the end (your Definition of Done)

A working app on lifebuckets-dev with the complete new registration. You choose a folder, share it with the LifeBuckets integration account, paste its link, and allow file creation (`drive.file`). The server checks ownership, sharing and isolation, and LifeBuckets creates your tracker as your file in that folder. Security and revocation are verified. You get a live URL and clear instructions. There is no Picker, no Google token in the browser, no full-Drive request and no production change. 04's 35 criteria check each item ([04 page 21](../04-benchmarks-and-eval-strategy/21-sprint-013-criteria.md), and [page 23](../04-benchmarks-and-eval-strategy/23-sprint-013-proof-criteria.md) for phases 1 and 2).

## Your manual steps before the start ([11 page 32](../11-operational-reality-devops-and-user-acceptance/32-sprint-013-manual-setup-before-start.md), exact values there)

- **S2:** create the OAuth client "LifeBuckets hybrid proof" (Web application, no JavaScript origin, redirect `https://lifebuckets-dev.web.app/proof-callback.html`), and paste its secret into `lifebuckets-hybrid-proof-client-secret`.
- **S4:** rotate the dev client's secret, which appeared in a screenshot. **S5:** disable the old proof client's exposed secret.
- **S6:** create the throwaway test account T2. **S7:** make the test folders and files in T1 and T2, shared exactly as listed.
- **S3**, adding the static callback page to "LifeBuckets dev server", can wait until phase 6. S1 and S8 are done, and 11 does S9 with your yes.

## The seven phases, owners and size

| Phase | Who | Notes |
| --- | --- | --- |
| 1 Experiments on deployed dev | 09 builds the flagged test path; 06 runs A–G with you | One session, about half a day of your time |
| 2 Go/no-go gate | You decide | If C1 fails: C6 (your Q12 exception) or an app-made folder |
| 3 Hybrid access, 4 four steps | 09 and GUI — React | Plus the queue fixes you chose (Q3) |
| 5 Tests | 04 and 09 | Includes the people test (08 page 36) |
| 6 Deploy to dev and migration | 09 and 11 | Each revoke needs your yes |
| 7 Your live test | You | The live URL and instructions (AC24) |

09's estimate, with the queue fixes you chose and the one-time tracker copy (Q9), is about 22–37 working days, or about 19–33 if the per-tab copy works in experiment C4, before the gate, the people test and your test ([09 page 17](../09-build-and-test-cycle/17-sprint-013-feasibility-sizes.md)).

## Decided on 13 December

The four-step baseline, the binding by owner check (Q2), the dedicated account (Q1), one sprint in seven phases, the create-then-place exception (Q12), the start with your constraints, retiring full Drive (Q4), the queue (Q3), the objective ("Approve"), the one-time tracker copy (Q9) and no reads outside the folder (Q9b).

## Still to ask you, one at a time, during the sprint (none blocks the start)

- **Q15**, before T6: the new tracker keeps an extra tab, "About this migration", because nothing may be deleted. Keep it (Rec.), or rebuild the first tab instead.
- **Q13 and Q14**, before T8: may a failing folder be swapped during the move (Rec. yes); and a rollback runs in local mode only (Rec.).
- **Q10:** warn or block a folder anyone with the link can open.
- **F2:** an "Account" row in the menu.
- **Q8**, after experiment G: who removes the share at Disconnect.
- **Q7:** your philosophy line on purpose page 01.
- **Q5** (F5) is settled by ADR-15 plus 11's exclusion. **Q6** is each revoke's yes, in phase 6. **Q11** is S4, S5 and the S13 cleanup.
