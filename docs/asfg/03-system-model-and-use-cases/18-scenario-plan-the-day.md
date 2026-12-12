# SC-10 Plan the day bucket by bucket

After the check-in, the user decides where to put attention today, one category at a time, then thinks through each selected bucket, with its children, before starting Do. Finishing today's work never hides how an area stands.
Illustrates [UC-02 Review the life map](02-use-cases.md), [UC-03 Record a color](02-use-cases.md), [UC-16 Think a bucket through](02-use-cases.md) and [UC-15 Move around the day](02-use-cases.md). **Status:** GUI v2.1, approved by Pablo on 10 December 2026, built in Sprint 010 and on dev. The reversible choices in step 5 are proposed for SPRINT-012 (R6), after Pablo found that Still to do today did not reopen A2 Body. It follows [SC-01](03-scenario-morning-review.md) and uses 08's [journeys](../08-low-level-design/gui-specs/v2/09-journeys.md) 1 to 4.

| 1 · A to G | 2 · A parent's workspace | 3 · Detailed thinking | 4 · Overview after |
| --- | --- | --- | --- |
| <img src="../08-low-level-design/gui-specs/v2/images/05-guided-planning.png" width="150" alt="MOCKUP v2.1. A · Life, 1 of 7: each row has a circle, a name, the square's meaning in words, such as Warning or Under control, and the square; Body reads 2 of 3 planned and We 1 of 4 planned; Next: B · Things"> | <img src="../08-low-level-design/gui-specs/v2/images/08-sub-buckets.png" width="150" alt="MOCKUP v2.1. Body's workspace: Body keeps its own circle and square, and its sub-buckets follow, each with its own controls"> | <img src="../08-low-level-design/gui-specs/v2/images/09-detailed-thinking.png" width="150" alt="MOCKUP v2.1. Selected bucket 2 of 12, A-Life › A1 Mind: red circle, blue square with a waiting dot, the reflection Wrote a page in my journal about the week, Done for today chosen, and the note that Status stays red"> | <img src="../08-low-level-design/gui-specs/v2/images/04b-overview-after.png" width="150" alt="MOCKUP v2.1. Whole-life overview after planning, with the planned squares in every category and a color key"> |

*Figure: MOCKUPS by 08 Detailed Design for GUI v2.1, with one set of sample data; not the live app.*

## Setting

- **Actors:** the user; their tracker in Google Sheets, written through the LifeBuckets server. The Assistant answers only if asked.
- **Trigger:** Start planning, at the end of the Opening group.
- **Preconditions:** the day is open at Plan, nothing is planned yet, and the device is marked trusted.

## Main flow

1. The overview shows the whole life with every square white. Continue: A–G opens A · Life, 1 of 7.
2. Each row shows its circle, its name and its square, with the square's meaning in words: Not planned, Warning, Under control, Done or Bad if missed. A tap on Mind's square makes it yellow, "Warning". The mark changes at once with a small dot, and the chip says "1 waiting", then "Saved" once the batch reaches the tracker.
3. Body's row shows how many of its sub-buckets are planned. Tapping the count opens Body's workspace, with Body's own controls and then its children; there Fasting becomes yellow and Walk green. Body's square stays white, because a parent's color is never computed from its children.
4. Next: B · Things, and so on to G. Detailed thinking then lists the 12 selected buckets, whose squares are red, yellow or green, in tracker order. A parent comes before its selected children, and a child whose parent is not selected takes its place, with the crumb "A2 Body › A21 Fasting".
5. On Mind's step, 2 of 12, the user writes "Wrote a page in my journal about the week" and chooses Done for today. The square turns blue, and the Status circle stays red, as the step says in words. Writing alone changes no color. Not today makes the square white and records "Not today" as its own outcome (D5). Still to do today reopens either choice, back to the earlier red or yellow, or yellow when that is unknown. Only one choice is ever selected, and the reflection and the Status circle never change.
6. After the last step, the overview shows the plan. Start Do moves the day to Do, which lists the same 12.

## Alternatives and failures

- **A look elsewhere:** opening Body from Fasting's crumb, or the menu, shows a view with "‹ Return". It writes no phase event, and Return goes back to step 3 of 12 at the same scroll. In Do, a bucket's name opens its workspace the same way.
- **Offline:** taps and reflections still work, as Pablo settled for trusted devices. Each square shows a dot, and the chip says "Offline · 3". Closing the app keeps the changes on the device, and back online they go in one batch and the chip says "Saved". Start Do and every other phase event waits for a connection.
- **Changing one's mind while saving:** the newest choice shows, and an earlier answer never overwrites it. A refusal shows the tracker's state and says why.
- **A change refused:** if the cell changed elsewhere, that mark returns to the tracker's color and its row says "Not saved". Nothing merges. A pause in syncing shows neutral wording and a Sync now that respects any wait.
- **A device not marked trusted** keeps waiting changes only in memory and warns before the page closes.

## Observable outcome

The tracker holds today's plan as Day colors, and done buckets are blue with their condition unchanged. Every mark the user saw is either in the tracker or marked "Not saved", and no parent's color was computed. Reflections are saved like color marks: kept on the device at once, then written in a batch to the tracker's LifeBuckets tab, one row per item with its Item ID and text. Once sent, they show on another device and survive sign-out, and at Close day each item's reflection goes into History, in its own row's Note ([05's page 22](../05-high-level-design-and-architecture/22-v2.1-check-in-and-reflections.md), proposed).
Commitments: DCY-COLORS and DCY-TAP-STEP hold. Pablo's choice to queue color marks reverses DCY-OFFLINE and DCY-REQUEST-ONLY for marks only; phase events stay online. 04 is writing v2.1's criteria; today's are S009-AC06, AC07 and AC18.
