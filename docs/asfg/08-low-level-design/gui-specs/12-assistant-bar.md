# The Assistant bar: type or speak on every screen (deferred)

Some LifeBuckets users, Pablo first, would rather talk to the Assistant than tap through screens. So every screen carries a thin bar at the bottom, under Back and Next, with a text field and a microphone, like a chat app's input. The user can say or type something at any moment without leaving the day. The full Assistant page stays, behind the "Assistant ↗" link, for a longer chat.

**Status.** Deferred to a later sprint. Pablo decided the bar on 8 December 2026 ([GQ-11](11-open-questions.md)), then on 9 December decided that it and the Assistant's cards wait (07's D2, [page 24](../../07-planning/24-daily-cycle-sprint-proposal.md)). This sprint's screens use their "No Assistant" state and do not show the bar. The details below are kept for that later sprint; nothing is reviewed or built. How speech becomes text, and how the bar reaches the Assistant, are for 05.

<a href="images/12-assistant-bar.png"><img src="images/12-assistant-bar.png" width="320" alt="MOCKUP. Five states of a rounded bar under Back and Next: ready, with the placeholder Ask or tell the Assistant… and a blue round mic button; typing, with a dark send arrow; listening, with a live transcript and a red stop button; a reply card over the screen with Open full chat ↗ and Close; and offline, greyed with The Assistant needs a connection, plus a note for a blocked microphone."></a>

*Figure: MOCKUP, not the live app. Static HTML at 390 px, rendered in Chrome on 8 December 2026. The messages are invented. This sprint's screen mockups do not show the bar.*

## Elements

| # | Element | Exact text | Accessible name | Behaviour |
| --- | --- | --- | --- | --- |
| 1 | Text field, one line growing to four | Placeholder: Ask or tell the Assistant… | Label "Message the Assistant" | Enter sends; Shift+Enter adds a line |
| 2 | Mic button, round, blue, 44 × 44 px | (icon) | "Speak to the Assistant" | Always at the bottom right, in thumb reach. A tap starts listening |
| 3 | Send button, replaces the mic while the field has text | ↑ | "Send" | Sends the text; the mic comes back when the field is empty |
| 4 | Listening | Listening… then the words as they are heard | Mic button "Stop listening", `aria-pressed="true"` | Red stop button. A tap, or a pause, ends it and sends the words |
| 5 | Reply card, over the screen | Your words, the reply, Open full chat ↗, Close | Dialog "Assistant reply" | Pablo's choice, 8 December ([GQ-16](11-open-questions.md)). The screen under it keeps its place. Close or Esc hides it; Open full chat goes to the Assistant page |
| 6 | Offline | The Assistant needs a connection. | The same | Field and mic disabled |
| 7 | Microphone blocked | Allow the microphone in your browser settings, or type instead. | `role="status"` | The field still works |

## Placement

- The bar is the last row of the sticky bottom area, under the [action bar](01-navigation.md), with 10 px between them and the safe-area inset below. Together they take about 140 px at 390 px.
- While the on-screen keyboard is open, the bar sits on top of it.
- It shows on every screen, for users who have the Assistant: today the owner, online ([page 27](../27-sprint-006-screen-fixes.md)). Other users see no bar.
- For now the Assistant only answers: speaking never taps Next or changes a color (Pablo, 8 December, [GQ-17](11-open-questions.md)).

## States

| State | What changes |
| --- | --- |
| Sending | The send button spins; the field keeps the text until the Assistant answers |
| Not sent | "Not sent. Try again." above the bar; the text stays |
| No speech support | The browser can't turn speech into text: the mic is hidden, the field stays |
| Reply loading | The reply card shows the user's words and placeholder bars |
