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
        a5["Keep the day in the browser<br/>or the User's own Drive"]:::dec
        a6["Move each day through<br/>Feel, Plan, Do and Close"]:::dec
    end
    subgraph open["Undecided: needs a Purpose decision"]
        u1["AI Assistant beyond<br/>help and commands"]
        u2["Reminders and<br/>other Drive writes"]
        u3["Using check-in answers<br/>beyond their day"]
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

*Figure: Solid green outcomes are documented and match the code. Dashed green items were decided by the User: where the day is kept ([pages 07](07-sprint-006-rescope.md) and [11](11-sprint-012-purpose.md)) and the daily cycle ([page 09](09-daily-cycle-purpose.md)), not all built yet. Amber items still need a Purpose decision; [acceptance questions](03-acceptance-questions.md) lists them.*

## Outcomes for the User

1. **See the whole life at a glance.** In the Plan phase, all seven categories fit on a phone screen, and the User can open several at once without losing the others.
2. **Tell condition from action.** Each area shows its actual condition and, separately, the action recorded for the open day. Neither implies the other.
3. **Know which day is being reviewed.** A day opens only when the User opens it, with a tap on Open today or a command they confirm with a yes, and ends only at Close day, never because of midnight or a refresh. A closed day stays closed.
4. **Keep reviewing without a connection.** Local work stays in the browser, and a day loaded once on a trusted device reopens offline, read-only, at its saved phase.
5. **Plan a day that fits.** A short, skippable check-in lets the User notice their energy and mood before planning; its answers stay in that day's record ([page 09](09-daily-cycle-purpose.md)).

## An outcome for the builder

The intent also lists "a manageable opportunity for hands-on contemporary React development". This benefits the person building LifeBuckets, who is also its User, not the User's life review. It is kept here as documented. Whether it still belongs in the purpose is open.

## Constraints

- **Personal.** No other user sees a user's life map or check-in answers; only the owner's own questions and commands send them to OpenAI, never in local mode ([pages 10](10-assistant-help.md) and [11](11-sprint-012-purpose.md)). Pablo's promise of 17 December: the User's information stays in their own Google Drive and their browser, where they can see it; LifeBuckets' servers keep only the account and links to the User's files, never what's in them, and the product says plainly that it uses Google and OpenAI ([page 10](10-assistant-help.md) has the line Pablo chose). Sharing is a future possibility at most.
- **Same names.** The existing category and lucket codes, names and order are kept; see the [taxonomy](../../08-low-level-design/taxonomy.json).
- **Nothing by inference.** Colors, opening and closing change only by the User's own tap or command, shown with Undo, and moving the day asks for a yes first, under Pablo's decisions on pages 07, 09 and 10; history beyond the day's backup waits for [a decision](../07-planning/05-open-decisions.md).
- **Only what the User approves.** LifeBuckets uses Drive resources the User approved ([D2](03-acceptance-questions.md#d2-for-google-drive-decided-30-november-2026)) and, through their own consent, only files inside the root folder they chose, with a verified copy per closed day; the backend never reaches outside it, and never deletes a file or changes sharing without their explicit authorization ([page 11](11-sprint-012-purpose.md)). Other Drive writes are undecided.

## Non-goals and assumptions

The intent excludes other views, automatic synchronization with existing tools, AI automation, native packaging and broader collaboration.
Decision D2 narrows the synchronization exclusion: reading approved Drive resources and reading and writing the User's own tracker on demand are not background sync. For Reminders and other Drive writes the exclusion still stands, as the AI exclusion does for anything beyond the Assistant's help and the User's own commands; see [the old intent versus the code](04-old-intent-versus-code.md).
Assumed: the September documents are the latest statement of intent, except where Pablo's dated decisions on pages 07, 09, 10 and 11 replace them.
