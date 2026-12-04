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

*Figure: The three answers this draft can see for decision D1. Only the User can choose; another answer is equally possible.*

## Acceptance questions

1. On a phone, can the User see all seven categories, and open the ones they want while the others stay in view?
2. Looking at one area, can the User say both its condition and the action recorded for the open day, without confusing the two?
3. Can the User tell which day is under review, and is it still the same day after a refresh, after midnight or after time offline?
4. After loading the map once on a trusted device, can the User reopen it without a connection?
5. Can an area show "maintained" or "nothing needed" without looking like a failure?
6. Is reviewing simple and pleasant enough that the User actually comes back to it?
7. Can anyone other than the User see their life map?
8. Does LifeBuckets read only the Google Drive resources the User approved, and nothing else in their Drive?

Question 5 depends on agreed color meanings ([OD-01](../07-planning/05-open-decisions.md)), which are still open. Planning's draft names Purpose as the owner of OD-01; whether Purpose sets the colors or only the states they must show is not yet agreed. Question 6 is the User's own judgment. For question 7 the intended answer is no. Question 8 follows from decision D2, below; the intended answer is yes.

## Purpose decisions

| ID | Decision | Status |
| --- | --- | --- |
| D1 | Is the GPT Assistant part of the purpose, and on what terms? | Open. The intent excludes AI automation, yet two sprints built a chat with GPT. |
| D2 | Is connecting Drive, Sheets or Reminders part of the purpose? | **Decided for Drive read only**, below. Sheets is decided with Sprint 007; Reminders has not been raised. |
| D3 | Are recording changes and closing a day part of the purpose? | Open. Color editing exists but stays on one device; closing a day is not built. |
| D4 | Does the builder's learning outcome stay in the purpose? | Open. The intent lists it beside User outcomes. |
| D5 | Is collaboration still a future possibility, or out? | Open. The old context calls it future; the intent excludes it. |

In this draft's assessment, D1 blocks readiness for acceptance: until it is settled, the purpose and the product disagree. The open parts of D2, and D3 to D5, can stay documented as open without blocking a first baseline.

## D2 for Google Drive, decided 30 November 2026

The Team 001 lead asked the User (Pablo) whether the Sprint 006 request settles D2 for Drive. Pablo chose "Yes, Drive read is in scope", described as: "Drive read access to resources you approve is part of the purpose. Sheets is decided with Sprint 007. 02 records this." The lead relayed the answer to Purpose the same day.
So reading Google Drive resources the User has approved is part of the purpose. Not decided: writing to Drive, syncing with Sheets, connecting Reminders, and whether the Assistant may see Drive content, which stays part of D1.
Recording this decision does not change the review status of these pages: they remain a draft that no one has accepted.
