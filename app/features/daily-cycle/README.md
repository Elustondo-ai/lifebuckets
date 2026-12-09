# Daily cycle

This folder draws the LifeBuckets day: New day, Feel with its check-in, Plan, Do, Close and Closed, one component file per group of screens. The stored day and phase in the tracker choose the screen; the screens only send events and show what the tracker answers. Specifications: the GUI specs, pages 01 to 10, in `docs/asfg/08-low-level-design/gui-specs/`.

Start with the [cycle companion](DailyCycle.md): it shows how a screen is chosen and how every move goes through one controller action. Then open the screen you need:

- [New day](NewDay.md) and the older-day-open variant, where a day opens.
- [Feel](Feel.md), the red-Status list and the check-in.
- [Plan](Plan.md), the only screen with the whole map, which comes from [the life map](../life-map/README.md).
- [Do](DoList.md), the planned luckets and Done.
- [Close and Closed](CloseDay.md), the checks, Close day and planning tomorrow.

The unit tests are in [cycle.test.md](cycle.test.md); the browser journeys are in `e2e/daily-cycle/`.
