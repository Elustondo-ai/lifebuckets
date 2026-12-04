# Where the September intent and today's application disagree

The first-screen intent (`docs/02-intent/intent.md` at commit `5737a9b`) was written in September 2026, before Sprints 002 to 005. The application has moved past it in several ways that matter to the purpose.
*Intended* below means what the intent documented, not an accepted baseline. *Actual* comes from the Context stage's reading of the code at commit `5737a9b`, in [documents versus code](../01-context-and-domain-analysis/09-documents-versus-code.md), unless a line says otherwise. *Planned* comes from the old backlog (`docs/07-planning/backlog.md` at the same commit), now described in Planning's [backlog candidates](../07-planning/04-product-backlog.md).

```mermaid
flowchart LR
    subgraph intended["Intended: September intent"]
        i1["A first screen only"]
        i2["No AI automation"]
        i3["No automatic sync<br/>with existing tools"]
        i4["Editing waits for<br/>open decisions"]
        i5["Phone, offline,<br/>explicit open day"]
    end
    subgraph now["Actual or planned today"]
        c1["Life map, Assistant and<br/>personal production use"]
        c2["Chat with GPT, with dictation;<br/>no access to the map"]
        c3["Drive read: decided,<br/>Sprint 006 active.<br/>Sheets sync: a candidate"]
        c4["Color editing saved<br/>on one device only"]
        c5["Same"]
    end
    i1 -->|"grew"| c1
    i2 -->|"contested"| c2
    i3 -->|"narrowed by D2"| c3
    i4 -->|"partly overtaken"| c4
    i5 -->|"matches"| c5
    classDef drift fill:#fef3c7,stroke:#b45309,color:#1f2937
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    class i1,i2,i3,i4,c1,c2,c3,c4 drift
    class i5,c5 ok
```

*Figure: Amber pairs disagree, at least in part, and green pairs match. Sprint 006 is active; Sheets sync is a backlog candidate, not an approved sprint.*

## What each gap means for the purpose

- **Scope grew beyond a first screen.** The intent describes one screen. Operations records report personal production use since 11 September 2026 (not checked here). This draft therefore states the purpose of LifeBuckets as a whole and keeps the first-screen outcomes inside it.
- **The Assistant is outside the documented purpose.** Sprints 004 and 005 built a chat with GPT and voice dictation; it was requested as a proof of concept. Strictly, it automates nothing: its instructions in [`server/provider.py`](../../../server/provider.py) say it has no access to the life map. Still, no purpose document says why it exists. This is decision D1.
- **Drive reading is now in the purpose; Sheets sync is still planned against the intent.** The intent excludes automatic synchronization with existing tools. On 30 November 2026 the User decided that reading Google Drive resources they approve is part of the purpose (decision D2), and the ASFG sprint state shows Sprint 006, which builds it, as active. Syncing UI changes to a Google Sheet (candidate Sprint 007) still conflicts with the exclusion and is decided with Sprint 007. Writing to Drive and Reminders were not decided.
- **Editing arrived as a local step.** Sprint 002 added color editing at the User's explicit request, so it was not enabled by inference. Changes never reach the server, and the decisions on color meaning, history and conflicts are still open. This is decision D3.
- **What still matches:** a phone-friendly map, offline reopening, an explicit open day that never advances by itself, the original names and owner-only data.

Decisions D1 to D3 are described in [acceptance questions](03-acceptance-questions.md). Repository hygiene problems, such as broken paths, belong to Context's [repository drift](../01-context-and-domain-analysis/10-repository-drift.md).
