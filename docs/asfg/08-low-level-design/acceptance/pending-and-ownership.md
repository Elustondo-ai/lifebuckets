# Acceptance: pending edits and owner access (LB-011, LB-012)

Copied unchanged from `docs/08-low-level-design/acceptance/offline-and-ownership.feature` at commit `5737a9b`, last three scenarios. The pending-edit scenario waits for a server write path. Owners A and B are synthetic.
The scenarios are mapped to requirements and tests in [acceptance scenarios](../03-acceptance-scenarios.md).

```gherkin
Feature: Reopen safely and preserve ownership

  @LB-011 @future_writes
  Scenario Outline: A pending edit receives a server outcome
    Given an approved editing flow saves an offline change with an explicit business date
    When I reload before reconnecting
    Then the change remains locally saved and pending
    When I reconnect and the server <outcome>
    Then the UI <feedback>
    Examples:
      | outcome | feedback |
      | acknowledges the write | shows acknowledgement only after it is received |
      | rejects the write | surfaces an actionable failure without claiming synchronization |

  @LB-012
  Scenario: Enforce owner access in the emulator
    Given synthetic authenticated owners A and B with separate records
    When A reads A's authorized hierarchy
    Then the read succeeds
    When B or an unauthenticated caller attempts to read or modify A's records
    Then access is denied

  @LB-012
  Scenario: Do not bypass authentication through cached personal data
    Given A previously cached personal data on a device
    When A signs out and B or an unauthenticated session opens the app offline
    Then A's cached personal data is not exposed to that session
    # Provider, trusted-device, and cache-cleanup mechanisms remain OD-06 and OD-09.
```
