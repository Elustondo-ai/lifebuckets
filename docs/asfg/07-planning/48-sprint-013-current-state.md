# SPRINT-013: current state, 13 December 2026

Status: deliverable 1 of the [planning brief](44-sprint-013-planning-brief.md), written by 07 from the records cited. Planning only. Each status statement names its source; nothing was re-run for this page.

```mermaid
flowchart LR
    u["User"] --> app["LifeBuckets on dev<br/>ab386a8, revision 00011-qqw"]
    app --> fb["Server folder browser<br/>(GUI 28): shows the Drive tree"]
    app --> tok["One refresh token per user,<br/>KMS-encrypted"]
    tok -->|"full drive scope<br/>(restricted)"| d["The user's whole Drive,<br/>held to a root folder in code"]
    rt["Runtime identity<br/>lifebuckets-chat"] -->|"legacy shares"| d
    classDef gap fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    class fb,d gap
```

*Figure: What dev runs today. The red parts are what SPRINT-013 replaces: the Drive tree on screen and the full-Drive grant behind it.*

## The code and the sprint record

- **SPRINT-012 closed unfinished** on 13 December, receipt `3fd576f4`: 18 criteria UNVERIFIED and one FAIL. The fail is S012-AC15: the six new browser specs passed 6 of 20 tests on their first run.
- **Dev runs `ab386a8`**, Cloud Run revision `lifebuckets-chat-00011-qqw` ([11 page 26](../11-operational-reality-devops-and-user-acceptance/26-sprint-012-dev-oauth-setup.md)). The closure commits `5a2ac47` and `e7eb7f9` are on `codex/sprint-012-register-drive-close` and not pushed. `origin/main` holds none of the work from 006 to 012 ([page 47](47-sprint-registry-rows-proposal.md)).
- **On dev today:**
  - anyone may register and work in local mode;
  - allowlisted accounts connect Drive through the backend's authorization-code flow, with the full `drive` scope and a KMS-encrypted refresh token;
  - a server-side folder browser chooses the root;
  - Close day copies the tracker into History (05 pages 24–31).
- **First real connect, 13 December:** a family tester connected, and Pablo confirmed "it worked". The logs show no errors (11 page 26).

## Google, identities and grants

- **Consent screen:** External, In production, unverified, 0 of 100 users. It lists `openid`, `userinfo.email`, `drive.file` and the restricted `drive` (11 page 26).
- **Identity:** the runtime identity `lifebuckets-chat` is today's sharing address and holds Firestore, KMS and the client secret. The dev project has no organization above it ([11 page 28](../11-operational-reality-devops-and-user-acceptance/28-sprint-013-integration-identity-and-consent.md)).
- **Grants:** one stored full-drive grant, the family tester's first account. Members: one `linked`, one `linked_no_folder` (Pablo's main account) and one `local`. Production holds none ([11 page 30](../11-operational-reality-devops-and-user-acceptance/30-sprint-013-migration-and-rollback.md)).
- **Allowlist:** four accounts may connect Drive (11 page 26).

## What testing found

- **The trust problem.** The first real tester felt the app was reaching their whole Drive when the folder browser showed their Drive structure. That browser works only because of the full scope ([page 44](44-sprint-013-planning-brief.md)).
- **The dev-test queue:** 08's F1–F5 and R1–R9, from the dev tests by Pablo and the family tester. These are three bugs, clarity fixes and parked ideas, placed by Q3 ([08 page 35](../08-low-level-design/35-sprint-013-dev-test-queue.md)).

## Security items carried forward from SPRINT-012 (receipt `3fd576f4`)

- "Rotate the dev OAuth client secret, which appeared in a screenshot in 00's chat."
- "Clean up the Drive proof assets: the proof OAuth client (its secret was exposed earlier), the Picker key and the proof files in Pablo's Drive."
- "An independent review of SPRINT-012 by ASFG-10."
- 07 has asked 11 for the current status of the first two. These belong to a sprint about security and privacy, so the scope page lists them for Pablo.
