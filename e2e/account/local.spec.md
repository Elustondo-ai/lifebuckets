# Local mode

[Source: local.spec.ts](local.spec.ts) checks GUI page 27's local mode and the UI model's DC-34, DC-46 and DC-51 (page 21), for S012-AC02, AC07 and D8.

| Test | Shows |
| --- | --- |
| DC-34 and DC-46 | `fresh` registers and runs New day, Awareness, Feel, Plan, Do and Close with "Where your work is saved" on every screen and the chip "Saved in this browser". Close day says "Saved in this browser."; the membership records only the snapshot's day and count, and no simulated Sheet changes. |
| DC-34, offline | Register and Log in are disabled. |
| DC-51 | The owner, in local mode, taps the dimmed microphone and reads "The assistant works once your tracker is in Google Drive."; no question is sent. |

DC-37 and DC-38 (a missing or full browser store) are unit tests of the local store in `app/data/local-store.test.ts`, since the browser can't be made to lose or fill IndexedDB on demand here.
