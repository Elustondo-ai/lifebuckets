# Acceptance: condition, action, header and matrix (LB-002, LB-006, LB-007, LB-013)

Copied unchanged from `docs/08-low-level-design/acceptance/screen.feature` at commit `5737a9b`, last four scenarios.
The scenarios are mapped to requirements and tests in [acceptance scenarios](../03-acceptance-scenarios.md).

```gherkin
Feature: Scan and explore the life map

  @LB-006
  Scenario: Distinguish independent condition and action
    Given a synthetic lucket with different condition and action values
    When its row is displayed
    Then the square and circle retain their independent values
    And accessible labels distinguish condition from action
    And no unapproved final color meaning is invented

  @LB-002 @LB-006
  Scenario: Navigate without a pointer
    Given the category controls receive keyboard focus
    When I activate a category from the keyboard
    Then it toggles expansion with accurate aria-expanded and visible focus

  @LB-007
  Scenario: Keep the compact header
    Given an explicitly stored open date
    When the screen is displayed
    Then the header contains only LifeBuckets, avatar P, and that open date
    And there is no header legend, total summary, Open day label, or close-day control

  @LB-013
  Scenario: See every lucket without an aggregate
    Given a category with between 1 and 10 luckets having independent condition and action colors
    When its category row is displayed
    Then its left-aligned matrix in a shared right-hand area has one column per lucket in expanded-list order
    And circles above squares show the corresponding condition and available action values
    And the count and chevron are absent
    And no average, maximum, minimum, or derived category color is computed
    When I change a lucket color locally
    Then its matrix mark matches the updated expanded row
```
