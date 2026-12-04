# Rollback and recovery

In LifeBuckets, rollback restores release assets and never touches data. The owner's records in Firestore and the unsent color edits in the browser are the only copies of personal work. So every recorded procedure forbids deleting, resetting or clearing them to repair a release.

```mermaid
flowchart TB
    fail(["A live check fails after a release"])
    never["Never: delete Firestore records, clear browser<br/>storage, change rules or reseed data"]
    what{"What did the release change?"}
    web["Web app only"]
    chat["Chat backend too"]
    before{"Did the backend exist<br/>before this release?"}
    traffic["Send traffic back to the saved revision<br/>(previousTraffic in release state)"]
    hosting["Restore the saved previous Hosting release<br/>from Firebase release history"]
    verify["Check live again and record what was done"]
    fail --> what
    fail -.-> never
    what --> web --> hosting
    what --> chat --> before
    before -->|yes| traffic --> hosting
    before -->|"no, first backend"| hosting
    hosting --> verify
    classDef forbidden fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    class never forbidden
```

*Figure: Choosing a rollback. For a first backend, restoring the previous Hosting release is enough, because the old web app never calls the backend. Drawn from the hosted runbook (`docs/09-engineering/sprint-004/hosted-runbook.md` at `5737a9b`) and the release records.*

## Rollback identities on record

As of the last record (13 September 2026), R4 was serving: Hosting version `d369e00b6623fead` and backend revision `lifebuckets-chat-00002-t8b`. Its rollback target was R3: Hosting release `1789236640206000` (version `85633a9c18db043f`) and revision `lifebuckets-chat-00001-jq4`. The full chain is in the [release history](02-release-history.md).

Before using any of these, check what is live now and whether Firebase still keeps those releases in its history. Both are **unknown**.

Rebuilding an old version is not a fallback from this repository. The cited release commits are missing here, so an older build cannot be reproduced from this checkout (**inferred**).

## Updates on the owner's devices

- The app works offline through a service worker. A new version waits until every LifeBuckets tab is closed, and the app asks the owner to reopen it.
- The fix for a stuck update is to close all LifeBuckets tabs and reopen. Never clear site data: unsent color edits live there and have no other copy.
- Browser data from `localhost` does not carry over to the production address. Moving between them starts with empty local edits.

## Chat recovery is not a rollback

Chat conversations live only in the backend's memory. A restart, a new deployment or scaling to zero erases them. The Assistant says so and offers **New chat**. This is expected behavior, not a release failure ([assistant constraints](../01-context-and-domain-analysis/08-assistant-and-operating-constraints.md)).

Sources at commit `5737a9b`: the four release records in `docs/11-operational-reality/` (listed in the [release history](02-release-history.md)), `docs/10-qa-review/sprint-003-release.md` and [`deploy.py`](../../../scripts/chatkit/deploy.py).
