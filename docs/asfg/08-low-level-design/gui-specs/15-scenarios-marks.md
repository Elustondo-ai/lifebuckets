# Browser scenarios GS-01 to GS-07: tapping marks

These scenarios prove S009-AC06: a tap on a circle or a square asks for the next color, the mark waits for the tracker, blue and unknown marks send nothing, the palette opens three ways, and every mark has a 44 × 44 px tap area at 375 px. Fixtures and setup are on [page 14](14-browser-scenarios.md); the behaviour is specified on [page 02](02-shared-layout-and-states.md) and [page 13](13-map-row-layout.md).

**Status.** GUI Specs proposal, ASFG-08, 9 December 2026. Not reviewed; no test exists yet.

```mermaid
sequenceDiagram
    participant U as User
    participant P as Plan screen
    participant T as Simulated tracker
    U->>P: tap A2's square (white)
    P->>T: one color write: A2 Day, blank to −1
    Note over P: square stays white, busy ring, aria-busy
    U->>P: second tap within 2 s
    Note over P: ignored, nothing sent
    T-->>P: confirmed after 2 s
    Note over P: square turns yellow
```

*Figure: GS-04, the delayed answer. The screen only asks; the tracker's answer changes the mark.*

| GS | Fixture, start | Steps | Screen result | Writes |
| --- | --- | --- | --- | --- |
| GS-01 Square, white to yellow | F-PLAN, Plan, A-Life open | Tap A1's Action square | White with a busy ring until the answer, then yellow. Counter: "1 planned today" / "1 yellow" | One: A1 Day, blank → −1 |
| GS-02 Circle, red to yellow | F-PLAN, Plan, A-Life open | Tap A1's Status circle | Red with a busy ring, then yellow. Counter unchanged: "Nothing planned yet" | One: A1 Status, −2 → −1 |
| GS-03 Next color, unit test | None: a unit test in T2's `app/data/model.test.ts` | Call the next-color function on blank, 0, −1, 1, 2, −2 and `x` | blank → −1, 0 → −1, −1 → 1, 1 → 2, −2 → −1; 2 and `x` → nothing to send | None |
| GS-04 Delayed answer | F-PLAN; `page.route` on `**/api/tracker/status` holds the answer 2 s, as `e2e/colors.spec.ts` routes it, since the simulated tracker has no delay control | Tap A2's square, tap it again within 2 s, then wait | White with a busy ring and `aria-busy="true"` for 2 s; the second tap does nothing; then yellow | Exactly one: A2 Day, blank → −1 |
| GS-05 Blue and unknown | F-MARKS, Plan, A-Life and B-Things open | Tap A1's square (blue); tap B1's circle (striped, unknown) | Both unchanged, with no busy ring | None |
| GS-06 Three palette triggers | F-PLAN, Plan, all open | (a) Press A21's square for 500 ms and choose Red; (b) focus A2's square and press Shift+Enter; (c) activate "More colors" after B2's circle | Each opens the palette, titled like "Action today · Fasting" or "Status · EmployInsurance", listing Blue, Green, White, Yellow and Red. After (a), A21's square is red | (a) one: A21 Day, blank → −2; (b) and (c) none |
| GS-07 Tap areas at 375 px | (a) F-PLAN, Plan, every category and bucket open; (b) F-FOUR, Do | (a) Measure every circle and square button; (b) measure every square and Done button | Each at least 44 × 44 px, and Done at least 72 × 44 px; no two overlap; the page's `scrollWidth` is at most 375 on both screens | None |

Every write is today's color route with its check that the cell still holds the color shown; a stale write is refused, as S009-AC04 tests.
