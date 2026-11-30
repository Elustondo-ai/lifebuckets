# Sprint 003: the category status matrix

Sprint 003 let the owner see every lucket's colors without opening a category. Each category row shows a small matrix: condition circles above action squares, one column per lucket, in lucket order.
After the first implementation the owner asked for three visual refinements, and the amount of retesting differed at each step. This page summarizes the record of 12 September 2026.

<img src="images/sprint-003-boundaries-320.png" width="240" alt="LifeBuckets at 320 pixels wide with a light gray theme: four categories with long labels; B shows one circle above one square, C shows ten columns of circles above squares, and D shows the notice More than 10 luckets, expand to view all. Five status lines sit at the bottom.">

*Figure: The boundary test at 320 px with synthetic categories of 0, 1, 10 and 11 luckets, in the final gray theme. Captured by the browser test. Copy of `docs/09-build-and-test/sprint-003-evidence/boundaries-320.png` at commit `5737a9b`.*

```mermaid
flowchart TB
    m["Matrix, right-aligned<br/>full suites passed"]
    g["Gray theme<br/>build and visual check only"]
    l["Shared left edge<br/>build and focused matrix test"]
    c["Compact rows, new order<br/>build and visual check"]
    f["Final preparation<br/>typecheck, 18 unit,<br/>18 browser regressions"]
    m --> g --> l --> c --> f
    classDef full fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef part fill:#fef3c7,stroke:#b45309,color:#1f2937
    class m,f full
    class g,l,c part
```

*Figure: Green steps ran the broad suites; amber steps reran only part of them. The left-edge step replaced the earlier right-edge acceptance.*

## The first run

Tested on an uncommitted tree on Tasks commit `d291dbf` (not in this repository), with no source manifest, against loopback emulators and synthetic users.

Results: typecheck, 18 unit tests, the app build (with the known bundle-size warning), 19 browser tests including 0, 1, 10 and 11 luckets and column order, 3 rules tests and `git diff --check`.

The browser tests covered keyboard expansion, accessible descriptions, local color changes, offline restart, an unchanged business day, cleanup and no outgoing color writes. Alignment was measured at 320 and 1440 px.

## The refinements

1. **Gray theme.** Light gray surfaces replaced the green theme; status colors were unchanged. Only the build and a visual check ran.
2. **Shared left edge.** Matrices start at a common edge inside a 128 px area. The build and the focused matrix test passed at both widths.
3. **Compact rows.** Row padding fell from 20 to 12 px, and expanded rows read circle, square, code, name. The build and a visual check passed.

## Limits the record states

The tests ran on Node 26.7.0, outside the declared range. There was no physical-phone or assistive-technology session, and the focused left-edge test was not repeated after the compact-row change.
Source: `docs/09-build-and-test/sprint-003-validation.md` at commit `5737a9b`. The release itself is in 10 Review and Release's [Sprint 003 release record](../10-document-review-and-release/04-sprint-003-release-record.md).
