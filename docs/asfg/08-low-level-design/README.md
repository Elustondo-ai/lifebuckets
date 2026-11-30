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

## Related evidence

- Domain words and the drift between documents and code: [01 Context](../01-context-and-domain-analysis/README.md).
- Open decisions are cited by ID; 07 Planning keeps them in [open decisions](../07-planning/05-open-decisions.md). Each page also states what the decision is about. Those used here: OD-01 color meanings, OD-02 editing interaction, OD-05 date-keyed history and conflicts, OD-06 authentication provider, OD-08 open-day onboarding, OD-09 trusted-device caching and clean-up, OD-11 tracker mapping and deeper levels, OD-12 approved component boundaries.
- Tasks that split approved stories belong here when a sprint needs them; none is open now.
