# Evidence kept from Sprints 003 and 004

These screenshots show the category matrix (Sprint 003) and the first Assistant (Sprint 004) as they looked in September 2026. The Sprint 003 images come from a folder the browser tests rewrite on every run, so these copies freeze the state the old reports describe.
Each file is an exact copy taken at commit `5737a9b`. Copies of the Sprint 003 320 px images and the Sprint 004 live phone capture are kept by other stages ([`09-build-and-test-cycle/images/`](../09-build-and-test-cycle/README.md), [`08-low-level-design/images/`](../08-low-level-design/README.md)).

![Sprint 003 boundary test at 1440 pixels on the gray theme. Four synthetic categories with long labels: A has no luckets, B has one pair of marks, C a full row of ten pairs, and D the text "More than 10 luckets · expand to view all".](evidence/sprint-003/boundaries-1440.png)

*Sprint 003, matrix boundary cases with zero, one, ten and eleven luckets on synthetic data. Copied from `docs/09-build-and-test/sprint-003-evidence/boundaries-1440.png`.*

![Sprint 003 life map reopened offline. Category C Work is expanded with blank condition circles followed by action squares, then the code and name. The collapsed categories show blank matrices. The footer reads "Offline · previously loaded data".](evidence/sprint-003/offline-restart.png)

*Sprint 003, offline reopen on a trusted device, synthetic account with no colors. The lucket row order is now circle, square, code, name. Copied from `docs/09-build-and-test/sprint-003-evidence/offline-restart.png`.*

![Sprint 004 Assistant on a phone with the simulated provider. The sample exchange is "How are you?" and a simulated reply. The composer has no microphone yet, and the footer note reads "Chats are temporary. Refreshing starts a new conversation."](evidence/sprint-004/assistant-phone-chat.png)

*Sprint 004, local Assistant before hosting and dictation; the footer wording changed before release. Copied from `docs/09-engineering/sprint-004/assistant-phone-chat.png`.*

## The rest of the set

| File in [`evidence/`](evidence/) | What it shows |
| --- | --- |
| `sprint-003/expanded-1440.png` | Desktop map with categories expanded under the new matrix design |
| `sprint-003/palette-320.png` | The five-color palette open at 320 px |
| `sprint-004/assistant-phone-welcome.png` | Phone welcome state with "Say hello", simulated provider |
| `sprint-004/assistant-desktop-chat.png` | Desktop conversation, simulated provider |
| `sprint-004/hosted-recovery-1440.png` | Desktop welcome after an expired chat was recovered with New chat, from the hosted-recovery check against a simulated backend |

The old Sprint 004 report links only the two hosted-recovery images. The three other Sprint 004 images are linked nowhere in the old tree, and they are not written by any current test.

## Limits

These are single captured states on synthetic data, not proof that the behavior works today. The current tests write Sprint 004–005 screenshots to other files.
Sources: `docs/09-build-and-test/sprint-003-validation.md` and `docs/09-engineering/sprint-004/hosted-validation.md` at commit `5737a9b`.
