# Do, Close, and what every screen shares

Do keeps the Sprint 009 checklist, and a bucket's name now opens its workspace. Close keeps its behavior, because Pablo has not reviewed it; it gains only the controls every screen shares. Every screen has three of them: the menu, the sync chip, and the assistant's round microphone at the end of the action bar.

**Status.** v2.1 proposal, 9 December 2026, updated on 10 December for Pablo's choices 3 and 7 ([decisions](06-decisions.md)). Not built.

<a href="images/12-assistant-voice.png"><img src="images/12-assistant-voice.png" width="640" alt="MOCKUP. Three phones show a voice request over A to G planning: listening with the words appearing, checking the words with Discard and Send, and the answer, which reads the screen and changes nothing. A fourth phone shows dictation into a reflection field with its own small microphone. A panel explains help now and actions later, the bottom placement, and that nothing is kept."></a>

*Figure: MOCKUP. Two microphones, two jobs: the round one asks the assistant; the small square one in a field types into that field.*

| Mockup | Screen | Confirmed by Pablo, or existing | Proposed | Open · Deferred |
| --- | --- | --- | --- | --- |
| <img src="images/10-do.png" width="110" alt="MOCKUP. Do: 1 of 12 done, A1 Mind done in blue, sub-buckets indented, names underlined."> | **10 Do** | **Existing, kept:** the checklist (PME slide 11) | Names open their workspace as a view; Return comes back to the same scroll | **Deferred:** time, priority and context views |
| <img src="images/19-close-shared.png" width="110" alt="MOCKUP. Close as GUI page 09 specifies it, beside a list of what is added."> | **Close** | **Existing, kept:** GUI page 09; not reviewed (slides 3, 20) | The menu, sync chip and round microphone replace today's Assistant link; nothing else changes | Close day waits for an empty queue |
| <img src="images/11-menu.png" width="110" alt="MOCKUP. The menu grouped as Opening, Plan, Do and Close, and Exploration."> | **11 Menu** | A global menu; keep the tree (slide 10) | Grouped like the steps bar; marks the current screen; a screen outside today's phase opens as a view | **Deferred:** Tasks, Calendar, History |
| <img src="images/13-sync-states.png" width="110" alt="MOCKUP. The sync chip's six labels and 05's defaults."> | **13 Sync chip** | Local first, batches, back off (slides 15, 16) | The UI model's five states: Saved, waiting, Syncing, Offline, Paused; "Retry in 42 s" is waiting with a retry due; no full-page error | **Confirmed by Pablo:** the queue, offline marks on a trusted device, and the chip; numbers proposed by 05 |

## The assistant

- **Asking** ([mockups 12A to 12C](images/12-assistant-voice.png)): tap the round microphone and a sheet opens over the screen with your words as you speak. Stop, check the words and fix any, then Send or Discard. The answer appears under your words. Close, or leave the screen, and it is gone; coming back starts fresh.
- **Help now, actions later.** The assistant reads the screen you are on and answers. Acting for you, such as coloring a square, is deferred; deferring actions doesn't defer help. It reads the whole screen, tracker rows and on Feel the check-in, and keeps nothing once the sheet closes (Pablo, 10 December).
- **Dictation** (12D) is not the assistant. The small square microphone inside a field types into that field, and the text is kept and saved with the field.
- **Placement, confirmed by Pablo on 10 December:** one bottom bar with the phase buttons and the round microphone (page 32, answer 8), rather than his original entry at the top of each screen.

## Saving and syncing

- **What stopped PME, verified by 11:** on 9 December, 15 color taps took 62 seconds. Each tap sent a write and then a read, so that made 30 requests. The next two got LifeBuckets' own "Too many requests", from our limit of 30 requests a minute per user. Google refused nothing that day.
- **Confirmed by Pablo on 10 December:** every tap is kept on the device at once and sent in batches, offline too on a trusted device. A batch is one request, however many taps it holds. The chip says where the changes are, and the full-page error goes.
- **Proposed by 05** ([page 21](../../../05-high-level-design-and-architecture/21-background-save-timing-and-retries.md)): a batch goes 2 s after the last tap, never later than 5 s after the oldest change, with at most 25 changes. Failures retry at 5, 10, 20, 40 and 80 s, then pause. After "too many requests" it waits 60 s, and Sync now waits too. After a full pause, Sync now starts again.
- **Decided by Pablo on 10 December:** queuing color marks reverses DCY-OFFLINE and DCY-REQUEST-ONLY ([decisions](06-decisions.md)). Phase events stay immediate and online.
