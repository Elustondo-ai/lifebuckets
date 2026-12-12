# The whole-life overview

[Source: Overview.tsx](Overview.tsx) is Plan's first step (GUI page 18, S010-AC23): one row per category with a pair per bucket, its Status circle over today's square, and how many are planned.

<img src="../../../docs/asfg/08-low-level-design/gui-specs/v2/images/04b-overview-after.png" width="260" alt="MOCKUP. The overview after planning: A · Life 7 planned with nine pairs, the other categories, and 12 planned today.">

*Figure: MOCKUP from the GUI specs, not the live app; the code follows the spec page.*

| Part | Behaviour |
| --- | --- |
| Color key | From [Plan](Plan.md). |
| Category row | A `.category-row` button, "A · Life" and "{k} planned", with 19 px pairs, `aria-hidden`; past ten buckets, "More than 10 buckets · open to see all". A tap is a step to A to G at that category. |
| Line | "Nothing planned yet. Tap a category to start planning there.", or "{n} planned today, {s} of them sub-buckets inside a row." and the colors, zero parts left out. |
| Back slot | **‹ Back to Feel** (`back` to `feel`, landing on Feel), dark. |
| Forward | "Continue: A–G", a step to the first category. |

Waiting changes show with their dot on the pairs too.

**Sprint 012.** `ColorKey` here adds "not today" and is shared with A to G and the tree; `plannedIn` and `plannedLine` count Not today as planned; a Not today pair has a grey dash inside.
