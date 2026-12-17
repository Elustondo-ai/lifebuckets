# LifeBuckets use cases

This catalogue lists LifeBuckets' use cases: what the user is trying to do in each, whether the code does it today, and which scenarios show it in detail.
"Built" means in the code at `f21ce92`. "On dev" means built in Sprint 009 or 010 and released to the dev site at `99c9a36`; Sprint 010 closed on 11 December with 28 of 31 criteria passing, so a detail may be among the three carried forward. "Proposed" means only documents describe it. Revised on 9 December 2026 for the daily cycle ([review](17-daily-cycle-alignment-review.md)), on 10 December for GUI v2.1 ([decisions](../08-low-level-design/gui-specs/v2/06-decisions.md)), and on 11 December for SPRINT-012, whose scope Pablo approved that day.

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
| UC-01 | Sign in | Sign in with Google to reach their own LifeBuckets, choosing whether the device may remember it. Under SPRINT-012 a Google sign-in alone creates no membership: Register (UC-17) or Log in (UC-18) decides | Built; membership proposed for SPRINT-012 | [`home.tsx`](../../../app/routes/home.tsx), [`client.ts`](../../../app/data/client.ts) | LB-010, LB-012 |
| UC-02 | Review the life map | See every area's condition and today's plan. Plan opens with a whole-life overview, before and after planning. Under v2.1 the menu also opens the full tree as a view while a day is open: read-only in Feel, Do and Close, where names open workspaces, and editable only in Plan. New day and Closed show no tree | On dev | [`LifeMap.tsx`](../../../app/features/life-map/LifeMap.tsx), [v2.1 planning](../08-low-level-design/gui-specs/v2/03-planning.md) | LB-001 to LB-008; S009-AC07, AC18 |
| UC-03 | Record a color | Mark a bucket's condition, the circle, or today's action, the square. A tap steps white, yellow, green, blue, and the palette sets any color. A blue circle is the best condition, never "done". Under v2.1, on a trusted device a mark shows at once, is kept on the device and sent in batches; one refused because its cell changed returns to the tracker's color as "Not saved" | Written to the tracker since Sprint 006; tap to step and saving at once on dev | [`ColorPicker.tsx`](../../../app/features/life-map/ColorPicker.tsx), [v2.1 definitions](../08-low-level-design/gui-specs/v2/07-definitions.md) | S006-AC05; S009-AC06 |
| UC-04 | Sign out | End the session on this device. Today that clears all personal data from it. Under SPRINT-012, signing out keeps local tracker work and day snapshots in the browser (D4) and revokes nothing; Disconnect Google (UC-23) and Close account (UC-22) are separate | Built as a full device clear; keeping local work proposed for SPRINT-012 | `logout` in [`client.ts`](../../../app/data/client.ts) | LB-012 |
| UC-05 | Chat with the Assistant | Talk something through with GPT, privately and briefly. Under v2.1, a bar at the bottom of every screen gives help that may read the whole screen, tracker rows and on Feel the check-in, and keeps nothing after the sheet closes (Pablo, 10 December). Since SPRINT-014 the bar, "Tell LifeBuckets…", also acts on a few commands, which reverses "acting for the user is deferred" ([07 page 55](../07-planning/55-sprint-014-voice-commands.md), C1); SPRINT-015 extends it to every control (below) | Built; the bar and its commands on dev for every dev account | [`AssistantChat.tsx`](../../../app/features/assistant/AssistantChat.tsx), [voice catalog](../08-low-level-design/voice/README.md) | Sprint 004 criteria; S014-AC06; S015-AC01 to AC06 |
| UC-06 | Dictate a message | Speak instead of typing, then review the text before sending | Built; real-device acceptance still pending in the record | ChatKit dictation, server `transcribe` | S005-AC01 to AC07 |
| UC-08 | Close the day | From Close, once no planned lucket is red or yellow, end the day by appending it and its check-in to the tracker's History tab and blanking the Day column. A closed day can't be reopened. SPRINT-012 retires this close for everyone: see UC-21 | History-tab close on dev; replaced by UC-21, proposed for SPRINT-012 | [UC-11 page](16-tracker-sheet-life-map.md), (i) | S006-AC07; S009-AC09, AC17, AC19 |
| UC-11 | Keep the life map in your own tracker | Link a tracker you own; the map reads it and writes colors and the day back | Built in Sprint 006, on release 1 | [UC-11 page](16-tracker-sheet-life-map.md) | S006-AC01 to AC19 |
| UC-12 | Start the day | Open today with a tap, never by itself. Under v2.1 the Opening group follows: Awareness, a calm summary of what to know today with a drill-down, then Feel. An older open day must close first; a day open from before the update ends silently | On dev, with Awareness | [v2.1 morning](../08-low-level-design/gui-specs/v2/02-morning.md) | S009-AC01, AC05, AC10, AC12 |
| UC-13 | Check in | In Feel, set any of four optional sliders, or just write or speak a few words; Start planning saves them with the day, and an unset slider saves nothing | On dev, with the four sliders | [v2.1 morning](../08-low-level-design/gui-specs/v2/02-morning.md) | S009-AC16 |
| UC-14 | Work the plan | In Do, see only the planned luckets, mark each one done, and open a bucket's workspace from its name | On dev | [v2.1 Do](../08-low-level-design/gui-specs/v2/05-do-close-shared.md) | S009-AC08 |
| UC-15 | Move around the day | Go back a phase without changing any Daily cell. Under v2.1, open any screen as a view, from the menu or a name, and Return to where you were. Only phase events move the day | On dev | [v2.1 navigation](../08-low-level-design/gui-specs/v2/08-navigation.md) | S009-AC03 |
| UC-16 | Think a bucket through | Plan A to G on the square, then work through each selected bucket's workspace with its children: write a reflection, which changes no color and is kept in the tracker until Close day moves it to History, and choose Done for today (blue), Still to do today, or Not today. Under SPRINT-012 the choices are reversible (R6): Not today makes the square white and is recorded as its own outcome (D5), Still to do today reopens either one, back to the earlier red or yellow, or yellow, and only one choice is ever selected | On dev; reversible choices proposed for SPRINT-012 | [v2.1 workspaces](../08-low-level-design/gui-specs/v2/04-workspaces.md), [SC-10](18-scenario-plan-the-day.md) | None yet |

**Proposed for SPRINT-012:** UC-17 Register, UC-18 Log in, UC-19 Start locally and UC-20 Connect a folder are on [page 19](19-sprint-012-register-and-connect.md); UC-21 Close the day into a copy, UC-22 Close account and UC-23 Disconnect Google on [page 20](20-sprint-012-close-and-leave.md); [SC-11](21-scenario-walkthrough-one-identity.md) walks through them.
**Proposed for SPRINT-013, planning only:** stories S013-US01 to US20 on [page 22](22-sprint-013-connect-in-four-steps.md) and [page 23](23-sprint-013-disconnect-and-move.md) replace UC-20's flow with the hybrid four-step connect and change UC-18, UC-21, UC-22 and UC-23; pages 19 and 20 stay the dev baseline until Pablo approves.
**Proposed for SPRINT-015:** voice for every control, as 08's [voice catalog](../08-low-level-design/voice/README.md) lists it (accepted 17 December). UC-03 and UC-12 to UC-16, and Close day, also work by voice or typing in the bar. Every control that moves the day, Open today and Close day included, runs only after a yes, said or typed as the next command, so the day still never moves by itself. Sign out, Disconnect Google, Close account and anything that opens Google stay taps.
**Retired:** UC-07, choosing the first open day, is replaced by UC-12. UC-09, sending local changes, ended when Sprint 006 began writing colors to the tracker. UC-10, Google Drive, and its SC-08 and SC-09 are superseded.
Requirement IDs refer to other stages' requirements and sprint criteria; LB IDs are in `docs/08-low-level-design/requirements.md` at commit `5737a9b`. Where documents disagree with the code, [documents versus code](10-documents-versus-code.md) lists each difference.
