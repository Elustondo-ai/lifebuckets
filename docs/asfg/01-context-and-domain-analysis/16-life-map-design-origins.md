# Where the life map's look came from

The owner reviews the life map on a phone, and its row design started as the owner's own concept image. The image shows each category as a compact matrix of colored marks.
Sprint 003 refined that concept into a written specification and then built it. This page shows the concept and records what changed on the way to the code.

![Owner-supplied concept image on a dark green theme. At the top is the date "Friday, Sep 11", then a legend row reading "Condition" with a circle, "Action" with a square, and "Example colors". Below are category rows A Life to F Beyond, each with a matrix of colored circles above colored squares and a chevron on the right. The bottom of the image is cropped by a viewer overlay.](images/mockups/category-status-matrix-original.png)

*Concept mockup, not the implemented interface. The owner supplied it on 11 September 2026 as a screenshot of an interactive mockup. Its colors are illustrative, not personal data. Copied from `docs/05-high-level-architecture/mockups/category-status-matrix-original.png` at commit `5737a9b`. The implemented screen appears in [What LifeBuckets is](01-what-lifebuckets-is.md).*

## Concept, specification and code

| Aspect | Sprints 001–002 as built | Concept image (11 Sept) | Sprint 003 and code at `5737a9b` |
| --- | --- | --- | --- |
| Theme | Dark green | Dark green | Light gray rows on a near-white page (`map.css`) |
| Category row | Code, name, lucket count, chevron | Matrix of marks, chevron, a legend above | Code, name, matrix; count and chevron removed |
| Shapes | Condition **square**, action **circle** | Condition circle, action square (legend) | Condition circle, action square |
| Lucket row order | Code, square, circle, name | Not shown | Circle, square, code, name |
| Matrix | None | Circles above squares | One pair per lucket, up to 10, in a 128 px area with 11 px marks; more than 10 shows "expand to view all" |

*Sources: the Sprint 001–002 screenshots in [evidence](18-evidence-sprints-001-002.md); `docs/07-planning/sprints/sprint-002-local-color-editing/01-sprint-plan.md`, `docs/05-high-level-architecture/mockups/category-status-matrix.md` and `docs/10-qa-review/sprint-003-release.md` at commit `5737a9b`; `app/features/life-map/LifeMap.tsx` and `map.css`.*

## What is worth knowing

- **The concept settled the shape meanings.** Its legend gave condition the circle and action the square. That reversed what Sprints 001–002 had built, and Sprint 003 adopted it. Any record written before Sprint 003 that names a shape may mean the opposite of today.
- **The concept answers a question the code leaves open.** The image labels the circle "Condition" and the square "Action" in a visible legend. The built screen never shows that legend, so a first-time viewer must open the palette to learn which mark is which.
- **Where the interactive mockup came from is unknown.** The record says only that the owner supplied a screenshot of it. No source file for it was in the repository.
- **No category exceeds the limit.** The largest current categories have nine luckets, so the "more than 10" message has never shown with real data.
- **The old mockups README set a rule:** mockups are part of detailed design, reviewed with the Sprint Plan before Tasks are final. Illustrative values in mockups are never seed data.

Interface design now belongs to Detailed Design (stage 08). This page keeps the concept as context.
