# How the owner works today

LifeBuckets did not start from nothing. The owner already runs a personal system across Google Drive folders, a Google Sheets tracker and Apple Reminders, and keeps those consistent by hand.
The app is a new view onto part of that system. It is not yet connected to any of these tools.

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
    sheet -.->|"codes and names, via the Sprint One guide"| lb
    lb -.->|"backlog Sprints 006-007, not approved"| sheet
    legacy -.->|"not used, nothing imported"| lb
```

*Figure: The owner's existing tools and how LifeBuckets relates to them. Solid lines are current practice. Dotted lines are a one-time copy, a proposal, or a deliberate non-link.*

## Rhythms of use

The prior context describes three rhythms (`docs/01-context-and-domain-analysis/context.md`, commit `5737a9b`):

- **Broad life reviews** that look across all areas.
- **Daily cycles** of observing, thinking, acting and reviewing.
- **Operational days** spent simply doing tasks, with no review at all.

The system must not impose a daily completion ritual. An area can need attention, be in maintenance, or need nothing right now, and all three are normal. The old intent (`docs/02-intent/intent.md`, commit `5737a9b`) adds that success means usefulness in ordinary review, "not making every indicator green". Success criteria belong to Purpose (stage 02).

**What the code does with this.** The open day changes only when someone sets it, so a skipped day or a doing day creates no backlog. Nothing forces closing. No color yet means "maintained" or "nothing required", because color meanings are still open (OD-01).

## Existing tools and earlier systems

- **Drive, Sheets and Reminders.** No code reads or writes any of them. The backlog (`docs/07-planning/backlog.md`, commit `5737a9b`) proposes Drive access (Sprint 006) and Sheets synchronization (Sprint 007); both are candidates, not approved work.
- **The tracker is the origin of the codes and names.** It also seems to rank colors by urgency: Sprint 002 evidence says its labels avoid "importing legacy urgency rankings" (`docs/09-build-and-test/sprint-002-report.md`, commit `5737a9b`). The ranking itself is not recorded anywhere.
- **Earlier LifeBuckets systems existed.** Sprint 002 mentions a "legacy Sheets architecture" (`docs/07-planning/sprints/sprint-002-local-color-editing/02-components-and-contracts.md`, commit `5737a9b`). The operations records forbid using a legacy Firebase project, `lifebuckets-c3050`. Whether these are the same system is unknown.
- **The tracker holds more than the app shows.** The old data contract kept weekly and monthly actions, effort, friction and links as concepts "for future mappings without adding required screen columns" (`docs/05-high-level-architecture/data-model.md`, commit `5737a9b`). None of these exists in the code.
- **Collaboration.** The prior context calls it a future possibility, and the code is single-owner.

Source: migrated from `docs/01-context-and-domain-analysis/context.md` at commit `5737a9b`. That document is undated, has status "proposed", and is based on the 2026-09-10 product baseline, `docs/reference/product-baseline.md`. Claims are checked against the code at `5737a9b`.
