# Tracker linking and isolation browser tests

[Source: tracker.spec.ts](tracker.spec.ts) checks linking, ownership, the open day and named problems in Chromium against the simulated Drive and Sheets. `toPlan` reaches Plan's overview through Open today, Awareness, Feel and Start planning; `lifeTree` opens the tree view with Life open, and `mindFocus` A1's workspace with its Current Focus; `loaded` waits for any daily-cycle screen.

| Test | Criteria |
| --- | --- |
| A member linked before folders whose link is gone (SPRINT-012 leaves pasting a link to them alone) sees numbered steps (`list-style-type: decimal`), the address once and what sharing grants; linking a sheet without the LifeBuckets tab adds it with the thirteen labels and revision 0, and opens no day | S006-AC01, AC16; S010-AC01, AC20 |
| A non-sheet link and four ownership failures are refused with their message, and the page still names the address once; nothing is written and the other user's sheet is never read | AC01, AC10, AC16 |
| Copy, with clipboard access granted, is at least 32 px high with 14 px text, reads "Copied", and puts the address on the clipboard | AC16 |
| `owner` sees O (from the email) and `other` sees Z (from "Zoë Example"); neither page's HTML holds an email | AC17 |
| The command bar (the round microphone until SPRINT-014) and the menu's "Assistant, full page" show for `owner` and hide when the answer says no; the bar also hides on the trusted offline copy while online, and offline, and returns online | AC18; S010-AC31; S014-AC01 |
| An unverified email cannot use a tracker and causes no Google call | AC01, AC09 |
| Two users see only their own tracker; one cannot link the other's; no request from one reaches the other's sheet | AC10 |
| In Kiritimati (UTC+14), Open today opens and stores the local date; in Toronto the same day shows at the same phase, labelled Planned ahead; after Close day there, a queued tap in the first browser is refused, writes nothing, and it shows Closed | S010-AC01, AC02, AC04, AC10 |
| An unshared tracker ends the link and shows the link form, with no rows | S006-AC12 |
| A changed header, a lost Daily tab, an unreadable open day and an unreadable phase (`bad_cycle`) are named, with no rows and no write | S006-AC12, S009-AC12 |
| A lost LifeBuckets tab asks for the link again, which restores the tab | AC12 |
| No API answer carries the canary token, and an untrusted device keeps no canary row | AC11 |

```mermaid
flowchart LR
    a["Account owner"] --> s1["sim-owner sheet"]
    b["Account other"] --> s2["sim-other sheet"]
    b -. "link refused" .-> s1
```

*Figure: Both sheets are shared with the same simulated service account; only the stored link and the owner check keep the users apart.*

The refusal test stays within five link attempts, the server's limit. Run with `npm run test:e2e`.

Since SPRINT-012 the linking tests run as members linked before folders (`resetLinks({folder:false})`, and `migratedWithoutLink('fresh')` for a member with no link), the only members offered Link your tracker or Link a different tracker. The avatar test opens the Account menu's Sign out, and an unverified email reads "Sign in with your Google account to use LifeBuckets."
