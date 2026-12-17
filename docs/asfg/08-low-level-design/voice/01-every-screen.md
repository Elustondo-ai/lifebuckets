# Voice on every screen: moving around, marks, sync and account

These controls are on every daily-cycle screen and view, or wherever a row's marks are buttons. The first rows are SPRINT-014's four commands, unchanged in what they do ([07 page 55](../../07-planning/55-sprint-014-voice-commands.md)). The rest extend them to every other control in the frame. The rules R1 to R6 are on the [catalog's first page](README.md).

![The menu, a mockup: the groups Opening, Plan, Do · Close and Exploration, with the current screen marked.](../gui-specs/v2/images/11-menu.png)

*Figure 1: the menu, which "go to a screen" works through. This is a GUI v2.1 mockup, not a screenshot. Today's menu also has "Assistant, full page ↗" for assistant users.*

## SPRINT-014's four commands

| What you can say | What it does | Moves the day | Undo |
| --- | --- | --- | --- |
| "go to Plan", "show me Do", "open the tree" | `frame.go:{screen}` works the menu entry. A screen of today's phase opens as a step, and any other screen opens as a view with Return. With no day open, the day's screens are refused. | no | The screen you were on, with its Return chain |
| "open the menu", "close the menu" | `frame.menu` opens or closes ☰ | no | The menu as it was |
| "continue", "next", "go on" | `frame.next` works the bar's forward button. When that button moves the day, such as Start planning, the screen's own row applies and asks first. | no, unless that button does | The screen you were on |
| "mark Health red", "make Mind's condition green" | `square:{itemId}` or `circle:{itemId}` sets blue, green, white, yellow or red, as the palette does. It sets the square unless the words name the circle or condition (C3). It works only where that mark is a button. | no | The earlier color |

## Everything else in the frame

| What you can say | What it does | Moves the day | Undo |
| --- | --- | --- | --- |
| "go back", "previous" | `frame.back` works the bar's back button. When that button moves the day, such as "‹ Back to Feel", it asks first. | no, unless that button does | The screen you were on |
| "return", "take me back to where I was" | `frame.return` works "‹ Return to {origin}" in a view, from the bar or the header | no | The view |
| "move the day back to Plan", "back to Opening" | `frame.group:{phase}` works an earlier group in the steps bar, which sends `back` and lands on that phase's first step. It asks first and is disabled offline. | **yes**, asks first | The day back in the phase it left (asks first) |
| "review and close Dec 5", "close the old day" | `frame.review-old-day` works the notice link "Review and close" while an older day is still open. It sends `review` and lands on Close. It asks first. | **yes**, asks first | The day back in its earlier phase (asks first) |
| "undo", "undo that" | `frame.undo` works the result line's Undo | as what it undoes | none |
| "sync now", "send my changes" | `frame.sync-now` works "Sync now", in the sync panel or the Paused banner | no | none |
| "what's waiting?", "show sync" | `frame.sync` opens the sync chip's panel; `frame.sync-close` closes it | no | The panel as it was |
| "open my account" | `frame.account` opens the Account panel | no | The panel closed |
| "sign out", "disconnect Google", "close my account" | **Tap only**, `frame.sign-out`, `frame.disconnect` and `frame.close-account`: decided by Pablo on 17 December ([page 07](07-differences-and-questions.md), Q4) | – | – |
| "show the full assistant" | **Tap only**, `frame.assistant-page`, because it opens a new tab (R6) | – | – |
| "sign in again", "reconnect Google", "connect Google Drive" | **Tap only**, `frame.sign-in-again`, `frame.reconnect` and `frame.connect-drive`, because they open Google's window (R6) | – | – |

A question, rather than a command, is answered as it is today, and nothing changes ("what does red mean?"). The field microphone, "Dictate into {field}", stays a tap. Voice already writes into fields through each screen's rows.
