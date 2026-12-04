# LifeBuckets use cases

This catalogue lists the ten use cases in the [system model](01-system-model.md): what the owner is trying to do in each, whether the code does it today, and which scenarios show it in detail.
"Built" means the behavior is in the code at commit `5737a9b`. "Proposed" means only documents describe it.

```mermaid
flowchart LR
    accTitle: Which scenarios illustrate which use cases
    accDescr: Six built use cases on the left link to scenarios SC-01 to SC-06. The four proposed use cases link to SC-03, which shows today's no-open-day notice, to SC-07, and to SC-08 and SC-09 for Google Drive.
    uc1["UC-01 Sign in"] --> sc1["SC-01 Morning review"]
    uc2["UC-02 Review the life map"] --> sc1
    uc1 --> sc4["SC-04 Reopen offline"]
    uc2 --> sc4
    uc2 --> sc3["SC-03 Open day stays put"]
    uc7["UC-07 Choose first open day"] -.-> sc3
    uc3["UC-03 Record a color"] --> sc2["SC-02 Record a color"]
    uc4["UC-04 Sign out and clear"] --> sc5["SC-05 Sign out"]
    uc5["UC-05 Chat"] --> sc6["SC-06 Chat and dictate"]
    uc6["UC-06 Dictate a message"] --> sc6
    uc8["UC-08 Close the day"] -.-> sc7["SC-07 Close the day"]
    uc9["UC-09 Send changes"] -.-> sc7
    uc10["UC-10 Connect Google Drive"] -.-> sc8["SC-08 Connect and read"]
    uc10 -.-> sc9["SC-09 Stop Drive access"]
    classDef proposed fill:#fff,stroke:#8a5a00,stroke-dasharray:5 4,color:#1f2937
    class uc7,uc8,uc9,uc10,sc7,sc8,sc9 proposed
```

*Figure: Use cases on the left, with short names; the scenario documents that illustrate them are on the right. Dashed items are proposals. UC-07 points to SC-03 because that scenario shows today's no-open-day notice.*

| ID | Use case | Owner's goal | Status | Evidence | Requirement IDs |
| --- | --- | --- | --- | --- | --- |
| UC-01 | Sign in | Open their own map on this device, choosing whether the device may remember it | Built | [`home.tsx`](../../../app/routes/home.tsx), [`client.ts`](../../../app/data/client.ts) | LB-010, LB-012 |
| UC-02 | Review the life map | See every area's condition, and its action on the open day, at a glance; open the categories that need a closer look | Built | [`LifeMap.tsx`](../../../app/features/life-map/LifeMap.tsx), [`model.ts`](../../../app/data/model.ts) | LB-001 to LB-008, LB-013 |
| UC-03 | Record a color locally | Mark a condition or today's action with one of five colors | Built, saved only in this browser | [`ColorPicker.tsx`](../../../app/features/life-map/ColorPicker.tsx), [`local-colors.ts`](../../../app/data/local-colors.ts) | LB-006, LB-009, part of LB-011 |
| UC-04 | Sign out and clear this device | Leave no personal data behind on the device | Built | `logout` in [`client.ts`](../../../app/data/client.ts) | LB-012 |
| UC-05 | Chat with the Assistant | Talk something through with GPT, privately and briefly | Built; documents report it deployed for the owner | [`AssistantChat.tsx`](../../../app/features/assistant/AssistantChat.tsx), [`server/app.py`](../../../server/app.py) | Sprint 004 criteria |
| UC-06 | Dictate a message | Speak instead of typing, then review the text before sending | Built; real-device acceptance still pending in the record | ChatKit dictation, server `transcribe` | S005-AC01 to AC07 |
| UC-07 | Choose the first open day | Start using the map on a date of their choosing | Proposed (OD-08) | Not in code; the initializer script sets the date | LB-008 |
| UC-08 | Close the day | Finish a day deliberately and move to the next date | Proposed (OD-03, OD-04, OD-05) | Not in code | LB-009 |
| UC-09 | Send local changes to the server | Make recorded colors durable and visible on other devices | Proposed (backlog Sprint 007, OD-05) | Not in code; browser writes are denied | LB-009, LB-011 |
| UC-10 | Connect Google Drive | Connect once, pick files in Google's Picker for LifeBuckets to read, and take that access back at any time | Proposed; SPRINT-006 is active | Not in code; [SPRINT-006 review](13-sprint-006-alignment-review.md) | S006-AC01 to AC10 |

Requirement IDs refer to the requirements (`docs/08-low-level-design/requirements.md`) and sprint plans owned by other stages. Where those documents disagree with the code, [documents versus code](10-documents-versus-code.md) lists each difference.
Open decisions OD-01 to OD-12 are in the decision register (`docs/07-planning/open-decisions.md`). Paths to old documents refer to commit `5737a9b`.
