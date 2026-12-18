# The command bar

[Source: CommandBar.tsx](CommandBar.tsx) is the bar at the foot of every action bar. SPRINT-014 built it ([page 55](../../../docs/asfg/07-planning/55-sprint-014-voice-commands.md)), and it replaced the round microphone. SPRINT-015 made it work any control in 08's [voice catalog](../../../docs/asfg/08-low-level-design/voice/README.md) through one generic path ([page 56](../../../docs/asfg/07-planning/56-sprint-015-voice-for-every-control.md), S015-AC02). Users who have the assistant see it while online; others, local mode and offline see none (S014-AC01).

```mermaid
flowchart TD
    w["Words, said or typed"] --> y{"Is a yes waiting?"}
    y -->|"yes from the list"| p["Press what waited,<br/>if still shown"]
    y -->|"no from the list"| c["Cancelled.<br/>Nothing else changed."]
    y -->|"other words, or nothing waiting"| s["POST /api/chatkit/command:<br/>words, screen, controls shown"]
    s --> k{"Steps checked again<br/>against what is shown"}
    k -->|"one fails"| r["Refused on the line,<br/>nothing runs"]
    k --> run["Each step lit, then worked as a tap"]
    run --> m{"Last step moves the day?"}
    m -->|yes| ask["Say yes to start planning."]
    m -->|no| line["Line: words · what changed · Undo"]
```

*Figure: one command. The yes is matched on the page, never by the model.*

| Part | Behaviour |
| --- | --- |
| Bar | A rounded field, "Tell LifeBuckets…", with "Speak to LifeBuckets" (🎙) on its right, or "Send" (↑) once words are typed. Enter sends. While it is in use, and so before the first send, it shows C10's notice, in the words Pablo chose on 17 December: "Your information stays in your Google Drive and this browser; LifeBuckets' servers keep only your account and links to your files, never what's in them. Your words and this screen go to OpenAI to answer; it may keep them up to 30 days for abuse checks. It acts only when you ask, and asks before moving your day." |
| Voice | [Dictation](DictationField.md) with `continuous: false`: the browser's recognition ends when the user stops speaking, and the words go at once. With a recording instead, they go when its text comes back. "Stop listening" ends it early. |
| The yes (R3, C3) | A yes from the phrase table's short list ("yes", "okay", "go ahead", …), said or typed, presses what waits on this screen. A no from its list cancels it: "“no” · Start planning cancelled. Nothing else changed." Any other words cancel it too and go on as a command of their own, whose line starts "Start planning cancelled". A yes with nothing waiting, including after a screen change, does nothing: "Nothing is waiting for a yes. Nothing changed." No yes is ever sent to the model. |
| Sending | [`command`](../../data/assistant.md) with what a question would send about this screen (`voice.about`) and `screenControls`, the controls shown and enabled ([controls.ts](controls.md)). Then "Working on it…". If the screen changed while waiting, nothing runs: "The screen changed, so nothing was done." |
| No step | The server's own refusal (`refused`) goes on the line, such as "You can't do that on this screen. Nothing changed." (R2). Any other answer opens in the [assistant's sheet](AssistantBar.md) (S014-AC05). |
| Checks first | `checkSteps` checks every step against the controls shown now, before any runs (R2, R4, C3, C7). One failure runs none and says why on the line. |
| Running | Each target lights up (`voice-target`) for 600 ms, then is worked as a tap. A mark goes through `actions.setColor` with the color it showed, the palette's queue. A measure or the note is set through its registered setter: the note adds on a new line, replaces, or clears (Q3). A choice presses its option (`data-option`), and Undo presses the option chosen before. Do's Done is undone by putting its square's earlier color back. A button is clicked, but a toggle (`aria-expanded`) only toward the words: "open Life" leaves an open group open and says so. `frame.go:{screen}` opens the menu and presses that entry, so a screen of today's phase is a step and any other a view; the day never moves. If the entry isn't there, the menu closes: "{Screen} isn't in the menu here. Nothing changed." (D5). |
| Moving the day | A last step that moves the day, or that the registry `asks` for (Discard), doesn't run. A bar button's `ask` fills the question's `{…}`, so Close day's yes names the day: the steps before it apply at once, each with Undo, and the line ends "Say yes to start planning." (C5), or the table's words with the control's label, such as "Say yes to move the day back to Opening.". On the yes, the button is pressed if this screen still shows it and lets you use it. After the yes, the bar waits for the move, up to five seconds with nothing busy, since Close day saves first. Once the move has answered, the line reads "“yes” · Start planning pressed", or "… didn't go through. Nothing changed." A move to or from no open day counts (Open today, Undo opening), and so does a press that only shows another screen. A move forward gets Undo: Open today's Undo asks "Say yes to undo opening." and sends `cancel`. A move one phase back gets Undo too, which asks "Say yes to move the day forward to {screen}." and sends `next`, with the check-in the tracker holds when it leaves Feel. A jump back over several phases, Undo opening, or Close day (final) has none. |
| Line | What was heard and what changed, in order (R5, C7), such as "“energy 4, note: slept well” · Energy 4 of 10 · Note added: “slept well”", with Undo. The line stays while the next command works ("Working on it…" has its own class), so "undo" can press its Undo (`frame.undo`, which writes its own line). There is no Undo where the registry says none: the menu, which covers the bar and has its own ✕, and Sync now. |
| Undo | Each change back, newest first, expecting what the command set; one that changed since is left alone: "Couldn't undo {name}: it changed." A value goes back through its setter. A panel goes back by pressing the same control again (the sync chip, the avatar) or the one the registry names (`frame.sync-close` reopens with `frame.sync`). Then the screen, its Return chain and the menu return as they were. A day the command moved asks first, "Say yes to move the day back to Feel.", then sends `back` to the phase it left and lands on the screen you were on (R5). The check-in stays saved. |

The line and the waiting yes live in the cycle (`voice.result`, `voice.pending`), so they outlive the screen a step changes; the bar itself is drawn again by each screen's action bar. Tests: [voice-commands.spec](../../../e2e/daily-cycle/voice-commands.spec.md), [voice.test](voice.test.md), and GS-26 in [help.spec](../../../e2e/chatkit/help.spec.md).
