# Daily-cycle sprint align: Purpose's first pass

02 Purpose's independent first pass on the proposed daily-cycle sprint (placeholder SPRINT-009), asked by 00 Governance on 8 December 2026 at Pablo's request through 08, and written before reading any other stage's report for this align. A correction round and a recheck, below, follow Pablo's answers.
It answers Purpose's question: does a phased day serve the purpose and keep its boundaries, and does Pablo's 8 December direction outrank Purpose's record of 1 December? D1 to D5 here are Purpose's decisions ([03](03-acceptance-questions.md)); Planning's numbered decisions on its page 26 are named by subject.

```mermaid
flowchart LR
    pur["Purpose: condition and the<br/>day's action, an explicit day,<br/>offline, personal"] --> ok["No change needed:<br/>13 IDs"]
    pur --> amd["DCY-TAP-STEP: A-DCY1<br/>applied by 08"]
    pur --> d1["DCY-OPEN-BY-TAP:<br/>confirmed 8 Dec"]
    pur --> d2["Check-in kept, in the<br/>tracker: see page 09"]
    pur --> as["DCY-ASSISTANT-ANSWERS:<br/>deferral keeps the boundary"]
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    class ok,as,d1,d2,amd ok
```

*Figure: How the 17 commitment IDs stand after the recheck. All are green: Pablo's answers settled the decisions, and 08 applied A-DCY1.*

## Baseline and sources

- **Brief and proposal**, uncommitted, with hashes as on Planning's page 30: [27](../07-planning/27-daily-cycle-align-brief.md) (`1569e574c0a7`), [28](../07-planning/28-daily-cycle-align-direction-and-questions.md) (`aad330b30025`), 24 (`0dcf33000e86`), 25 (`8eb8923880ea`) and 26 (`dbd8b5584ee7`). SPRINT-008 was active (`.asfg/sprint.json` `31e780b71711`). Method: `asfg/skills/asfg-sprint-align/reviews.md`.
- **08's pages**, unreviewed and matching page 29's hashes: [phases and rules](../08-low-level-design/29-daily-cycle-phases-and-rules.md) (`a4e80a028558`); UI model 02 (`470981bc7c77`) and 06 (`765e9bbf7d33`); GUI specs 02 (`feb8e502f5ac`), 03 (`9bb312c0c3f2`), 05 (`f66dee8ce452`), 06 (`ca8246cce150`), 09 (`309e57080b47`), 11 (`a403bebe0239`) and 12 (`c6c45cdd2833`).
- **Purpose**, at `f21ce92`: [01](01-purpose.md) (`55be0c6777bd`), [02](02-outcomes-and-boundaries.md) (`411c8dc582f3`) and [07](07-sprint-006-rescope.md) (`21bbe7ae5864`).

## Does a phased day serve the purpose? Yes

The purpose names what is missing as "what is being done about it on the day being reviewed" ([01](01-purpose.md)). Plan, Do and Close turn the day's action into a plan the User makes, works through and resolves, while the map, the explicit open day, offline reading and the User's own tracker all stay. Green means "fine if missed" and "Not today" writes green, so rest doesn't look like failure (question 5). White now means "not planned", which settles page 07's note that blank and white look alike.

## Commitments

- **No change needed (13 IDs):**
  - DCY-PHASES and DCY-MIGRATION: the rows in the LifeBuckets tab fall within page 07's D2, which includes that tab.
  - DCY-BACK-KEEPS and DCY-OLDER-DAY: nothing happens by inference, and no skipped days are created.
  - DCY-COLORS, DCY-CLOSE-GATE and DCY-CLEAR-NO-SNAPSHOT: Pablo decided these explicitly, and the gate reads only Day cells.
  - DCY-REQUEST-ONLY, DCY-STALE-REFUSED and DCY-OFFLINE: they keep one truthful source, overwrite nothing silently and keep outcome 4.
  - DCY-SUITES, DCY-HOSTED and DCY-SCOPE: no purpose content, and no path adds an Assistant capability.
- **DCY-OPEN-BY-TAP fits better than Purpose's 1 December record** ("With none open, the app opens the User's local date and stores it"), because outcome 3 wants a day that never starts by itself. It can outrank that record only once it is explicit, though, and rule 2 is "based on Pablo's spoken description".
- **DCY-TAP-STEP mixes condition with action.** GQ-14 makes Status circles step "in the same order", but GUI 02's figure gives the whole progression, ending in "blue done", to "an Action square or a Status circle". Outcome 2 keeps condition apart from action: "Neither implies the other".
- **DCY-ASSISTANT-ANSWERS stays deferred.** New day's card is "Built from the user's own map and situation", so it would send tracker data to the Assistant and its model provider while D1, Purpose's Assistant decision, is open.
- **DCY-DEFERRED, the check-in.** Energy, moods and a free-text note are sensitive personal data that no Purpose outcome asks for. If it is kept, the purpose must say what it is for and keep the answers in the User's tracker.

**Required amendment A-DCY1, for 08's GUI 02:** Status circles share only the tap order and keep their condition meaning; "planned" and "done" apply to Action squares only.
**First-pass decisions for Pablo:** confirm opening by tap, and make Planning's check-in decision. Purpose agreed with Planning's decisions to defer the Assistant bar and to retire S006-AC15's day steps.

## Correction round, 9 December 2026

Pablo answered in 00's chat, as the lead relayed: opening by tap is confirmed; the check-in is kept, its answers in the tracker; Close day keeps the day before resetting it, which reverses DCY-CLEAR-NO-SNAPSHOT; the whole map shows only in Plan; a closed day is final; the Assistant waits, S006-AC15's day steps are retired, and three of the UI model's four defaults are accepted. [Page 09](09-daily-cycle-purpose.md) records them, with what the check-in is for and the backup's conditions, and pages [02](02-outcomes-and-boundaries.md) and [03](03-acceptance-questions.md) match. Only A-DCY1 was left, for 08.

## Recheck, 9 December 2026

- **A-DCY1 is applied.** 08's GUI 02 (`485c5c5de380`) says "a blue circle never means done", and page 29 (`5034fb9ecf3b`) rule 8 and UI model 02 agree.
- **The History tab.** Pablo chose one History tab, adopting the existing one in Pablo's tracker, over a tab per day. 05's [design](../05-high-level-design-and-architecture/20-daily-cycle-close-backup-and-check-in.md) (`900fd0fc44fb`) meets page 09's conditions: rows in the User's own tracker, no new file or scope, append only, and one atomic request with the reset.
- **The switchover** closes a day left open from before the update at the first Open today, silently, after appending it to History. It happens once, starts from the User's tap and loses nothing.
- **No check-in off switch** ("as it is"): every question stays skippable, as page 09 requires.
- **Downstream:** 03 keeps the Assistant out of every scenario. 04 adds a criterion that tracker and check-in data never reach the Assistant, before the bar arrives. For GUI v2.1, Pablo's choice of 10 December replaces that criterion with [page 10](10-assistant-help.md)'s terms.

Verdict: `ALIGNED`
