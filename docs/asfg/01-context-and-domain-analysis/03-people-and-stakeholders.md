# People and stakeholders

LifeBuckets was built by one person for their own life map, and since Sprint 006 any Google user can link a tracker of their own. The owner of the life map is also the person who decides what the product should do and who approves every commit and release.
AI agents did most of the writing, under human gates. Two companies supply the services that hold or process the owner's data.

```mermaid
flowchart TB
    owner(["Owner<br/>main user, product decider,<br/>approver of commits and releases"])
    app["LifeBuckets<br/>life map and Assistant"]
    agents["AI implementing agents<br/>Codex sprints in 2026-09,<br/>ASFG Claude team from 2026-11"]
    google["Google<br/>Firebase, Cloud Run, Sheets:<br/>holds the life-map data"]
    openai["OpenAI<br/>receives chat text and audio"]
    future(["Possible future collaborators<br/>documented idea only"])
    others(["People the owner writes about<br/>indirect, in chat text"])
    owner -->|"uses daily, reviews, approves"| app
    agents -->|"wrote code and documents<br/>under human gates"| app
    owner -->|"authorizes work, commits, deploys"| agents
    app -->|"stores and authenticates"| google
    app -->|"sends conversation only"| openai
    future -.->|"not supported in code"| app
    others -.->|"may appear in messages"| openai
```

*Figure: Who is involved and how. Solid lines are observed in code or project records; dotted lines are possibilities.*

## Who they are

| Stakeholder | Interest | Evidence |
| --- | --- | --- |
| **Owner** (named Pablo in the project documents) | A calm, useful view of the owner's whole life, available offline on a phone. Final say on scope, data and releases. | Project documents report that the owner chose personal production, Google sign-in and the Montréal region, and authorized each deployment. |
| **AI implementing agents** | Deliver bounded sprints with evidence. Commit, push and deploy only when the owner says so. | Sprint branches follow `codex/sprint-NNN-…`. Records say "implementing agent; no independent review claimed". |
| **ASFG specialist team** | Govern the lifecycle from November 2026. | ASFG installed 2026-11-23 ([`.asfg/project.json`](../../../.asfg/project.json)); Team 001 created on this branch. |
| **Google** (Firebase, Cloud Run, Secret Manager) | Hosts the app and identities, and each user's tracker in their own Google account. | `firebase.json`, `server/tracker.py`, `deploy.py`. |
| **OpenAI** | Provides GPT replies, transcription and the ChatKit widget. | `server/provider.py`, `AssistantChat.tsx`. Requests are sent with `store=False`. |
| **Future collaborators** | Possibly shared use later. | The prior context (`docs/01-context-and-domain-analysis/context.md`, commit `5737a9b`) calls collaboration "a future possibility". Each account sees only its own tracker, and nothing is shared. |
| **People named in chats** | Privacy of what the owner says about them. | Inferred. Chats are free text, and no code treats third-party data specially. |

## What this means for later stages

The owner, the main user, is also the acceptance authority. A user test and a release approval can therefore be the same act, which the records already show, for example in the Sprint 004 review (`docs/10-qa-review/sprint-004-review.md`, commit `5737a9b`).
No independent technical reviewer appears in any record that was read. Every review so far was done by the implementing agent itself.
