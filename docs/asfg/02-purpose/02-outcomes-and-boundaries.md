# What should get better, and where the purpose stops

This page lists the outcomes LifeBuckets should give the User, the constraints it must respect and what it deliberately leaves out.
Most of it comes from the September 2026 first-screen intent, `docs/02-intent/intent.md` at commit `5737a9b`. Where this draft adds or reframes something, it says so.

```mermaid
flowchart TB
    subgraph inside["Inside the purpose"]
        a1["See the whole life map<br/>on a phone"]
        a2["Tell condition<br/>from the day's action"]
        a3["Know the day<br/>under review"]
        a4["Reopen the map offline"]
        a5["Read Drive resources<br/>the User approves"]:::dec
    end
    subgraph open["Undecided: needs a Purpose decision"]
        u1["AI Assistant"]
        u2["Sheets, Reminders<br/>and Drive writes"]
        u3["Saving edits and<br/>closing a day"]
    end
    subgraph outside["Outside the purpose (September intent)"]
        o1["Other views"]
        o2["Native app packaging"]
        o3["Sharing and collaboration"]
    end
    inside ~~~ open ~~~ outside
    classDef in fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef dec fill:#dcfce7,stroke:#15803d,stroke-dasharray:6 4,color:#1f2937
    classDef und fill:#fef3c7,stroke:#b45309,color:#1f2937
    classDef out fill:#f3f4f6,stroke:#6b7280,color:#1f2937
    class a1,a2,a3,a4 in
    class u1,u2,u3 und
    class o1,o2,o3 out
```

*Figure: Solid green outcomes are documented and match the code. The dashed green item was decided by the User on 30 November 2026 (D2) and is the subject of Sprint 006; it is not built yet. Amber items were excluded or deferred by the intent but have since been built, planned or partly built; [acceptance questions](03-acceptance-questions.md) asks how to settle them.*

## Outcomes for the User

1. **See the whole life at a glance.** All seven categories fit on a phone screen, and the User can open several at once without losing the others.
2. **Tell condition from action.** Each area shows its actual condition and, separately, the action recorded for the open day. Neither implies the other.
3. **Know which day is being reviewed.** The open day is explicit and changes only when the User closes it, never because of midnight or a refresh.
4. **Keep reviewing without a connection.** A map loaded once on a trusted device reopens offline.

## An outcome for the builder

The intent also lists "a manageable opportunity for hands-on contemporary React development". This benefits the person building LifeBuckets, who is also its User, not the User's life review. It is kept here as documented. Whether it still belongs in the purpose is open.

## Constraints

- **Personal.** One User's life map is theirs alone. Sharing is a future possibility at most.
- **Same names.** The existing category and lucket codes, names and order are kept; see the [taxonomy](../../08-low-level-design/taxonomy.json).
- **Nothing by inference.** Editing and day closing wait for explicit decisions on [color meanings, history and conflicts](../07-planning/05-open-decisions.md).
- **Only what the User approves.** Reading Google Drive is in the purpose, limited to resources the User has approved ([decision D2](03-acceptance-questions.md#d2-for-google-drive-decided-30-november-2026)). Nothing was decided about writing to Drive.

## Non-goals and assumptions

The intent excludes other views, automatic synchronization with existing tools, AI automation, native packaging and broader collaboration.
Decision D2 narrows the synchronization exclusion: it no longer covers reading Drive resources the User approves. For Sheets, Reminders and writing to Drive the exclusion is still the latest statement of intent, which the Sheets sync candidate for Sprint 007 contests, just as the Assistant contests the AI exclusion; see [the old intent versus the code](04-old-intent-versus-code.md).
Assumed: there is one real User, and the September documents are the latest statements of intent.
