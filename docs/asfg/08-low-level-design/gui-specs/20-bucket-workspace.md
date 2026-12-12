# The bucket workspace: one page at every level

PME found that the most important thing missing from the DEV app is a page of its own for each bucket, as the original app had. v2.1 gives every bucket and sub-bucket the same workspace, in the same order. It starts with the bucket's place in the tree, then its own condition and today's action. Its situation, reflection and intentions follow, and its children, if any, come last. Opened from a list, it is a view with Return.

**Status.** Updated on 11 December 2026 for SPRINT-012 (R6), on Pablo's D1 to D8 ([07 page 40](../../07-planning/40-sprint-012-decisions-and-scope.md)): one choice selected, and Not today as a white square with a stored outcome (D5). Sprint 010 built the earlier version; Git keeps it, last at `7a338b8`. This is a GUI Specs proposal: not reviewed, and not built. Reflections go through the queue into LifeBuckets rows 14 to 1012 (05's [page 22](../../05-high-level-design-and-architecture/22-v2.1-check-in-and-reflections.md)).

<a href="v2/images/08-sub-buckets.png"><img src="v2/images/08-sub-buckets.png" width="280" alt="MOCKUP. A2 Body opened from A–G planning: the crumb A-Life › A2 Body; Status yellow and Today not planned; Current situation; Reflection and intentions with Write or dictate…, Done for today and Still to do today; then Within Body: A21 Fasting warning, A22 Walk under control, A23 Yoga not planned; Return to A–G planning."></a> <a href="v2/images/07-bucket-page.png"><img src="v2/images/07-bucket-page.png" width="280" alt="MOCKUP. A1 Mind opened from Do: Status red, Today done, blue; Done today. Mind's condition is still red: today's work doesn't change it.; the reflection; ✓ Done for today; Return to Do."></a>

*Figure: MOCKUP, not the live app. A parent with its children, left, and a bucket done today, right; rendered in Chrome on 9 December 2026.*

## Elements

| # | Element | Exact text | Accessible name | Notes |
| --- | --- | --- | --- | --- |
| 1 | Header title | ‹ {code} {name}, such as "‹ A2 Body" | "Return to {origin}" | Works like Return |
| 2 | Crumb, 13 px grey | {category} › {parent} › {name} · opened from {origin} · day: {phase} | Plain text | Such as "A-Life › A3 We › A34 Family · opened from We · day: Do" |
| 3 | Condition card: circle and square, 44 px each, marks 25 px | Status / how {name} is · {color}; Today / {meaning} · {color} | As on [page 02](02-shared-layout-and-states.md) | The parent's own controls, edited apart from its children |
| 4 | Done-but-still line | Done today. {name}'s condition is still {color}: today's work doesn't change it. | Plain text | Shown when the square is blue and the circle is red or yellow |
| 5 | Current Focus | The row's Current Focus, Daily column I, or "Nothing recorded." | Section "Current Focus" | Read-only: the same value Do shows, with no write path. The mockups say "Current situation"; Pablo confirmed on 10 December that he meant this column ([page 11](11-open-questions.md)) |
| 6 | Reflection and intentions, a field of four lines growing | Placeholder "Write or dictate…"; under it, 12 px grey: "Saved in your tracker", "Waiting to save · kept on this device" or, offline, "Kept on this device; saves when you're back online" | Label "Reflection and intentions for {name}" | Up to 1,000 characters. Each change queues like a mark, as one change per bucket ([page 25](25-dictation.md)). It writes no color. Close day moves it into the item's History Note |
| 7 | For today, a radio group of buttons 44 px tall | Done for today · Still to do today; Not today only when it is the stored choice | Group "For today, {name}"; each `aria-checked` | Exactly one is selected, read from the square ([page 02](02-shared-layout-and-states.md)). Done for today writes blue. Still to do today reopens a Done or Not today item, and is hidden on an unplanned white square. All queue like a tap |
| 8 | Children heading | Within {name} | `<h3>` | Only when the bucket has sub-buckets |
| 9 | Child row, as on A to G | Circle · {code} {name} › · meaning · square | "Open A21 Fasting's page" on the name | Every child, in tracker order, each edited on its own. The name opens the child's workspace as a further view |
| 10 | Return, the slot's full width | ‹ Return to {origin}, such as "‹ Return to Do" | The same | `return`: the same screen and scroll it came from ([page 22](22-menu-views-and-return.md)) |

Choosing Not today is offered only in [detailed thinking](21-detailed-thinking.md) and on Close: deciding to skip belongs there. Opened directly on a Not today item, the workspace shows it selected, so the user can reopen it with Still to do today (R6).

## Where it opens from, and its rules

- **From:** a name in Do, A to G or the tree; a children link; a child row; Awareness's "Add a note"; detailed thinking's detour; or a URL. With nothing behind it, Return goes to the stored phase's current step.
- **Rows follow the stored phase's rules.** In Plan, Do and Close every control works. During Opening, or with no day open, the marks are read-only and element 7 is disabled with "You can change today's plan once planning starts."
- **No roll-up.** A parent's color is never computed from its children; that is deferred until child-level planning has been used.

## States

| State | What changes |
| --- | --- |
| Loading | "Loading {name}…" until the tracker answers |
| A bucket no longer in the tracker | "{code} isn't in your tracker any more." with Return |
| Changes waiting, refused, or offline | As on [page 02](02-shared-layout-and-states.md); the field keeps typing offline |
| A refused reflection | The text stays, with "Not saved: your tracker no longer takes this reflection." and two buttons, "Keep mine", which queues it again if the day is still open, and "Discard", which asks once more, "Discard this text? Your tracker doesn't have it." with Discard and Keep mine ([page 33](33-consequential-operations.md)) |
| An untrusted device | The text is kept in memory only, and the page warns before closing; offline it can't be changed |
