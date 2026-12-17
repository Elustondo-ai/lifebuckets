# The daily cycle in the purpose

This page records Pablo's decisions of 8 and 9 December 2026 on the daily-cycle redesign, as 00 Governance relayed them to Purpose for the sprint align's correction round, and what they change in the purpose.
Like the other Purpose pages, it is a draft that no one has accepted. The verbatim quotes are on Planning's [open items](../07-planning/26-daily-cycle-sprint-open-items.md) page. D1 to D5 here are Purpose's decisions ([03](03-acceptance-questions.md)); Planning's numbered decisions are named by subject.

```mermaid
flowchart LR
    nd["New day:<br/>the User taps Open today"] --> feel["Feel and check-in:<br/>how the User is"]
    feel --> plan["Plan: the whole map,<br/>choose what to attend"]
    plan --> do["Do: only the<br/>planned luckets"]
    do --> close["Close: append the day<br/>to History, then reset"]
    close --> closed["Closed: close is close;<br/>only tomorrow opens"]
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    class nd,feel,plan,do,close,closed ok
```

*Figure: The day as Pablo decided it. Nothing moves the day on its own: every arrow is the User's own act, a tap or, since 17 December, a command confirmed with a yes ([page 10](10-assistant-help.md)).*

## Decisions recorded

- **Opening.** A day opens only when the User taps Open today or confirms that command, never by itself. This replaces Purpose's 1 December record, "With none open, the app opens the User's local date and stores it" ([07](07-sprint-006-rescope.md)).
- **The check-in** is kept, and Feel asks it by default after Open today. Every question can be skipped.
- **The day's data.** The tracker holds the current day, check-in answers included. Close day first appends the day to one History tab in the tracker, with its date and closing time, then resets its action statuses. On 9 December Pablo chose that tab over a tab per day, adopting and fixing the History tab already in Pablo's tracker. This reverses page 07's "without saving the old values" and DCY-CLEAR-NO-SNAPSHOT.
- **Where the map shows.** The whole tree shows only in Plan. Other phases show only luckets with a non-white mark, and New day and Closed show no map.
- **Close is close.** A closed day can't be reopened; only tomorrow can be opened.
- **The switchover.** Once, at the update, the first Open today closes a day left open from before it, silently and with no checks, after appending that day to History, so the new day starts clean.
- **Also:** the check-in has no off switch ("as it is"). Three of the four defaults on 08's UI model page 09 are accepted; the fourth, showing a day open at the update as Plan, is replaced by the switchover. S006-AC15's day steps give way to a full-day test, and the Assistant bar and cards are deferred to a later sprint.

## What the check-in is for (Purpose's draft)

Before planning, the check-in lets the User notice their energy and mood, so the plan fits the day they actually have. A tired day can then be planned lightly and still count, as page 01 asks: rest is success, not failure. On these conditions:
- The answers are part of that day's record: saved in the User's own tracker, kept in the day's backup and reset with the day. Nothing carries them into the next day.
- They belong to the User alone: no other user sees them. Since 10 December, the owner's questions and commands on Feel may send them to OpenAI, one at a time. LifeBuckets keeps none, and OpenAI doesn't train on them but may hold them briefly for abuse monitoring ([page 10](10-assistant-help.md)).
- LifeBuckets doesn't score, chart or interpret them. Any other use, such as trends or advice beyond that help, needs its own decision.

## The History tab at Close day

**Superseded on 11 December** by [page 11](11-sprint-012-purpose.md): Close day now makes a verified copy in the User's own Drive folder, and no longer writes the History tab.

Pablo's direction is explicit and newer than page 07, so it widens D2 within the tracker. Besides the LifeBuckets tab, LifeBuckets creates one History tab, or adopts the User's own, and appends each closed day to it. Purpose's three conditions hold in 05's [design](../05-high-level-design-and-architecture/20-daily-cycle-close-backup-and-check-in.md) (`900fd0fc44fb`):
- The day stays where the User can open it: rows in their own tracker, with no new file and no new Google scope.
- Only Close day, and the switchover once, appends to History. Rows already there are never overwritten, and nothing else in the User's Drive changes. Other Drive writes and Reminders stay undecided.
- One atomic request appends the day and resets it, so a failed close changes nothing and the day stays open.

## What changes in the purpose

- **Outcome 1**, the whole life at a glance, is now the Plan phase. Outside an open day no map shows, by Pablo's choice.
- **Outcome 3:** a day opens only when the User opens it, and stays open until Close day or, once, the switchover; a closed day stays closed. **Outcome 4:** offline, a trusted device reopens the day at its saved phase, read-only.
- **D3 is decided for the daily cycle:** explicit color edits, opening a day, and closing it with a backup. The History tab gives OD-05 its date-keyed history; any use of it, such as trends, stays open.
- **A-DCY1, applied by 08:** Status circles share the tap order with Action squares but keep their condition meaning. Only Action squares are ever "planned" or "done".
- Page 07's open-day and Close day bullets are superseded here. Pages [02](02-outcomes-and-boundaries.md) and [03](03-acceptance-questions.md) are updated to match; pages 01 and 04 are not.
