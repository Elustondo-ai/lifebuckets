# LifeBuckets architecture

LifeBuckets is a personal web application. Its life map is a React single-page app that shows each user's own Google tracker sheet, which a small Python service reads and writes as its runtime identity; the same service sends the Assistant's chat to OpenAI.
This folder explains how that is built and why, and keeps the ideas that are still only proposals clearly apart from what exists.

**Baseline.** Code and documents were read at commit `5737a9b` on branch `asfg/team/001` on 30 November 2026. Nothing was built, run, tested or deployed for this work, and no cloud resource was inspected. Pages 01 and 17 were brought up to date with the code at `2cf4df1` on 9 December 2026, after Sprint 006 moved the map to the tracker; page 02 now records the earlier Firestore path.

**Status.** Proposed by ASFG-05 (Architecture) for review. No human has reviewed or accepted this folder. Approvals and status labels in the older documents do not carry over.

```mermaid
flowchart TB
    built["<b>Built: described from the code</b><br/>01 At a glance · 17 Tracker sheet design<br/>03 Assistant chat path · 04 Deployment<br/>05 Scaling and state"]
    proposed["<b>Proposed: not built</b><br/>06 Proposed evolution<br/>07 Agent collaboration<br/>21 to 23 v2.1, built on dev<br/>24 to 38 SPRINT-012 design<br/>39 to 47 SPRINT-013 planning"]
    records["<b>Records</b><br/>02 Life map before Sprint 006<br/>08 Documented versus built<br/>09 Migration record · decisions/"]
    built -->|"may grow toward"| proposed
    built -->|"checked and traced in"| records
    classDef ours fill:#dbeafe,stroke:#1d4ed8,color:#1f2937
    classDef idea fill:#f3f4f6,stroke:#6b7280,stroke-dasharray:4 3,color:#1f2937
    class built ours
    class proposed idea
```

*Figure: How the folder is organized. The main architecture picture is in [01 At a glance](01-architecture-at-a-glance.md).*

## Reading order

| Document | What it answers |
| --- | --- |
| [At a glance](01-architecture-at-a-glance.md) | Who uses LifeBuckets, its two screens, where our code runs and the five choices behind it |
| [Life map data path](02-life-map-data-path.md) | Before Sprint 006: how the map read Firestore directly, with no server of its own; superseded by page 17 |
| [Assistant chat path](03-assistant-chat-path.md) | How a chat turn is authenticated, limited and sent to OpenAI |
| [Deployment and environments](04-deployment-and-environments.md) | How Hosting and Cloud Run are released, and what keeps local and production apart |
| [Scaling and state](05-scaling-and-state.md) | Why the chat service runs one instance, and what must change before it can run more |
| [Proposed evolution](06-proposed-evolution.md) | The September sketch of collaborating agents, and how far the code has come |
| [Agent collaboration principles](07-agent-collaboration-principles.md) | How future agents should exchange tasks and events safely |
| [Documented versus built](08-documented-versus-built.md) | Which claims in the older architecture documents still hold |
| [Migration record](09-migration-record.md) | What came from the old folder, what was skipped, handoffs and open questions |
| [Sprint 006 alignment review](10-sprint-006-alignment-review.md) | First pass on the Google Drive design; pages 11 to 14 hold the design, flow, trace and scope check |
| [Sprint 006 correction round](15-sprint-006-correction-round.md) | The design revised for Pablo's choices, and the current verdict; not built |
| [Sprint 006 sign-in token option](16-sprint-006-sign-in-token-option.md) | Pablo's Firebase sign-in idea, compared with the stored-token design; considered and not chosen |
| [Sprint 006 tracker sheet design](17-sprint-006-tracker-sheet-design.md) | Rescope: each user links their own tracker sheet, which the chat service reads and writes as the map's source; supersedes pages 10 to 16 and the Drive access decision; built in Sprint 006 and running as release 1 |
| [Daily-cycle sprint align, first pass](18-daily-cycle-alignment-review.md) | Whether the proposed cycle route, block write and guards hold, with a correction round; final verdict ALIGNED, with commitments and sources on page 19 and the Close history and check-in on page 20 |
| [Background saving: timing and retries](21-background-save-timing-and-retries.md) | v2.1's batch route, retry and conflict defaults, recorded after Pablo chose to queue marks on the device; and how to tell our rate limit from Google's |
| [v2.1 check-in and reflections](22-v2.1-check-in-and-reflections.md) | Where Feel's four measures and reflection text are kept, History at 20 columns, and the move from Sprint 009's cells |
| [v2.1 assistant route](23-v2.1-assistant-route.md) | Why read-only help in the bottom bar needs `POST /api/chatkit/ask`, and what Pablo's whole-screen choice sends to OpenAI |
| SPRINT-012 design: [24 files and grant](24-sprint-012-user-owned-files.md), [25 membership](25-sprint-012-membership-and-local-store.md), [26 folder](26-sprint-012-connecting-a-folder.md), [27 close](27-sprint-012-close-into-a-copy.md) | The member's stored Google grant and full `drive` scope; membership and local store; choosing the root and finding files; Close into a verified copy |
| SPRINT-012 decisions: [28 token models](28-sprint-012-token-models-compared.md), [29 proposed ADRs](29-sprint-012-proposed-adrs.md), [30 root boundary](30-sprint-012-root-boundary-and-risk.md), [31 verifiable by design](31-sprint-012-verifiable-by-design.md) | Pablo's stored-key choice; the review's ADRs with 05's view; the root boundary, the allowlist and the remaining risk; the data lifecycle and future verification |
| SPRINT-012 verification readiness: [32 checklist and sources](32-sprint-012-verification-readiness.md), [33 brand and policy](33-sprint-012-brand-domain-and-policy.md), [34 scope and Limited Use](34-sprint-012-drive-scope-and-limited-use.md), [35 security and CASA](35-sprint-012-security-and-casa.md), [36 deletion](36-sprint-012-deleting-and-keeping-data.md), [37 risks and decisions](37-sprint-012-rejection-risks-and-decisions.md), [38 decisions rated](38-sprint-012-decisions-reviewed-for-verification.md) | What Google's brand, restricted-scope and CASA reviews require, where the design meets it, each gap's owner and due stage, the choices left to Pablo, and pages 24 to 31's decisions rated pass, risk or fail |
| SPRINT-013 hybrid access, planning: [39 alternatives](39-sprint-013-hybrid-access-alternatives.md), [40 ADRs](40-sprint-013-proposed-adrs.md), [41 components](41-sprint-013-components-and-routing.md), [42 registration](42-sprint-013-registration-sequence.md), [43 credentials](43-sprint-013-credential-lifecycle.md), [44 trust boundaries](44-sprint-013-trust-boundaries.md), [45 threats](45-sprint-013-threat-model.md), [46 lifecycle and stores](46-sprint-013-information-lifecycle-and-stores.md), [47 verification readiness](47-sprint-013-verification-readiness.md), [48 API answers for the UI model](48-sprint-013-api-answers-for-ui-model.md), [49 adopted-tracker migration](49-sprint-013-adopted-tracker-migration.md) | Folder sharing plus `drive.file` replacing full `drive`; the four decisions for Pablo; unproven until 06's experiments pass |

## Decisions

- [Assistant chat server runtime](decisions/Assistant%20chat%20server%20runtime/README.md): Python ChatKit server, selected as the Sprint 004 records report.
- [Messaging between future agents](decisions/Messaging%20between%20future%20agents/README.md): Pub/Sub or Kafka, undecided.
- [Google Drive access for the server](decisions/Google%20Drive%20access%20for%20the%20server/README.md): Picker with `drive.file` and a stored refresh token, selected by Pablo for Sprint 006.

## How claims are labeled

Like the [Context package](../01-context-and-domain-analysis/README.md), these pages say **code shows** for what was read in the source, **documents report** for older project records not re-checked here (all cloud facts), and say so when something is **inferred** or **unknown**.
Older sources outside `docs/asfg/` are cited by path at commit `5737a9b`, so the citations stay valid after the old `docs/` folders are removed.
