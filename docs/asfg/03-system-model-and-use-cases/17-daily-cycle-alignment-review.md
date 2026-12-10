# Daily-cycle alignment review: who does what in a phased day

This is 03 Use Cases' first pass on the proposed daily-cycle sprint (placeholder SPRINT-009). In it, a LifeBuckets day moves through New day, Feel, Plan, Do and Close, kept in the user's own tracker. It answers 03's question in the brief: do the actors, scenarios and exceptions hold, and which use cases change?
**Baseline.** Brief pages [27](../07-planning/27-daily-cycle-align-brief.md) (`1569e574c0a7`) and [28](../07-planning/28-daily-cycle-align-direction-and-questions.md) (`aad330b30025`). Every source on pages [29](../07-planning/29-daily-cycle-align-sources-08.md) and [30](../07-planning/30-daily-cycle-align-sources-other.md) was re-hashed on 9 December 2026 (UTC) and matches. HEAD is `c27b671`, one commit after the brief's `f21ce92`; that commit touches only SPRINT-008's workflow files and `.asfg/sprint.json`, whose hash still matches. Written before reading any other stage's new report. Proposed by ASFG-03; not reviewed by a human.

```mermaid
flowchart LR
    nd["New day<br/>UC-12 Start the day<br/>(was UC-07)"] --> fe["Feel<br/>UC-13 Check in<br/>(if D1 keeps it)"]
    fe --> pl["Plan<br/>UC-02 the map,<br/>UC-03 tap colors"]
    pl --> dd["Do<br/>UC-14 Work<br/>the plan"]
    dd --> cl["Close<br/>UC-08 Close the day,<br/>older day too"]
    cl -- "Close day" --> nd
    bk["UC-15 Go back<br/>a phase"] -.-> fe
    classDef new fill:#fff,stroke:#8a5a00,stroke-dasharray:5 4,color:#1f2937
    class nd,fe,dd,bk new
```

*Figure: 03's use cases placed on the phases. Dashed boxes are new or renamed use cases; UC-02, UC-03 and UC-08 change. Only Plan shows the full map (finding 1). UC-09 retires, because colors have been written to the tracker since Sprint 006. UC-01 and UC-04 to UC-06 keep their behavior, with New day as the landing page.*

## Commitments covered

| IDs | Where the user sees it | Finding |
| --- | --- | --- |
| DCY-PHASES, DCY-OPEN-BY-TAP | Storyboard; DC-01, DC-02; GUI 03 and 10 | Holds. It reverses UC-11 (g), "the first visit opens today", which follows 02's record of 1 December. Rule 2 is not quoted from Pablo (finding 2) |
| DCY-BACK-KEEPS | DC-09 to DC-11; GUI 01 | Holds: Back moves only the phase, and cancelling Feel is refused once a Day cell holds a color |
| DCY-OLDER-DAY | DC-03, DC-04; GUI 04 | Holds, and changes UC-11 (h): an older open day now blocks today. It assumes D4's default that the same Close checks apply |
| DCY-COLORS, DCY-TAP-STEP | GUI 02, 07, 08; no DC scenario | The double tap holds, because a busy mark takes no second tap (GUI 02). Two gaps follow (findings 1 and 3) |
| DCY-CLOSE-GATE, DCY-CLEAR-NO-SNAPSHOT | DC-01, DC-16; GUI 09, 10 | Holds. A closed day cannot be reopened, and the Close screen is the only confirmation |
| DCY-REQUEST-ONLY, DCY-STALE-REFUSED | DC-06 to DC-08, DC-17 | Holds. This answers SC-07's device that is behind: nothing merges, and nothing is queued |
| DCY-OFFLINE | DC-12, DC-13; GUI 04 offline | Holds. The saved copy carries the phase; "← Dec 5" works offline because it writes nothing |
| DCY-MIGRATION | DC-14, DC-15, DC-18, DC-19 | The layout holds. The meaning of existing Day colors does not (finding 3) |
| DCY-ASSISTANT-ANSWERS, DCY-DEFERRED | GUI 03 and 12, page 26 | No actor change: the Assistant only answers, and its cards and commitments stay hidden |
| DCY-SUITES, DCY-HOSTED, DCY-SCOPE | Pages 24 and 25 | AC14's walk-through covers the normal day, a second device and an overnight day; scope is not a use-case question |

## Gaps and contradictions

1. **No way to look at the map without opening a day.** New day and Closed show no map, Do lists only planned luckets, and Feel only red Status luckets. UC-02's goal, "see every area's condition at a glance", is reachable only after Open today, which writes. In the evening after Close day, the only way to see the map is to open tomorrow. *For Pablo:* is that intended, or should New day and Closed offer a read-only map that writes nothing?
2. **Opening by tap.** It contradicts UC-11 (g) and 02's record of 1 December. Planning notes it comes from page 29, "based on Pablo's spoken description". It needs Pablo's explicit confirmation, which is 02's question.
3. **Colors change meaning, and nothing says what happens to today's.** A day open at the update shows as Plan. Its existing Day colors now read as plans: red and yellow block Close until marked Done or Not today. A Status circle also steps toward blue, "done", and red, which Feel lists, now needs a long press. No scenario states either case, and AC06 to AC08 have no DC scenario.
4. **Smaller:** the "Check in" use case exists only if D1 keeps the check-in. Closing today by mistake cannot be undone, and only tomorrow can be opened; UI model question 6 asks Pablo to confirm this.

## Required amendments

- **03, after Pablo's answers:** catalogue and model as in the figure; rewrite SC-01 (New day, then Feel) and UC-11 (g), (h), (i) and (l); keep SC-03, now with the phase; mark SC-07 answered by the 409 rule; correct UC-03's "saved only in this browser".
- **08 with 04:** scenarios for the migrated open day and its old Day colors, and tests for AC06 to AC08; plus the read-only map, if Pablo wants it.

## Downstream effects

04 adds criteria for finding 3, and for finding 1 if chosen. A read-only map from New day or Closed would add a view to 08's UI model page 06 and GUI pages 03 and 10, but no server route. 02 settles finding 2 and the Status-circle meaning.

## Correction round, 9 December 2026

Pablo answered in 00's chat on 8 and 9 December, as 00 relayed it. Finding 1: the full map shows only in Plan, and the other phases show only luckets that are not white; there is no read-only map. Finding 2: a day opens only by a tap on Open today. D1: the check-in stays, asked by default after Open today and saved in the tracker with the day. Close is final: a closed today can't be reopened. Pablo also reversed DCY-CLEAR-NO-SNAPSHOT: Close day keeps the day in one History tab of the tracker, then resets it. The Assistant bar and cards are deferred, and S006-AC15's day steps retire in favor of a full-day test that ends with that close. Three of 08's four D4 defaults stand. The fourth, a day open at the update showing as Plan, is replaced by a silent switchover: the first Open today after the update ends that day with no checks, sends it to History and clears it, so the next day starts clean.
- **Done in 03:** the [catalogue](02-use-cases.md) adds UC-12 Start the day, UC-13 Check in, UC-14 and UC-15. UC-02 now shows the full map only in Plan, UC-03 is corrected, and UC-08 has the History tab and close-is-final; UC-07 and UC-09 retire. [SC-01](03-scenario-morning-review.md) is rewritten, and so are [UC-11](16-tracker-sheet-life-map.md)'s (g), (h), (i) and (l). SC-02, SC-03 and SC-07 have notes, and the [model](01-system-model.md)'s actor table is updated. Redrawing the UML diagram is still pending.
- **Settled, finding 3:** the switchover answers the old Day colors, in 04's S009-AC12 and 08's UI model page 03; 04's page 16 also gives AC06 to AC08 their test methods. The Status circle's meaning stays with 02.
- **Settled, the backup:** one all-or-nothing request appends the day's rows and one check-in row, with the date and close time, to the History tab, and blanks the Day column and the check-in (05's page 20). A failure therefore changes nothing, and a retry cannot leave half a close.
- **04 has adopted it:** S009-AC16 for the check-in, AC17 for History and AC19 for close-is-final, on its [page 16](../04-benchmarks-and-eval-strategy/16-daily-cycle-criteria.md) (`c701b4a6ec26`).

First-pass verdict, 8 December: NEEDS_DECISION, on three questions that Pablo has now answered.

**Since, 10 December:** Pablo approved GUI v2.1. It adds Awareness and Feel's sliders, a bucket workspace (UC-16), views with Return, and saving color marks on the device first, which reverses DCY-OFFLINE and DCY-REQUEST-ONLY for marks. Answer 4 stands: New day and Closed show no tree, and outside Plan the tree is a read-only view. [SC-01](03-scenario-morning-review.md) and [SC-10](18-scenario-plan-the-day.md) follow v2.1.

**Verdict: ALIGNED.** Pablo's answers settle every decision 03 raised, and 03's pages now follow them. 05, 08 and 04 have since specified the History tab and the switchover, and 03's pages follow them; neither changes who does what.
