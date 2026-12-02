# Tracker linking and isolation browser tests

[Source: tracker.spec.ts](tracker.spec.ts) checks linking, ownership, the open day and named problems in Chromium against the simulated Drive and Sheets.

| Test | Criteria |
| --- | --- |
| A user with no tracker sees numbered steps (`list-style-type: decimal`), the address once and what sharing grants; linking a sheet without the LifeBuckets tab adds it with Open day in A1 | AC01, AC16 |
| A non-sheet link and four ownership failures are refused with their message, and the page still names the address once; nothing is written and the other user's sheet is never read | AC01, AC10, AC16 |
| Copy, with clipboard access granted, is at least 32 px high with 14 px text, reads "Copied", and puts the address on the clipboard | AC16 |
| `owner` sees O (from the email) and `other` sees Z (from "Zoë Example"); neither page's HTML holds an email | AC17 |
| "Assistant ↗" shows for `owner`, and hides when the answer says no, on the trusted offline copy while online, and offline; it returns online | AC18 |
| An unverified email cannot use a tracker and causes no Google call | AC01, AC09 |
| Two users see only their own tracker; one cannot link the other's; no request from one reaches the other's sheet | AC10 |
| In Kiritimati (UTC+14) the local date opens and is stored; two days later, and on a second browser, the same day shows; after Close day in that browser, a square change in the first is refused with no write | AC06 |
| An unshared tracker ends the link and shows the link form, with no rows | AC12 |
| A changed header, a lost Daily tab and an unreadable open day are named, with no rows and no write | AC12 |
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
