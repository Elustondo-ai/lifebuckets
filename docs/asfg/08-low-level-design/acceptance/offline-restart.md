# Acceptance: reopening offline (LB-010)

Copied unchanged from `docs/08-low-level-design/acceptance/offline-and-ownership.feature` at commit `5737a9b`, first two scenarios.
The scenarios are mapped to requirements and tests in [acceptance scenarios](../03-acceptance-scenarios.md).

```gherkin
Feature: Reopen safely and preserve ownership

  @LB-010
  Scenario: Restart offline after loading
    Given an authenticated owner loaded the full hierarchy and explicit open day on a trusted device
    And the app shell and data were persistently cached
    When the app is closed and reopened without network connectivity
    Then the previously loaded owner hierarchy and unchanged day are available
    And category expansion still works
    And offline state does not falsely claim server acknowledgement

  @LB-010
  Scenario Outline: Required cached content is unavailable
    Given <condition>
    When I attempt offline access
    Then the available shell reports missing data or persistence limitations honestly
    And no invented hierarchy or open date is presented as stored personal data
    Examples:
      | condition |
      | the shell is cached but owner data was never loaded |
      | owner data has been evicted |
      | persistent data caching is unsupported |
    # A first-ever uncached visit requires connectivity; an unavailable shell cannot render a fallback.
```
