# How the owner works today

LifeBuckets did not start from nothing. The owner already runs a personal system across Google Drive folders, a Google Sheets tracker and Apple Reminders, and keeps those consistent by hand.
Since Sprint 006 the app is a view onto the tracker itself: the life map reads it and writes to it. The Drive folders and Reminders are still not connected.

```mermaid
flowchart TB
    owner(["Owner<br/>broad reviews, daily review,<br/>plain doing days"])
    subgraph today["Tools the owner already keeps"]
        direction LR
        drive["Google Drive folders"]
        sheet["Google Sheets tracker<br/>codes, names, statuses"]
        rem["Apple Reminders<br/>tasks"]
    end
    lb["LifeBuckets<br/>life map and Assistant"]
    legacy["Earlier LifeBuckets<br/>legacy Sheets architecture,<br/>Firebase lifebuckets-c3050"]
    owner -->|"keeps consistent by hand"| today
    owner -->|"reviews life areas"| lb
    lb <-->|"reads Daily, writes colors,<br/>open day and Close day"| sheet
    legacy -.->|"not used, nothing imported"| lb
```

*Figure: The owner's existing tools and how LifeBuckets relates to them at `2cf4df1`. Solid lines are current practice; the dotted line is a deliberate non-link. The Drive folders and Reminders have no link: Drive is read only to learn who owns the tracker file.*

## Rhythms of use

The prior context describes three rhythms (`docs/01-context-and-domain-analysis/context.md`, commit `5737a9b`):

- **Broad life reviews** that look across all areas.
- **Daily cycles** of observing, thinking, acting and reviewing.
- **Operational days** spent simply doing tasks, with no review at all.

That context said the system must not impose a daily completion ritual. An area can need attention, be in maintenance, or need nothing right now, and all three are normal. The old intent (`docs/02-intent/intent.md`, commit `5737a9b`) adds that success means usefulness in ordinary review, "not making every indicator green". Neither document was approved. Success criteria belong to Purpose (stage 02).

**What the code does with this.** At `2cf4df1`, nothing forces closing. A day stays open past midnight until the owner taps Close day, and a skipped or doing day creates no backlog. When no day is open, the app opens today's date on the next visit. A blank cell shows white, so an area that needs nothing can stay blank.
**Proposed for Sprint 009, not started.** The daily cycle changes this. A day opens only when the owner taps Open today. A day still open from an earlier date blocks opening today until it is closed: Close has to come first. Close is final, and a closed day cannot be reopened. Missed days are still never created, so no backlog builds up. Pablo decided these points (03's [page 16](../03-system-model-and-use-cases/16-tracker-sheet-life-map.md), scenarios (g) to (i); 04's [criteria](../04-benchmarks-and-eval-strategy/16-daily-cycle-criteria.md), S009-AC01, AC05 and AC19). They depart from the old context's caution against a completion ritual; whether the stated outcomes change is 02's call.

## Existing tools and earlier systems

- **Sheets is connected; Drive and Reminders are not.** Since Sprint 006 any user's own tracker is the map's only source. Drive is read only for the sheet's owner. The first Sprint 006 plan, full Drive access, was closed unfinished, and no code touches Reminders.
- **The tracker is the origin of the codes, names and color numbers.** Sprint 002 evidence says its labels avoided "importing legacy urgency rankings" (`docs/09-build-and-test/sprint-002-report.md`, commit `5737a9b`). Since Sprint 006 the map shows the tracker's own numbers, from 2 (blue) to −2 (red).
- **Earlier LifeBuckets systems existed.** Sprint 002 mentions a "legacy Sheets architecture" (`docs/07-planning/sprints/sprint-002-local-color-editing/02-components-and-contracts.md`, commit `5737a9b`). The operations records forbid using a legacy Firebase project, `lifebuckets-c3050`. Whether these are the same system is unknown.
- **The tracker holds more than the app shows.** The server reads columns A to M of the Daily tab, but the map shows only each row's code, name, Status, Action Status - Day and Current Focus. The old data contract's weekly and monthly actions, effort, friction and links (`docs/05-high-level-architecture/data-model.md`, commit `5737a9b`) are not shown.
- **Collaboration.** The prior context calls it a future possibility. Each account sees only its own tracker, and nothing is shared.

Source: migrated from `docs/01-context-and-domain-analysis/context.md` at commit `5737a9b`. That document is undated, has status "proposed", and is based on the 2026-09-10 product baseline, `docs/reference/product-baseline.md`. Corrected on 8 December 2026 against the code at `2cf4df1`; the Sprint 009 points are proposals.
