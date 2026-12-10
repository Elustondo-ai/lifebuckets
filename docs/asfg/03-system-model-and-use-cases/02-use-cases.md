# LifeBuckets use cases

This catalogue lists LifeBuckets' use cases: what the user is trying to do in each, whether the code does it today, and which scenarios show it in detail.
"Built" means in the code at `f21ce92`; "on the Sprint 009 branch" means built at `d237d84` on `codex/sprint-009-daily-cycle`, where the sprint is active and nothing is accepted. "Proposed" means only documents describe it. Revised on 9 December 2026 for the daily cycle ([review](17-daily-cycle-alignment-review.md)), and on 10 December for GUI v2.1, which Pablo approved that day ([decisions](../08-low-level-design/gui-specs/v2/06-decisions.md)).

```mermaid
flowchart LR
    accTitle: Which scenarios illustrate which use cases
    accDescr: Built use cases on the left link to scenario documents in the middle; the daily-cycle use cases on the right link back to them. UC-14 and UC-15 point to 08's specifications.
    uc1["UC-01 Sign in"] --> sc4["SC-04 Offline"]
    uc2["UC-02 The map"] --> sc1["SC-01 Start the day"]
    uc2 --> sc10["SC-10 Plan the day"]
    uc2 --> sc3["SC-03 Day stays put"]
    uc3["UC-03 A color"] --> sc2["SC-02 A color"]
    uc4["UC-04 Sign out"] --> sc5["SC-05 Sign out"]
    uc56["UC-05, 06 Chat"] --> sc6["SC-06 Chat"]
    uc11["UC-11 Tracker map"] --> p16["UC-11 page"]
    uc11 ~~~ sc7["SC-07 Device behind"]
    uc11 ~~~ p08["08's specs"]
    sc1 -.- uc12["UC-12 Start the day"]
    sc1 -.- uc13["UC-13 Check in"]
    sc10 -.- uc16["UC-16 Think it through"]
    p16 -.- uc8["UC-08 Close the day"]
    sc7 -.- uc8
    p08 -.- uc1415["UC-14 Do,<br/>UC-15 Move around"]
    classDef proposed fill:#fff,stroke:#8a5a00,stroke-dasharray:5 4,color:#1f2937
    class uc8,uc12,uc13,uc16,uc1415,sc1,sc10,sc7,p08 proposed
```

*Figure: Built use cases on the left, scenario documents in the middle, and the daily-cycle use cases on the right. Dashed items are on the Sprint 009 branch or proposed. UC-14 and UC-15 are specified only by 08's pages, with no 03 scenario yet.*

| ID | Use case | User's goal | Status | Evidence | Requirement IDs |
| --- | --- | --- | --- | --- | --- |
| UC-01 | Sign in | Open their own tracker's map on this device, choosing whether the device may remember it | Built; the daily cycle lands on New day | [`home.tsx`](../../../app/routes/home.tsx), [`client.ts`](../../../app/data/client.ts) | LB-010, LB-012 |
| UC-02 | Review the life map | See every area's condition and today's plan. Plan opens with a whole-life overview, before and after planning. Under v2.1 the menu also opens the full tree as a view while a day is open: read-only in Feel, Do and Close, where names open workspaces, and editable only in Plan. New day and Closed show no tree | Built; Plan-only map on the Sprint 009 branch; v2.1 overview and views approved, not built | [`LifeMap.tsx`](../../../app/features/life-map/LifeMap.tsx), [v2.1 planning](../08-low-level-design/gui-specs/v2/03-planning.md) | LB-001 to LB-008; S009-AC07, AC18 |
| UC-03 | Record a color | Mark a bucket's condition, the circle, or today's action, the square. A tap steps white, yellow, green, blue, and the palette sets any color. A blue circle is the best condition, never "done". Under v2.1, on a trusted device a mark shows at once, is kept on the device and sent in batches; one refused because its cell changed returns to the tracker's color as "Not saved" | Written to the tracker since Sprint 006; tap to step on the Sprint 009 branch; v2.1 saving approved, not built | [`ColorPicker.tsx`](../../../app/features/life-map/ColorPicker.tsx), [v2.1 definitions](../08-low-level-design/gui-specs/v2/07-definitions.md) | S006-AC05; S009-AC06 |
| UC-04 | Sign out and clear this device | Leave no personal data behind on the device | Built | `logout` in [`client.ts`](../../../app/data/client.ts) | LB-012 |
| UC-05 | Chat with the Assistant | Talk something through with GPT, privately and briefly. Under v2.1, a bar at the bottom of every screen, with the round microphone, gives read-only help that may read the whole screen, tracker rows and on Feel the check-in, and keeps nothing after the sheet closes (Pablo, 10 December). Acting for the user is deferred | Built, owner only; the bar approved in v2.1, not built | [`AssistantChat.tsx`](../../../app/features/assistant/AssistantChat.tsx), [v2.1 shared controls](../08-low-level-design/gui-specs/v2/05-do-close-shared.md) | Sprint 004 criteria |
| UC-06 | Dictate a message | Speak instead of typing, then review the text before sending | Built; real-device acceptance still pending in the record | ChatKit dictation, server `transcribe` | S005-AC01 to AC07 |
| UC-08 | Close the day | From Close, once no planned lucket is red or yellow, end the day: waiting color changes are sent first, then one request appends the day and its check-in to the tracker's History tab and blanks the Day column. A closed day can't be reopened | Close phase, checks and History on the Sprint 009 branch; v2.1 keeps Close as the baseline | [UC-11 page](16-tracker-sheet-life-map.md), (i) | S006-AC07; S009-AC09, AC17, AC19 |
| UC-11 | Keep the life map in your own tracker | Link a tracker you own; the map reads it and writes colors and the day back | Built in Sprint 006, on release 1 | [UC-11 page](16-tracker-sheet-life-map.md) | S006-AC01 to AC19 |
| UC-12 | Start the day | Open today with a tap, never by itself. Under v2.1 the Opening group follows: Awareness, a calm summary of what to know today with a drill-down, then Feel. An older open day must close first; a day open from before the update ends silently | On the Sprint 009 branch without Awareness; Awareness approved in v2.1, not built | [v2.1 morning](../08-low-level-design/gui-specs/v2/02-morning.md) | S009-AC01, AC05, AC10, AC12 |
| UC-13 | Check in | In Feel, set any of four optional sliders, or just write or speak a few words; Start planning saves them with the day, and an unset slider saves nothing | Energy, moods and a note on the Sprint 009 branch; v2.1 sliders approved, not built | [v2.1 morning](../08-low-level-design/gui-specs/v2/02-morning.md) | S009-AC16 |
| UC-14 | Work the plan | In Do, see only the planned luckets, mark each one done, and open a bucket's workspace from its name | On the Sprint 009 branch; the workspace link is v2.1 | [v2.1 Do](../08-low-level-design/gui-specs/v2/05-do-close-shared.md) | S009-AC08 |
| UC-15 | Move around the day | Go back a phase without changing any Daily cell. Under v2.1, open any screen as a view, from the menu or a name, and Return to where you were. Only phase events move the day | Back on the Sprint 009 branch; views approved in v2.1, not built | [v2.1 navigation](../08-low-level-design/gui-specs/v2/08-navigation.md) | S009-AC03 |
| UC-16 | Think a bucket through | Plan A to G on the square, then work through each selected bucket's workspace with its children: write a reflection, which changes no color and is kept in the tracker until Close day moves it to History, and choose Done for today (blue), Still to do today, or Not today (green) | Approved in v2.1, not built | [v2.1 workspaces](../08-low-level-design/gui-specs/v2/04-workspaces.md), [SC-10](18-scenario-plan-the-day.md) | None yet |

**Retired:** UC-07, choosing the first open day, is replaced by UC-12. UC-09, sending local changes, ended when Sprint 006 began writing colors to the tracker. UC-10, Google Drive, and its SC-08 and SC-09 are superseded.
Requirement IDs refer to other stages' requirements and sprint criteria; LB IDs are in `docs/08-low-level-design/requirements.md` at commit `5737a9b`. Where documents disagree with the code, [documents versus code](10-documents-versus-code.md) lists each difference.
