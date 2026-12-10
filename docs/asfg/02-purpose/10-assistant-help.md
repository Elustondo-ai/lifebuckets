# The Assistant's read-only help in GUI v2.1

This page records Pablo's decision of 10 December 2026 on what the Assistant's help may see, as 08 relayed it to Purpose, and what that changes in the purpose.
Like the other Purpose pages, it is a draft that no one has accepted. D1 to D5 are Purpose's decisions on [page 03](03-acceptance-questions.md).

```mermaid
flowchart LR
    q["The owner asks, from<br/>the round microphone"] --> s["The server reads<br/>what the screen shows"]
    s --> o["OpenAI answers,<br/>with storing off"]
    o --> a["The answer, in the help<br/>sheet; nothing kept"]
    x["Drive content and other<br/>users' data: never sent"]
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef no fill:#f3f4f6,stroke:#6b7280,stroke-dasharray:6 4,color:#1f2937
    class q,s,o,a ok
    class x no
```

*Figure: One question, one answer. The help sends the screen's data only when the owner asks, and changes nothing in the tracker.*

## The decision

- **Choice 7 of GUI v2.1** puts the Assistant in a bottom bar behind the round microphone: "read-only help now, actions later".
- **What the help may see.** Pablo chose "Whole screen" over "No screen data" and "Rows, not check-in", in the team coordinator's chat ([08's decisions](../08-low-level-design/gui-specs/v2/06-decisions.md), choice 7, `4353f71e7064`, uncommitted). So what the current screen shows, such as tracker rows and, on Feel, the check-in answers, may go to the Assistant and its model provider, OpenAI. Nothing is kept after the help sheet closes.
- **What it reverses, for v2.1:** page 07's "Tracker data never reaches the Assistant or its model provider", and page 09's rule that check-in answers never reach it. A1, on Drive content, is unaffected, because Drive content is not on these screens.

## The terms the purpose now holds

These come from choice 7 and 05's [assistant route](../05-high-level-design-and-architecture/23-v2.1-assistant-route.md) (`0140e62bdcae`, uncommitted).
- **Read-only.** The help answers in text. It never moves a phase, changes a color or writes the tracker.
- **Only when asked.** The screen's data goes only with a question the owner sends; nothing is sent in the background.
- **Owner only.** As today, the round microphone shows only to users the server allows, and no other user's data is ever sent.
- **Kept nowhere.** Each answer stands alone, OpenAI is called with storing off, LifeBuckets keeps nothing after the sheet closes, and logs carry codes, never the question or the answer. Purpose has not checked what OpenAI itself retains under its terms.

## What changes in the purpose

- **D1 is decided in part.** The Assistant belongs in the product as the owner's read-only help on the current screen, on the terms above. Its actions, its cards and what it is for beyond this help stay open, and that open part still keeps the purpose from being ready for acceptance.
- **The AI-automation non-goal holds**, because read-only help automates nothing. Actions would reopen it.
- **Personal still holds:** no other user sees a map or a check-in, and OpenAI receives them only to answer the owner.
- **05's route** (page 23) was updated the same day for the whole screen, including the check-in on Feel.
- **For 04:** for v2.1, the "never to the Assistant" parts of S006-AC11 and S009-AC16 become these terms. A criterion should show that nothing is sent without a question and nothing is kept.
- **A notice** that the screen goes to OpenAI is proposed by 08 for the help sheet, in GUI Specs' brief.
