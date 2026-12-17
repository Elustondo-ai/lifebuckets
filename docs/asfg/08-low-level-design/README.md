# Detailed design

This folder makes LifeBuckets' behavior precise enough to implement and test: the requirements for the life map screen, the stored data contract, the browser's session and editing logic, and the Assistant's chat endpoint.
Every page describes the code at commit `5737a9b` and says where an older document disagrees with it. Nothing here is approved yet; each page is a proposal for review.

```mermaid
flowchart TB
    req["01 Requirements"] --> scr["02 Screen and rows"]
    req --> acc["03 Acceptance scenarios"]
    acc -.-> tests["Automated tests"]
    tax["04 Taxonomy file"] --> dat["05 Data contract"]
    dat --> ses["06 Session states"]
    ses --> scr
    ses --> col["07 Local color editing"]
    ses --> ast["08 and 09 Assistant"]
```

*Figure: How the pages build on each other, from requirements and stored data to the screen and the Assistant.*

## Pages

1. [Requirements LB-001 to LB-013](01-requirements.md): the first-screen requirements, compared with the code.
2. [The life map screen](02-screen-and-rows.md): header, category row, lucket row and how marks are drawn.
3. [Acceptance scenarios](03-acceptance-scenarios.md): the Gherkin examples, kept in [acceptance/](acceptance/), and the tests that check them.
4. [The taxonomy file](04-taxonomy.md): the seven categories and 49 luckets, and a broken path in the code that reads them.
5. [Stored data contract](05-data-contract.md): profile and hierarchy row fields as written and checked.
6. [Session states and the map view](06-view-and-session-states.md): sign-in, loading, offline, clean-up.
7. [Local color editing](07-local-color-editing.md): browser-only edits and the missing server write path.
8. [The Assistant chat endpoint](08-assistant-endpoint.md): requests, checks and responses.
9. [Assistant errors and configuration](09-assistant-errors-and-configuration.md): owner-facing errors, the OpenAI boundary and start-up rules.
10. [Migration record](10-migration-record.md): sources, what was left behind, handoffs and open questions.

## Sprint 006 specifications: the tracker as the map's source

- [Endpoints and errors](23-sprint-006-tracker-specs.md): the routes, their check order and every error with its message.
- [Browser changes and tasks](24-sprint-006-tracker-browser-and-tasks.md): the link form, nested buckets, the open day, the offline copy, the taxonomy fix and six tasks for 09.
- [Reading and writing](25-sprint-006-tracker-data-and-storage.md): the cells used, row rules, colors, single-cell writes, Close day, Google calls and the simulated tracker.
- [Linking and ownership](26-sprint-006-tracker-linking-and-ownership.md): the ownership check on every request, creating the LifeBuckets tab, and the separate link database.
- [Screen fixes](27-sprint-006-screen-fixes.md): numbered link steps, the address shown once with Copy, the user's own initial, the Assistant link only for the owner online, updates without closing every tab, and the release branch.
- [Mockups at phone width](images/sprint-006-mockups/README.md): seven screens rendered from the code 09 built, with sample rows.

## Proposed: the daily cycle

- [Storyboard](28-daily-cycle-storyboard.md): eight phone mockups of a day, from New day through Feel, Plan, Do and Close.
- [Phases, rules and decisions](29-daily-cycle-phases-and-rules.md): what each phase shows, how the user moves between phases, what the tracker stores, the criteria it changes, and Pablo's answers of 8 and 9 December.
- [Task table for 09](30-daily-cycle-task-table.md): page 24's scope checked against the code, the files in the two new folders, and what each task builds to; its [review](31-daily-cycle-spec-review.md) records the findings, fixes and hashes.
- Two sub-specialists' folders: [UI model](ui-model/README.md), the state machine and how the tracker stores it, and [GUI specs](gui-specs/README.md), one spec per screen.
- [Voice catalog](voice/README.md), for SPRINT-015: what you can say on each screen, the control each phrase works, and the rules for every command.
- [Handoff to ASFG Admin](methodology-drafts/README.md): general guides so every project's 08 creates these two sub-specialists once 03 or 05 has established a GUI.

## Sprint 006 specifications: Google Drive access

**Superseded on 1 December 2026:** Pablo closed the Drive sprint as unfinished, so pages 11 to 22 are kept only as history.

- [Overview](11-sprint-006-drive-specs.md): baseline, sources, what changes if the spike fails, review questions.
- Endpoints and behavior, pages 12 to 18: [shared rules](12-drive-endpoint-rules.md), [status, connect and callback](13-drive-endpoints-connect.md), [Picker token, picked, read and disconnect](14-drive-endpoints-files.md), [connect and Picker flow](15-drive-connect-and-picker-flow.md), [grant states and storage](16-drive-grant-states-and-storage.md), [simulated Google and settings](17-drive-simulated-google-and-settings.md) and [Drive page states](18-drive-page-states.md).
- Release, checks and work, pages 19 to 22: [taxonomy path fix and release script](19-sprint-006-taxonomy-and-release.md), [scenarios for AC01 to AC06](20-sprint-006-scenarios-ac01-ac06.md) and [AC07 to AC13](21-sprint-006-scenarios-ac07-ac13.md), and [implementation tasks](22-sprint-006-tasks.md).

## Related evidence

- Domain words and the drift between documents and code: [01 Context](../01-context-and-domain-analysis/README.md).
- Open decisions are cited by ID; 07 Planning keeps them in [open decisions](../07-planning/05-open-decisions.md). Each page also states what the decision is about. Those used here: OD-01 color meanings, OD-02 editing interaction, OD-05 date-keyed history and conflicts, OD-06 authentication provider, OD-08 open-day onboarding, OD-09 trusted-device caching and clean-up, OD-11 tracker mapping and deeper levels, OD-12 approved component boundaries.
- Tasks that split approved stories belong here. The rescoped Sprint 006's are on [page 24](24-sprint-006-tracker-browser-and-tasks.md); 07 Planning copies them into its plan.
