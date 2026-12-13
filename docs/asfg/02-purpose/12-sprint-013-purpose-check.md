# SPRINT-013: the purpose against Pablo's five commitments

This page checks [page 11](11-sprint-012-purpose.md) (`27f0bfb2cdc3`) against Pablo's direction of 13 December 2026 for SPRINT-013: security and privacy, with hybrid Google access. It answers 02's row of Planning's [brief](../07-planning/44-sprint-013-planning-brief.md) (`43c2f7784578`, untracked).
The sources are Pablo's PDF "Your life. Your information. Your control." (five pages, `0c0f2b59769d`), whose last page states the five commitments and calls the hybrid model a proposal pending validation, and Pablo's assignment, copied word for word in 00's shared note `next-sprint-assignment-hybrid-access.md`, mainly §2 and §11 to §14.
Planning only. Like every Purpose page, it is a draft no one has accepted. The restatements Pablo must approve are on [page 13](13-sprint-013-restatements.md).

```mermaid
flowchart LR
    p["Page 11, the<br/>SPRINT-012 purpose"]
    p --> c1["1. Constrained access<br/>conflicts: full drive scope"]
    p --> c2["2. Visible personal context<br/>meets, for what exists"]
    p --> c3["3. Meaningful control<br/>gaps: disconnect, what remains"]
    p --> c4["4. Responsible AI processing<br/>meets, one tension"]
    p --> c5["5. Verification readiness<br/>gap: tenant isolation"]
    classDef src fill:#e0f2fe,stroke:#0369a1,color:#1f2937
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef part fill:#fef3c7,stroke:#b45309,color:#1f2937
    classDef no fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    class p src
    class c2 ok
    class c3,c4,c5 part
    class c1 no
```

*Figure: Only the first commitment conflicts with page 11; the hybrid model is what removes that conflict. The other gaps are wording the purpose can add.*

## Where page 11 meets the commitments, and where it doesn't

| Commitment (PDF, page 5) | Page 11 meets it | Conflict or gap |
| --- | --- | --- |
| 1. Constrained access: limited OAuth, explicit folder sharing, the folder held by the backend | The backend holds every call to the root folder; nothing is deleted and no sharing changes without the User's explicit authorization; credentials never reach agents | **Conflicts.** With the full `drive` scope, Google's consent covers the whole Drive and only LifeBuckets' code keeps the boundary, so page 11 can only say the app "touches only the root folder". That is a promise, where the PDF asks to earn trust "through architecture, not just through promises" |
| 2. Visible personal context: durable context and outputs in readable formats the User controls | The tracker, the History folder and one verified copy per closed day are the User's own files in their Drive; the tracker is the one live source; closing an account keeps them; the Assistant keeps no profile | **Meets, for what exists.** Local work stays only in the browser, a warned exception with a download at close. Durable personal context (PDF, page 4) isn't in the purpose yet: page 13, question 3 |
| 3. Meaningful control: correction, removal, disconnection, and saying what remains | The User corrects by their own tap or directly in Drive; Close account keeps the files, offers a download, revokes the app's grant and never promises that every access ends | **Gaps.** The purpose names no disconnect short of closing the account, though the app has Disconnect Google (11's [page 30](../11-operational-reality-devops-and-user-acceptance/30-sprint-013-migration-and-rollback.md)). The folder share becomes every User's main access, so ending use must cover both permissions (assignment §8, G). Nothing yet says what LifeBuckets keeps in records, logs or backups. Nothing stops a History copy the User deleted from being uploaded again from its browser copy at a later connect |
| 4. Responsible AI processing: say what goes to AI providers, minimize transfers | [Page 10](10-assistant-help.md): only when the owner asks, never in local mode; the help sheet says what goes to OpenAI, that it isn't used for training and may be held for up to 30 days | **One tension.** "Whole screen", with the root-folder files a screen shows (12 December), can send more than a question needs. Purpose recommends keeping Pablo's choice, bounded by the screen and the question; 05, with google-verification, checks Drive content sent to OpenAI against Google's user-data policy |
| 5. Verification readiness: test denial outside approved resources, tenant isolation and revocation; design for Google's policies | "Verifiable by Design" is now in Pablo's own words (assignment §10; PDF, page 5), so page 11's "not yet in a written record" is out of date. Each registration keeps its map apart; authorized personal users come first | **Gap.** One integration account shared by every User makes tenant isolation a purpose matter: no User may bind or reach another User's folder, and a pasted link proves nothing about who owns a folder (00's note 3). Acceptance question 8 covers neither credential path nor other Users |

## What changes from D2, revised 12 December

- **Default access.** It moves from the full `drive` scope to a folder the User shares with the LifeBuckets integration account, plus `drive.file`, Google's per-file permission for the files LifeBuckets creates. Full Drive is no longer asked for by default and never comes back silently. Until the experiments pass, the full-drive flow on dev stays the working baseline; 11's page 30 moves its grant.
- **Approval.** It goes back to Google's own controls, which the User can inspect in Google: Drive sharing for the folder and per-file consent for the files created. D2's 30 November "resources you approve" holds literally again. Page 11's tension "approval by folder, not by file" closes, and its line about saying the app touches only the root folder gives way to explaining both permissions.
- **The server's identity returns** as a dedicated integration account that 05 and 11 design, so page 11's "this reverses page 07's access through the server's identity" no longer holds.
- **Ending use.** Close account, and a disconnect the purpose now names, end both permissions.
- **What stays:**
  - the root folder in the User's own My Drive, held by the backend;
  - the participant principle: files the User or other apps add to the folder stay in reach, now through the share (experiments A and B);
  - Pablo's 12 December boundaries;
  - the tracker and History folder, owned by the User;
  - edits to other apps' files, only on the User's own action.
- **What depends on the experiments.** Creating the User's own files with `drive.file` (C), and creating the History folder, a nested folder and the assignment's known uncertainty (D). If D fails, D3's verified copy needs another place: that goes to Pablo, never silently to full Drive.
- **Not requested.** SPRINT-013 asks for no Calendar or Tasks scope (assignment §9.1). Page 11's "Yes, revoke" for those scopes stays for later.
