# LifeBuckets use cases

This catalogue lists LifeBuckets' use cases: what the user is trying to do in each, whether the code does it today, and which scenarios show it in detail.
"Built" means the behavior is in the code at `f21ce92`. "Proposed" means only documents describe it. Revised on 9 December 2026 for the daily cycle as Pablo decided it, a proposed sprint (placeholder SPRINT-009); see 03's [alignment review](17-daily-cycle-alignment-review.md).

```mermaid
flowchart LR
    accTitle: Which scenarios illustrate which use cases
    accDescr: Built use cases on the left link to scenario documents in the middle; the proposed daily-cycle use cases on the right link back to them. UC-14 and UC-15 point to 08's specifications.
    uc1["UC-01 Sign in"] --> sc4["SC-04 Offline"]
    uc2["UC-02 The map"] --> sc1["SC-01 Start the day"]
    uc2 --> sc3["SC-03 Day stays put"]
    uc3["UC-03 A color"] --> sc2["SC-02 A color"]
    uc4["UC-04 Sign out"] --> sc5["SC-05 Sign out"]
    uc56["UC-05, 06 Chat"] --> sc6["SC-06 Chat"]
    uc11["UC-11 Tracker map"] --> p16["UC-11 page"]
    uc11 ~~~ sc7["SC-07 Device behind"]
    uc11 ~~~ p08["08's specs"]
    sc1 -.- uc12["UC-12 Start the day"]
    p16 -.- uc12
    sc1 -.- uc13["UC-13 Check in"]
    p16 -.- uc8["UC-08 Close the day"]
    sc7 -.- uc8
    p08 -.- uc1415["UC-14 Do, UC-15 Back"]
    classDef proposed fill:#fff,stroke:#8a5a00,stroke-dasharray:5 4,color:#1f2937
    class uc8,uc12,uc13,uc1415,sc1,sc7,p08 proposed
```

*Figure: Built use cases on the left, scenario documents in the middle, and the proposed daily-cycle use cases on the right. Dashed items are proposals. UC-14 and UC-15 are specified only by 08's GUI pages and DC scenarios, with no 03 scenario yet.*

| ID | Use case | User's goal | Status | Evidence | Requirement IDs |
| --- | --- | --- | --- | --- | --- |
| UC-01 | Sign in | Open their own tracker's map on this device, choosing whether the device may remember it | Built; the daily cycle lands on New day | [`home.tsx`](../../../app/routes/home.tsx), [`client.ts`](../../../app/data/client.ts) | LB-010, LB-012 |
| UC-02 | Review the life map | See every area's condition and the open day's plan, opening categories, buckets and sub-buckets. Under the daily cycle, the full map shows only in Plan; other phases show only luckets that are not white | Built; Plan-only map proposed | [`LifeMap.tsx`](../../../app/features/life-map/LifeMap.tsx), [`model.ts`](../../../app/data/model.ts) | LB-001 to LB-008; S009-AC07 |
| UC-03 | Record a color | Mark a condition or the open day's action. The color is written to the tracker cell, refused if that cell changed since the map loaded. Proposed: a tap steps white, yellow, green, blue, and the palette, on a long press, sets any color, red included | Built, written to the tracker since Sprint 006; tap to step proposed | [`ColorPicker.tsx`](../../../app/features/life-map/ColorPicker.tsx), [`tracker.py`](../../../server/tracker.py) | S006-AC05; S009-AC06 |
| UC-04 | Sign out and clear this device | Leave no personal data behind on the device | Built | `logout` in [`client.ts`](../../../app/data/client.ts) | LB-012 |
| UC-05 | Chat with the Assistant | Talk something through with GPT, privately and briefly | Built, owner only; the Assistant bar is deferred | [`AssistantChat.tsx`](../../../app/features/assistant/AssistantChat.tsx), [`server/app.py`](../../../server/app.py) | Sprint 004 criteria |
| UC-06 | Dictate a message | Speak instead of typing, then review the text before sending | Built; real-device acceptance still pending in the record | ChatKit dictation, server `transcribe` | S005-AC01 to AC07 |
| UC-08 | Close the day | From Close, once no planned lucket is red or yellow, end the day: in one request LifeBuckets appends the day and its check-in to the tracker's History tab, with the date, and blanks the Day column. A closed day can't be reopened | Built as one button that blanks the Day column; Close phase, checks and History proposed | [UC-11 page](16-tracker-sheet-life-map.md), (i) | S006-AC07; S009-AC09, AC17, AC19 |
| UC-11 | Keep the life map in your own tracker | Link a tracker you own; the map reads it and writes colors and the day back | Built in Sprint 006, on release 1 | [UC-11 page](16-tracker-sheet-life-map.md) | S006-AC01 to AC19 |
| UC-12 | Start the day | Open today with a tap on New day, or tomorrow from Closed. Nothing opens by itself, and an older open day must be closed first; a day still open from before the update ends silently at the first Open today | Proposed | 08's GUI pages 03, 04 and 10 | S009-AC01, AC05, AC10, AC12 |
| UC-13 | Check in | After Open today, answer a short energy and mood check-in, or skip it; the answers are kept in the tracker's LifeBuckets tab until Close day moves them to History | Proposed, asked by default | 08's GUI page 06 | S009-AC16 |
| UC-14 | Work the plan | In Do, see only the planned luckets and mark each one done | Proposed | 08's GUI page 08 | S009-AC08 |
| UC-15 | Go back a phase | Return to an earlier phase without changing any Daily cell; cancel Feel only while nothing is marked | Proposed | 08's UI model page 02 | S009-AC03 |

**Retired:** UC-07, choosing the first open day, is replaced by UC-12. UC-09, sending local changes, ended when Sprint 006 began writing colors to the tracker. UC-10, Google Drive, and its SC-08 and SC-09 are superseded.
Requirement IDs refer to other stages' requirements and sprint criteria; LB IDs are in `docs/08-low-level-design/requirements.md` at commit `5737a9b`. Where documents disagree with the code, [documents versus code](10-documents-versus-code.md) lists each difference.
