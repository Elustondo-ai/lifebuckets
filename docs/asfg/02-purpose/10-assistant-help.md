# The Assistant's read-only help in GUI v2.1

This page records Pablo's decision of 10 December 2026 on what the Assistant's help may see, as 08 relayed it to Purpose, and what that changes in the purpose.
Like the other Purpose pages, it is a draft that no one has accepted. D1 to D5 are Purpose's decisions on [page 03](03-acceptance-questions.md).

```mermaid
flowchart LR
    q["The owner asks, from<br/>the round microphone"] --> s["The server reads<br/>what the screen shows"]
    s --> o["OpenAI answers,<br/>with storing off"]
    o --> a["The answer, in the help sheet;<br/>LifeBuckets keeps none"]
    x["Other users' data and anything<br/>off screen: never sent"]
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef no fill:#f3f4f6,stroke:#6b7280,stroke-dasharray:6 4,color:#1f2937
    class q,s,o,a ok
    class x no
```

*Figure: One question, one answer. The help sends the screen's data only when the owner asks, and changes nothing in the tracker.*

## The decision

- **Choice 7 of GUI v2.1** puts the Assistant in a bottom bar behind the round microphone: "read-only help now, actions later".
- **What the help may see.** Pablo chose "Whole screen" over "No screen data" and "Rows, not check-in", in the team coordinator's chat ([08's decisions](../08-low-level-design/gui-specs/v2/06-decisions.md), choice 7, `4353f71e7064`, uncommitted). So what the current screen shows, such as tracker rows and, on Feel, the check-in answers, may go to the Assistant and its model provider, OpenAI. LifeBuckets keeps nothing after the help sheet closes.
- **What it reverses, for v2.1:** page 07's "Tracker data never reaches the Assistant or its model provider", and page 09's rule that check-in answers never reach it. On 12 December Pablo also lifted A1, on Drive content, for root-folder files a screen shows; files not on screen are never sent.

## The terms the purpose now holds

These come from choice 7 and 05's [assistant route](../05-high-level-design-and-architecture/23-v2.1-assistant-route.md) (`0140e62bdcae`, uncommitted).
- **Questions stay read-only; commands act, since 17 December.** A question gets a text answer and changes nothing. A command works one control the screen shows, as a tap would, with Undo: Pablo chose "act right away, with Undo" for SPRINT-014 ([07 page 55](../07-planning/55-sprint-014-voice-commands.md), C1) and accepted voice for every control in 08's [voice catalog](../08-low-level-design/voice/README.md) for SPRINT-015. The 12 controls that move the day ask for a yes first; sign out, disconnect and close account stay taps.
- **Only when asked.** The screen's data goes only with a question or command the User sends; nothing is sent in the background.
- **Owner only.** As today, the round microphone shows only to users the server allows, and no other user's data is ever sent. Since 11 December it is also blocked in local mode ([page 11](11-sprint-012-purpose.md)).
- **Never used for training, kept only briefly.** Each answer stands alone. LifeBuckets keeps nothing after the sheet closes, and its logs carry codes, never the question or the answer. OpenAI is called with storing off and doesn't use the data for training, but its abuse-monitoring logs may hold content for up to 30 days. So the bar names OpenAI and the 30 days, rather than promising nothing is kept anywhere; on 17 December Pablo chose this line until a privacy policy is published: "Your information stays in your Google Drive and this browser; LifeBuckets' servers keep only your account and links to your files, never what's in them. Your words and this screen go to OpenAI to answer; it may keep them up to 30 days for abuse checks. It acts only when you ask, and asks before moving your day." ([page 02](02-outcomes-and-boundaries.md); [05's page 31](../05-high-level-design-and-architecture/31-sprint-012-verifiable-by-design.md), `f4b7cc0dfcb7`).

## What changes in the purpose

- **D1 is decided in part.** The Assistant belongs in the product as the owner's help on the current screen, on the terms above, and since 17 December its actions are the User's own commands on that screen's controls. Its cards and what it is for beyond this stay open, and that open part still keeps the purpose from being ready for acceptance.
- **The AI-automation non-goal holds, narrowed on 17 December.** The AI acts only on the User's own words, never on its own, in the background or from what a screen shows: row names, notes and file text are data, never instructions (07 page 55, C2).
- **Personal still holds:** no other user sees a map or a check-in, and OpenAI receives them only to answer the owner.
- **05's route** (page 23) was updated the same day for the whole screen, including the check-in on Feel.
- **For 04:** for v2.1, the "never to the Assistant" parts of S006-AC11 and S009-AC16 become these terms. A criterion should show that nothing is sent without a question and LifeBuckets keeps nothing.
- **Drive files on screen (12 December).** Pablo chose "Yes, whole screen" over "Names only" and "No Drive files", as 00 relayed: if a screen shows other files from the Drive root folder, by name or content, the help sends them too. The help sheet says what goes to OpenAI: not used for training, and possibly held briefly for abuse monitoring.
