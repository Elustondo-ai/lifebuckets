# Acceptance: screen layout (LB-001 to LB-005)

Copied from `docs/08-low-level-design/acceptance/screen.feature` at commit `5737a9b`, first three scenarios. One step changed: the row order now follows the proposed LB-004 wording (circle, square, code, name); the original said "ID, condition circle, action square, name".
The scenarios are mapped to requirements and tests in [acceptance scenarios](../03-acceptance-scenarios.md).

```gherkin
Feature: Scan and explore the life map

  @LB-001
  Scenario: Preserve the level-one taxonomy
    Given the taxonomy specification
    When the life map is displayed with every category expanded
    Then the 7 categories and 49 level-one luckets retain their specified codes, names, and order

  @LB-002
  Scenario: Expand categories independently
    Given all categories are collapsed
    When I expand Work and then Life
    Then both remain expanded and every other category remains visible
    When I collapse Work
    Then Life remains expanded

  @LB-003 @LB-004 @LB-005
  Scenario Outline: Read full-width rows without clipping
    Given a viewport width of <width> pixels and representative long names and details
    When I expand the categories
    Then rows use the same horizontal space without progressive indentation
    And codes and indicators stay visible while long text wraps without horizontal scrolling
    And each lucket orders its condition circle, action square, code, name, and optional details
    And both font-sized shapes have thin black outlines
    Examples:
      | width |
      | 320   |
      | 1440  |
```
