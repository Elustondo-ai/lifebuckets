# Product Backlog candidates: Google Drive access and Sheets sync

The old Product Backlog (`docs/07-planning/backlog.md` at commit `5737a9b`), last updated 12 September 2026 and marked "PROPOSED", listed three candidate sprints.
The first, voice dictation, became Sprint 005 and is now in the [sprint history](01-sprint-history.md). Two candidates remain, and neither is ready to start.
Their story text was written in the old planning folder; no Purpose or Use Cases document owns it yet. It is quoted here as the only source until those owners adopt or replace it.

```mermaid
flowchart TB
    s5["Sprint 005 voice dictation<br/>delivered 13 Sep"]
    s6["Candidate Sprint 006<br/>Google Drive access"]
    s7["Candidate Sprint 007<br/>UI to server to Sheets sync"]
    p["02 Purpose: intent excludes<br/>automatic source synchronization"]
    oauth["OAuth scopes, token storage,<br/>disconnect and revocation"]
    od5["OD-05 conflict policy<br/>LB-011 pending versus acknowledged"]
    map["Approved Sheet mapping"]
    s6 -->|"007 needs 006 authorization"| s7
    p -. blocks .-> s6
    p -. blocks .-> s7
    oauth -. blocks .-> s6
    od5 -. blocks .-> s7
    map -. blocks .-> s7
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef warn fill:#fef3c7,stroke:#b45309,color:#1f2937
    classDef block fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    class s5 ok
    class s6,s7 warn
    class p,oauth,od5,map block
```

*Figure: The two remaining candidates, their order, and what must be decided before each could be planned.*

## Candidate Sprint 006: User Google Drive access

Outcome: "The signed-in user can explicitly connect Google Drive and the server can access only the approved resources."
Key dependency: "OAuth consent, minimum scopes, token storage and disconnect/revocation design."

> Add an explicit connection flow for the current LifeBuckets user. The Sprint Plan must identify the exact Drive/Sheets scopes, server-side credential handling, approved files, disconnect behavior and hosted acceptance evidence. Broad account-wide access is not assumed.

A sprint definition for this candidate is proposed in [Sprint 006 proposal](08-sprint-006-proposal.md); it has not been started.

## Candidate Sprint 007: LifeBuckets UI-to-server-to-Sheets synchronization

Outcome: "LifeBucket changes made in the UI reach the server and update the designated Google Sheet."
Key dependency: "Approved Sheet mapping, ownership, conflict handling, retry/error states and Sprint 006 authorization."

> Define a server-owned synchronization contract between local LifeBucket changes and one approved Google Sheet. The Sprint Plan must specify data mapping, direction of sync, batching, idempotency, offline queue behavior, conflicts, visible pending/error states and recovery. No personal data migration is implied by this backlog entry.

## Proposed order, for Pablo's decision

1. **Settle the delivery gaps first**: the Sprint 005 merge, the missing `dev` branch and the broken end-to-end gate ([delivery gaps](02-delivery-gaps.md)).
2. **Sprint 006 before Sprint 007**, as the old backlog has it, because 007 depends on 006's authorization.
3. **Weigh both against the roadmap remainder**: server-saved editing and day closing ([roadmap progress](03-roadmap-progress.md)). Sprint 007 would also deliver the server write path that server-saved editing needs.

Neither candidate can be planned yet. The old intent (`docs/02-intent/intent.md`) excludes "automatic source synchronization", and no use case or acceptance criteria exist for either.
Sprint 007 also needs the conflict policy (OD-05) and requirement LB-011, "Distinguish pending local changes from server acknowledgement and rejection." (`docs/08-low-level-design/requirements.md`).
This order is a proposal. Pablo approves priorities and the Sprint Backlog; Detailed Design supplies tasks only after a story is approved.

## Candidate: tracker schema version, kept in step with the app

Added 9 December 2026 at Pablo's request, while Sprint 009 was awaiting release: "it seems important moving forward to make sure our server side schema is consistent with the app version".

Outcome: every user's tracker spreadsheet declares which layout it follows, and the server brings it to the layout the running app expects, or refuses with a clear message.

Today the layout rules sit in separate places in `server/tracker.py`: the 7 fixed Daily headings, the LifeBuckets A1:B10 labels, and the 12 fixed History headings. Sprint 009 adds layout changes (History tab, check-in rows 8 to 10) that the server applies on first use, but nothing records which version a tracker is on.

The story should define:
- one declared tracker schema, kept as a document and in code, with a version number;
- where a tracker records its version (for example a cell in the LifeBuckets tab);
- one migration step per version change, run by the server, all-or-nothing, and tested;
- what happens when a tracker is newer than the app, or edited by hand into an unknown shape;
- how the app version and the schema version are checked together on release to dev and to main.

Status: candidate, not prioritized. Pablo approves priority; no sprint is planned for it yet.
