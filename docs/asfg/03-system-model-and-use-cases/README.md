# LifeBuckets use cases

LifeBuckets is a personal web application for looking after one's whole life as a map of categories and "luckets", with a separate GPT Assistant. Since Sprint 006, any signed-in Google user links a tracker spreadsheet they own, and the map reads and writes it; Pablo, the owner, is one such user, on a phone or a desktop browser.
This folder describes who interacts with LifeBuckets, what they are trying to do, and what they should see happen. It has one overall UML use-case model, illustrated scenarios and the pages for the tracker map and the proposed daily cycle.

**Baseline.** First written from code at commit `5737a9b` on 30 November 2026, when the map came from Firestore. Revised through 9 December 2026 for the tracker map built in Sprint 006 (code at `f21ce92`) and the proposed daily cycle. Nothing was built, run or tested for this package.
**Status.** Proposed by ASFG-03 (Use Cases). No human has reviewed or accepted it.

The main picture is the [use-case diagram](01-system-model.md). Seven use cases are built: UC-01 to UC-06 and UC-11, the map from your own tracker. The daily cycle, on the Sprint 009 branch, adds UC-12 to UC-15 and changes UC-02, UC-03 and UC-08; GUI v2.1, approved on 10 December, adds UC-16 and reshapes the morning and planning. UC-07 and UC-09 retire. SPRINT-012, whose scope Pablo approved on 11 December, proposes UC-17 to UC-23, with UC-21 replacing UC-08's close. SPRINT-013's user stories, for planning only, move Drive access to a shared folder plus `drive.file` and change five of them.
**Superseded:** UC-10 Connect Google Drive, SC-08 and SC-09 describe a sprint Pablo closed unfinished on 1 December 2026; the rescoped Sprint 006 is [UC-11, the tracker sheet as the life map](16-tracker-sheet-life-map.md).

## Reading order

| Document | What it answers |
| --- | --- |
| [System model](01-system-model.md) | Actors, the system boundary and the UML use-case diagram |
| [Use cases](02-use-cases.md) | Each use case's goal, status, evidence and scenarios |
| [SC-01 Start the day on a phone](03-scenario-morning-review.md) | GUI v2.1: Open today, Awareness, Feel's sliders, then the whole-life overview |
| [SC-02 Record a color on one lucket](04-scenario-record-a-color.md) | Choosing a condition or action color, saved only in this browser |
| [SC-03 The open day stays put](05-scenario-open-day-stays-put.md) | Why midnight, refreshes and time zones never move the date |
| [SC-04 Reopen the map without a connection](06-scenario-reopen-offline.md) | Offline use on a trusted device, and honest gaps |
| [SC-05 Sign out and leave nothing behind](07-scenario-sign-out-and-clear.md) | Clearing the device across tabs |
| [SC-06 Talk something through with the Assistant](08-scenario-chat-and-dictate.md) | Typed and dictated chat, and its limits |
| [SC-07 Close the day while another device is behind](09-scenario-close-the-day-proposed.md) | A proposed, unbuilt flow and the decisions blocking it |
| [Documents versus code](10-documents-versus-code.md) | Where old scenario statements disagree with the code |
| [Migration record](11-migration-record.md) | Which old documents fed this package, and which were skipped |
| [Open questions and handoffs](12-open-questions-and-handoffs.md) | Decisions for the owner and proposals for other stages |
| [SPRINT-006 alignment review](13-sprint-006-alignment-review.md) | Whether the Google Drive sprint's scenarios hold together, and the verdict |
| [SC-08 Connect Google Drive once and read a picked file](14-scenario-connect-google-drive.md) | Connecting once, picking files in Google's Picker, reading one, a refused read, a later visit |
| [SC-09 Stop Google Drive access](15-scenario-disconnect-or-revoke-drive.md) | Disconnecting, and access removed at Google |
| [UC-11 The life map comes from the tracker sheet](16-tracker-sheet-life-map.md) | Linking your own tracker, reading and writing it, conflicts, the open day and Close day, offline use, and 03's verdict |
| [Daily-cycle alignment review](17-daily-cycle-alignment-review.md) | Whether the phased day's actors, scenarios and exceptions hold, Pablo's answers, and the verdict |
| [SC-10 Plan the day bucket by bucket](18-scenario-plan-the-day.md) | GUI v2.1: A to G on the square, a parent's workspace, detailed thinking and reflection, views with Return, and saving at once |
| [SPRINT-012: register, start locally, connect a folder](19-sprint-012-register-and-connect.md) | UC-17 to UC-20: membership apart from Google sign-in, the local start and its notice, and moving everything to the user's own Drive |
| [SPRINT-012: close the day into a copy, close the account, disconnect Google](20-sprint-012-close-and-leave.md) | UC-21 to UC-23: the verified copy before the reset and its recovery, leaving with one's data, and taking back Google access |
| [SC-11 One disposable identity, from Register to Register again](21-scenario-walkthrough-one-identity.md) | The brief's acceptance walkthrough, with a check after each step |
| [SPRINT-013: connect a folder in four steps](22-sprint-013-connect-in-four-steps.md) | Stories US01 to US10: choose, share, enter the link, allow file creation, and failures and retry without duplicates |
| [SPRINT-013: disconnect, revoke, and move from full Drive](23-sprint-013-disconnect-and-move.md) | Stories US11 to US20, which use cases change, and three decisions for Pablo |

## How claims are labeled

- **Built**: the behavior is in the code at the baseline commit, read directly.
- **Proposed**: only documents describe it. Proposed items are drawn dashed in every diagram.
- **Recorded as passing**: quoted from a September 2026 test record and not re-run here.
- **Old sources** are cited by path at commit `5737a9b`, so the citations survive the planned removal of the old `docs/` folders. The only live links into them are screenshots written by the e2e tests, which stay in place.

The setting, vocabulary and data rules come from Context's [package](../01-context-and-domain-analysis/README.md). The pre-ASFG scenario files were in `docs/08-low-level-design/acceptance/` at commit `5737a9b`; Detailed Design keeps its own migrated versions in [its acceptance pages](../08-low-level-design/03-acceptance-scenarios.md).
