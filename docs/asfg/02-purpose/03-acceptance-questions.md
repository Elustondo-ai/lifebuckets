# How the User can tell whether LifeBuckets serves its purpose

These questions turn the [outcomes](02-outcomes-and-boundaries.md) into things the User can check during an ordinary review. They are questions, not test cases: [Stage 04](../04-benchmarks-and-eval-strategy/README.md) owns how they are measured.
The second half lists the Purpose decisions, open and decided. The most consequential open one, about the Assistant, is drawn below.

```mermaid
flowchart TB
    q["Is the GPT Assistant<br/>part of the purpose?"]
    q --> a["A. No: a separate experiment<br/>kept outside the purpose"]
    q --> b["B. Yes: a companion<br/>for life review"]
    q --> c["C. Later: a future direction,<br/>not part of today's purpose"]
    a --> a2["The AI exclusion stays.<br/>Document the Assistant as a<br/>proof of concept or a builder's outcome"]
    b --> b2["Purpose must say what it helps with,<br/>whether it may see the life map<br/>and on what privacy terms"]
    c --> c2["Record the direction and<br/>its conditions. The exclusion<br/>stays for now"]
    classDef ask fill:#fef3c7,stroke:#b45309,color:#1f2937
    classDef opt fill:#e0f2fe,stroke:#0369a1,color:#1f2937
    class q ask
    class a,b,c,a2,b2,c2 opt
```

*Figure: The three answers this draft saw for decision D1. On 10 December the User chose part of B: read-only help that may see the screen ([page 10](10-assistant-help.md)).*

## Acceptance questions

1. On a phone, can the User see all seven categories, and open the ones they want while the others stay in view?
2. Looking at one area, can the User say both its condition and the action recorded for the open day, without confusing the two?
3. Can the User tell which day is under review, does it open only when they open it themselves, by a tap or a confirmed command, and is it still the same day after a refresh, after midnight or after time offline?
4. After loading the map once on a trusted device, can the User reopen it without a connection?
5. Can an area show "maintained" or "nothing needed" without looking like a failure?
6. Is reviewing simple and pleasant enough that the User actually comes back to it?
7. Can anyone other than the User see their life map?
8. Does LifeBuckets reach only the Drive files the User approved or that sit inside the root folder they chose, and nothing else in their Drive?
9. Does the check-in help the User plan a day that fits how they are, while its answers stay theirs alone?
10. After Close day, can the User open that day's copy in their History folder, and does the next day start fresh?
11. Can a User start without Google Drive, and is their local work still there after signing out?

Question 5 rests on the colors Pablo set for [OD-01](../07-planning/05-open-decisions.md): green is fine to miss, and Not today leaves the square white with its outcome recorded apart ([page 11](11-sprint-012-purpose.md)). Question 6 is the User's own judgment. For question 7 the intended answer is no. Question 8 follows from decision D2, below; the intended answer is yes. Questions 9 to 11 follow from the decisions on pages 09 and 11.

## Purpose decisions

| ID | Decision | Status |
| --- | --- | --- |
| D1 | Is the GPT Assistant part of the purpose, and on what terms? | **Decided in part** ([page 10](10-assistant-help.md)): the owner's help may see the whole screen, and since 17 December the User's commands work that screen's controls. Cards and its wider role are open. |
| D2 | Is connecting Drive, Sheets or Reminders part of the purpose? | **Decided** for Drive read (below), the User's own tracker ([page 07](07-sprint-006-rescope.md)) and their own root folder, held to it by the backend, with a verified copy per closed day ([page 11](11-sprint-012-purpose.md)). Reminders and other Drive writes are open. |
| D3 | Are recording changes and closing a day part of the purpose? | **Decided** for the daily cycle ([page 09](09-daily-cycle-purpose.md)): color edits, opening only by the User (a tap or a confirmed command), and Close day with a verified copy ([page 11](11-sprint-012-purpose.md)). Using that history is open. |
| D4 | Does the builder's learning outcome stay in the purpose? | Open. The intent lists it beside User outcomes. |
| D5 | Is collaboration still a future possibility, or out? | Open. The old context calls it future; the intent excludes it. |

In this draft's assessment, D1's open part blocks readiness for acceptance: the purpose doesn't yet say what the Assistant is for beyond help and commands. The open parts of D2, and D3 to D5, can stay documented as open without blocking a first baseline.
Planning numbers its own sprint decisions D1 to D4 on its [page 26](../07-planning/26-daily-cycle-sprint-open-items.md); those are different decisions, such as the check-in decision, and Purpose names them by subject.

## D2 for Google Drive, decided 30 November 2026

**Revised 12 December:** approval is now by root folder, with full Drive access held to that folder by the backend ([page 11](11-sprint-012-purpose.md)).

The Team 001 lead asked the User (Pablo) whether the Sprint 006 request settles D2 for Drive. Pablo chose "Yes, Drive read is in scope", described as: "Drive read access to resources you approve is part of the purpose. Sheets is decided with Sprint 007. 02 records this." The lead relayed the answer to Purpose the same day.
So reading Google Drive resources the User has approved is part of the purpose. Not decided: writing to Drive, syncing with Sheets, connecting Reminders, and whether the Assistant may see Drive content, which stays part of D1.
Recording this decision does not change the review status of these pages: they remain a draft that no one has accepted.
