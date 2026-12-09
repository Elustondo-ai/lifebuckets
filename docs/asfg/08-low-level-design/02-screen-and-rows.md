# The life map screen: header, category rows and lucket rows

The life map is the screen the owner sees after signing in. It shows every life area on one page so the owner can scan how each area is (its condition) and what is planned or done about it on the open day (its action).
This page specifies how the screen lays out that information. It covers requirements LB-001 to LB-007 and LB-013 in the [requirements list](01-requirements.md).

![Life map at 320 pixels wide with categories Life and Work expanded. The header shows "LifeBuckets", the avatar "P" and "Wednesday, Sep 9". Each category row shows its code, its name and a matrix of small circles above small squares, one column per lucket. Each expanded lucket row shows a colored circle, a colored square, the code and the name; lucket C8 also shows a wrapped description. The footer says the data came from the server, the session is not remembered, color changes are saved only locally, and the data is sample data.](images/life-map-expanded-320.png)

*Figure: Captured by the Playwright test "map layout, exact taxonomy, keyboard and independent categories" at 320 px, Sprint 003 (September 2026), with the synthetic `colors` fixture owner. Colors are illustrative. The screenshot predates the Assistant link that now appears above the map. Copied from `docs/09-build-and-test/sprint-003-evidence/expanded-320.png` at commit `5737a9b`; the test overwrites that original whenever it runs.*

## Header

The header contains the title "LifeBuckets", an avatar button labelled "Account" showing "P", and the open day as a `<time>` element, for example "Wednesday, Sep 9".
It has no legend, totals, "Open day" label or close-day control. The avatar opens a panel with one action: "Sign out and clear this device".
When no open day exists, the header shows no date and a notice below it says account setup is needed.

## Category row

A category row is one button with three grid columns: code (44 px), name, and a shared 128 px matrix area. Below 400 px wide the code column narrows to 24 px.
The matrix has one column per lucket, in the same order as the expanded list. Each column is an 11 px condition circle above an 11 px action square, with 2 px gaps.
The matrix is never aggregated: there is no average, maximum or derived category color. Matrices are left-aligned in the shared area, so they line up across categories.
More than 10 luckets shows the text "More than 10 luckets · expand to view all" instead of a matrix. A category with no luckets shows no marks.
The tiny marks are hidden from assistive technology. The button's accessible description lists every lucket, for example "C1 Work-Plan: condition blue; action red."
The button exposes `aria-expanded` and has a visible focus ring; Enter or Space toggles it.

## Lucket row

Columns, in order: condition circle, action square, code, name, then an optional description that wraps under the name.
**Proposed for the daily cycle:** 44 × 44 px tap areas for both marks, at 375 px, in the GUI specs' [map row layout](gui-specs/13-map-row-layout.md).
Each shape is a button that opens the color palette described in [local color editing](07-local-color-editing.md). The action button is disabled when there is no open day.
Shapes are 23 px (19 px below 400 px) with a 1 px near-black outline.

## How a mark is drawn

| Stored value | Mark | Accessible wording |
| --- | --- | --- |
| blue, green, white, yellow, red | Filled with that color | "blue (illustrative color; meaning pending)" |
| null | Outline only | "not recorded" |
| any other value | Grey diagonal stripes | "unknown value" |
| action from a different day | Outline only | "not recorded for this day" |

## Display constraints carried over

- Long names and descriptions wrap without hiding codes or marks, and the page never scrolls sideways.
- Blue and green must stay distinguishable; meaning is never carried by color alone.
- A condition color never implies that an action was completed.
- Color meanings stay undecided until open decision OD-01 settles them.
