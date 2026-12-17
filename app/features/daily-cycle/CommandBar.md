# The command bar

[Source: CommandBar.tsx](CommandBar.tsx) is SPRINT-014's bar at the foot of every action bar ([page 55](../../../docs/asfg/07-planning/55-sprint-014-voice-commands.md)). It replaced the round microphone. Users who have the assistant see it while online; others, local mode and offline see none (S014-AC01).

| Part | Behaviour |
| --- | --- |
| Bar | A rounded field, "Tell LifeBuckets…", with "Speak to LifeBuckets" (🎙) on its right, or "Send" (↑) once words are typed. Enter sends. While it is in use it shows: "Your words and this screen go to OpenAI. It can change colors when you ask. Nothing is kept." |
| Voice | [Dictation](DictationField.md) with `continuous: false`: the browser's recognition ends when the user stops speaking, and the words go at once. With a recording instead, they go when its text comes back. "Stop listening" ends it early. |
| Sending | [`command`](../../data/assistant.md) with what a question would send about this screen (`voice.about`), then "Working on it…". If the screen changed while waiting, nothing runs: "The screen changed, so nothing was done." |
| No step | The answer opens in the [assistant's sheet](AssistantBar.md), as the round microphone's did (S014-AC05). |
| Checks first | Every step is checked before any runs (C8). `open` needs an open day; `next` needs the action bar's forward button, enabled and outlined (a step), since a dark one moves the day and stays a tap: "“{label}” moves your day, so tap it yourself."; `color` needs the row's own circle or square button on this screen, enabled, while marks are editable (`markButton`: inside `[data-code]`, or by its accessible name). One failure runs none: "You can't change {row}'s {mark} on this screen. Nothing changed." (S014-AC04). |
| Running | Each target lights up (`voice-target`) for 600 ms, then is pressed. `menu` opens the menu. `open` opens the menu and presses that item, so a screen of today's phase is a step and any other a view with Return, and the day never moves (C5). `next` presses the forward button, such as "Continue: Feel". `color` calls `actions.setColor` with the color the button showed, through the same queue as a tap. |
| Line | What was heard and what changed (C7), such as "“mark Mind red” · Mind's square is now red", with Undo. A command that only opened the menu gets no Undo: the menu covers the bar, and its own ✕ closes it. |
| Undo | Each color back, newest first, expecting the color the command set; one that changed since is left alone: "Couldn't undo {row}: it changed." Then the screen, its Return chain and the menu as they were (`voice.restore`), and "Undone." (C6, S014-AC03). |

The line lives in the cycle (`voice.result`), so it outlives the screen a step changes; the bar itself is drawn again by each screen's action bar. Tests: [voice-commands.spec](../../../e2e/daily-cycle/voice-commands.spec.md), and GS-26 in [help.spec](../../../e2e/chatkit/help.spec.md).
