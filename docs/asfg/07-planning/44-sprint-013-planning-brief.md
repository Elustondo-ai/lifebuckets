# SPRINT-013 planning brief: security and privacy, hybrid Google access

Status: planning only. This page starts no sprint and authorizes no code. 07 wrote it on 13 December 2026, at 00's request, as the one brief every owner reads.

Pablo's words to 00 on 13 December: "I want the next sprint be primarily about improving the security & privacy experience. We will use a hybrid approach to access the user's Google folder, both with service account sharing and OAuth 2."
The full assignment, which Pablo wrote with Codex, has 18 deliverables and experiments A–G. It is copied word for word in 00's note `next-sprint-assignment-hybrid-access.md`, in Team 001's shared notes folder, with 00's notes (to weigh, not decisions). Pablo's reference is the five-page PDF "Your life. Your information. Your control." Read both before answering.

**The id is SPRINT-013.** SPRINT-011 is Team 002's proposed split. SPRINT-012 closed unfinished on 13 December (receipt `3fd576f4`).
**What changes.** SPRINT-012 uses the full `drive` scope, held to a root folder in code (D2, revised 12 December). The assignment asks for `drive.file` plus folder sharing with a service account, which reverses D2 for the default flow. The full-drive flow on dev stays the working baseline until the experiments pass.
**Tester evidence, 13 December, relayed by 00.** The first real tester felt the app was reaching their whole Drive when GUI 28's folder browser showed their Drive structure. That browser works only because of the full scope. In the binding decision, showing a Drive tree counts as a trust cost, the Picker's included.
**Baseline, 13 December.** Pablo, relayed by 00: "really liked codex proposal". So plan with the assignment's four steps as the baseline, binding the folder by a pasted link plus an owner check, with no Drive tree shown. The app-created folder and the Picker stay alternatives, used only where experiments C and D show that a pasted link plus `drive.file` can't create files in the chosen folder. Pablo decided the binding on 13 December, word for word on [page 46](46-sprint-013-pablos-decisions.md).

```mermaid
flowchart LR
    brief["07 brief<br/>this page"] --> w1
    subgraph w1["Wave 1, in parallel"]
        a05["05 with google-verification<br/>architecture, security, policy"]
        a06["06 proof plan<br/>experiments A to G"]
        a0x["02 purpose, 03 stories,<br/>09 feasibility, 11 identities,<br/>08 onboarding UX"]
    end
    w1 --> w2
    subgraph w2["Wave 2"]
        a04["04 criteria and tests"]
        t08["08 task table, exact paths"]
    end
    w2 --> asm["07 assembles<br/>the package"]
    asm --> dec["Decisions to Pablo<br/>one at a time, via 00"]
    dec --> start["Start definition,<br/>only after Pablo approves"]
```

*Figure: Who answers in which order. Wave 2 needs wave 1's pages; Pablo's approval comes before any start definition.*

## Asks, by owner (numbers are the assignment's deliverables, § its sections)

| Owner | What to return | Baseline to revise |
| --- | --- | --- |
| 05 Architecture, with its google-verification sub-session | 2 alternatives and trade-offs; 3 ADRs; diagrams 4 (components), 5 (registration), 6 (credential lifecycle), 7 (trust boundaries); threat model (§9); verification readiness (§10); information lifecycle (§13); Drive versus Firestore (§14). Recommend how a folder is bound to its owner (baseline: a pasted link with an owner check; alternatives: a LifeBuckets folder the app creates, or Picker) and which service-account identity to use | 05 pages 24–38 |
| 06 POC | 8: a proof plan for experiments A–G on an ordinary personal account, a pass rule for each, the gate, and what goes to Pablo if one fails | 06 pages 15–16 |
| 02 Purpose | Check the purpose against the PDF's five commitments, and say what changes from D2 | 02 page 11 |
| 03 Use cases | 9: user stories for the four-step connect, retry, disconnect and revoke, and moving current full-drive users | 03 pages 19–20 |
| 08 Specs | The onboarding spec and copy (§5, §6); later 11, the work breakdown as a task table with exact paths; with 09, where the dev-test queue (F1–F5, R1–R9) fits | GUI 26–28 and 32; 08 page 34 |
| 09 Coding | Feasibility on the current code (`server/gwi/`, `server/provider.py`): what SPRINT-012 code is reused, effort per item, risks, and sizes for the dev-test queue | SPRINT-012 build |
| 11 Operations | A dedicated integration service account (no keys, used by impersonation, separate for dev and prod); the consent screen moved to `drive.file`; test accounts for the experiments; migration and rollback of the three dev full-drive grants; F5, codes in logs | 11 pages 26–27 |
| 04 Evaluation | 10: criteria (functional, security, experience, architecture, §16) and 12: the testing strategy, once 05, 06 and 08 answer | 04 page 20 |
| 07 Planning | 1: current state; 13–18 assembled from the owners' pages; the sprint registry rows, as a proposal for 00 | pages 40–43 |

## Rules for every answer

- Planning only: no code, no deploy, no sprint start, and nothing committed.
- Revoke no real user's grant and remove no sharing. The experiments are planned now and run only inside the approved sprint, with disposable accounts and test folders.
- Current official Google documentation is the authority: cite it, and never invent Google's consent wording.
- The hybrid model is unproven until the experiments pass. Never fall back to full Drive access silently.
- Write in your own folder, at most 50 lines a page, each with a checked diagram, and send 07 the links and hashes.
- Every decision for Pablo comes to 07 with a recommended option; 07 sends them to 00 one at a time.

**Timing.** Wave 1 answers are due by the morning of 14 December, and the package goes to 00 for Pablo the same day. If 05 can't answer, 07 tells 00 at once.
