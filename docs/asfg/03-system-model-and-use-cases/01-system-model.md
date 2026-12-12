# LifeBuckets system model

LifeBuckets lets one person, the owner, look after their whole life as a map of seven categories and 49 "luckets", and talk things through with a GPT Assistant.
This document shows who interacts with the system, where its boundary lies, and which use cases exist today and which are only proposed.

**Baseline.** First written from code at commit `5737a9b` on 30 November 2026, when the map came from Firestore; the actor table is revised through 9 December 2026 for the tracker map built in Sprint 006. Nothing was built, run or tested for this package. Test results quoted in the scenarios come from the September 2026 sprint records.
**Status.** Proposed by ASFG-03 (Use Cases). No human has reviewed or accepted it.

![UML use-case diagram. The Owner, on the left, connects to four built use cases inside the LifeBuckets boundary: Sign in, Review the life map, Sign out and clear this device, and Chat with the Assistant. Record a color locally extends Review the life map, and Dictate a message extends Chat with the Assistant. Below a dashed divider, four proposed use cases are drawn dashed: Choose the first open day, Close the day, Send local changes to the server, and Connect Google Drive and read approved files. On the right, Cloud Firestore connects to Review the life map, Firebase Authentication to Sign in and to Chat, OpenAI to Chat and to Dictate, and Google, by a dashed line, to Connect Google Drive.](images/use-case-model.svg)

*Figure: The overall use-case model. Editable source: [use-case-model.puml](images/use-case-model.puml). PlantUML was not installed, so the SVG was drawn by hand to match the source element for element. It shows the September model: UC-10 is superseded, UC-07 and UC-09 are retired, and UC-11 to UC-15 are in the [catalogue](02-use-cases.md) only; redrawing it is pending.*

## Actors

| Actor | Kind | Part in the model |
| --- | --- | --- |
| **Owner** | Primary, human | The only person who uses LifeBuckets, on a phone or a desktop browser. The same person decides scope and approves releases ([stakeholders](../01-context-and-domain-analysis/03-people-and-stakeholders.md)). |
| **Firebase Authentication** | Supporting system | Confirms identity at sign-in. The chat service also verifies the owner's ID token on every request. |
| **Cloud Firestore** | Supporting system | Since Sprint 006, holds only each user's link to their tracker, in the `lifebuckets-links` database. The map no longer reads Firestore, and its copy of 11 September is left unchanged. |
| **OpenAI** | Supporting system | Writes the Assistant's replies and transcribes dictation. Today it receives conversation text and audio, never the life map. Under GUI v2.1, Pablo decided on 10 December that the bottom bar's help may read the whole screen: tracker rows, and on Feel the check-in, may reach OpenAI, and nothing is kept after the sheet closes ([decisions](../08-low-level-design/gui-specs/v2/06-decisions.md), choice 7). For v2.1 this reverses S006-AC11, S009-AC16's "never to the Assistant" and today's "never the life map". |
| **Google Sheets** | Supporting system, built since Sprint 006 | Holds each user's tracker, which the LifeBuckets server reads and writes under its own identity for UC-11. The proposed daily cycle also keeps the day's phase, the check-in answers and the History tab that Close day appends to there. |
| **Google Drive** | Supporting system, proposed for SPRINT-012 | The user's LifeBuckets root, a folder in their own My Drive chosen in LifeBuckets' own folder list, holds the working Sheet and a History folder of daily copies. Google grants the full `drive` scope, and LifeBuckets' own rule keeps every call inside the root, plus a tracker linked before SPRINT-012, used by its ID (Pablo, 12 December). Only allowlisted accounts may connect. Disconnect Google and Close account revoke the grant; no file is deleted or re-shared. |

## The system boundary

Inside the boundary are the React web app, with the life map at `/` and the Assistant at `/assistant`, and the Python chat service behind `/api/chatkit`.
Outside it are the Firebase services, OpenAI, and the tools the owner already uses: Google Drive folders, the Google Sheets tracker and Apple Reminders. Since Sprint 006, LifeBuckets connects only to the tracker; SPRINT-012 proposes a folder in the user's own Drive.
The owner-initializer script also sits outside the app. It creates the profile, the open day and the rows using administrator credentials. Today it is the only way the open day gets set or changed, so choosing and closing a day appear only as proposed use cases.
The [system context](../01-context-and-domain-analysis/02-system-context.md) shows the services and trust boundaries in detail.

## Domain words the use cases rely on

A **category** (A Life to G Fun) groups **luckets**. Each lucket has a **condition**, drawn as a circle, and an **action**, drawn as a square. An action counts only for its own business date.
The **open day** is the business date under review. It is set on purpose and never follows the clock.
A **local color change** stays in one browser. A **trusted device** is one where the owner ticked "Remember data on this trusted device" when signing in.
Context's [domain model](../01-context-and-domain-analysis/04-domain-model.md) and [glossary](../01-context-and-domain-analysis/05-glossary.md) define these terms in full.

## Why the relationships are drawn this way

- **Two «extend» relationships.** Recording a color is an optional step while reviewing the map; its extension point is a visible lucket row. Dictating is an optional step while chatting; its extension point is the message box. The owner starts both from inside the base use case, so neither has its own actor line.
- **No «include».** Signing in is a precondition of the other use cases, not shared behavior inside them. **No generalization**, because there is only one kind of person.
- **Proposed use cases** are linked to the owner by dashed lines. Since Sprint 006, UC-11 links the owner to Google Sheets, and the proposed UC-12 to UC-15 work through the same tracker.

The [use-case catalogue](02-use-cases.md) gives each use case its goal, status, evidence and scenarios.
