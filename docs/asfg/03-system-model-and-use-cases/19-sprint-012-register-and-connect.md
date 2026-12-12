# SPRINT-012 use cases: register, start locally, connect a folder

Someone new should be able to register and use LifeBuckets at once in their browser, then save it to their own Google Drive when they are ready. These four use cases say what each user does and sees, for Pablo and the stages writing SPRINT-012's documents. [Page 20](20-sprint-012-close-and-leave.md) covers closing the day, closing the account and disconnecting Google, and [SC-11](21-scenario-walkthrough-one-identity.md) walks through all of it.
**Status.** Proposed by ASFG-03 on 11 December 2026, revised on 12 December for that day's decisions; nothing is built. Sources: Pablo's brief, the Google Doc "04-F4-LifeBuckets-Claude-Planning-Prompt-2026-12-11", R1 and R2; his decisions on Planning's [page 40](../07-planning/40-sprint-012-decisions-and-scope.md) (`02fed7fde0e1`); 05's pages [26](../05-high-level-design-and-architecture/26-sprint-012-connecting-a-folder.md) (`8d40bf627760`) and [30](../05-high-level-design-and-architecture/30-sprint-012-root-boundary-and-risk.md) (`da8da2b81714`); 08's GUI pages [26](../08-low-level-design/gui-specs/26-register-and-log-in.md) to [28](../08-low-level-design/gui-specs/28-connect-a-folder.md); and 04's [criteria](../04-benchmarks-and-eval-strategy/20-sprint-012-criteria.md) (`149d089582f9`).

![Concept mockup of two phone screens. Left: after Log in with a Google account that has no membership, a red card says no LifeBuckets account exists for this Google account and that signing in with Google alone creates no account, with a Register button. Right: a local-mode New day under a persistent amber notice that the work is saved only in this browser, with Connect Google Drive, Open today, starter buckets and an assistant bar that says it is unavailable in local mode.](images/sprint-012-start-mockup.svg)

*Concept mockup drawn by 03 for these use cases; not the app and not 08's specification, whose pages 26 to 28 hold the real screens.*

```mermaid
stateDiagram-v2
    accTitle: A user's membership and where their tracker lives
    accDescr: An unknown user registers and starts locally. An allowlisted user connects a folder and moves everything to Drive. A user linked before SPRINT-012 connects a folder at their next Close day. Disconnect Google, or Google ending the grant, pauses Drive until Reconnect. Closing the account returns to unknown.
    [*] --> Unknown
    Unknown --> Local: Register, then start locally
    Local --> Connected: Connect a folder, if allowlisted
    Linked --> Connected: folder step at the next Close day
    Connected --> NeedsApproval: Disconnect Google, or the grant ends
    NeedsApproval --> Connected: Reconnect, same folder and tracker
    Local --> Unknown: Close account, browser copy deleted after a download
    Connected --> Unknown: Close account, Drive files kept
```

*Figure: Where a user's tracker lives. "Linked" is a tracker shared with LifeBuckets before SPRINT-012 ([UC-11](16-tracker-sheet-life-map.md)). Log in moves no state; it only resumes one. Sign out moves none either.*

## UC-17 Register

- **Goal:** become a LifeBuckets member with a Google identity, and start at once.
- **Flow:** the first screen offers Register and Log in. Register signs in with Google and creates one membership, a new registration generation, then opens the starter buckets in this browser (UC-19). Anyone may register and use local mode (Pablo, 12 December: "Anyone locally"). Registering needs a connection.
- **Exceptions:** an existing member who chooses Register is offered Log in, and their tracker, history and open day stay as they are. Repeated taps create one registration, and cancelling at Google creates nothing.

## UC-18 Log in, including as an unknown user

- **Goal:** come back to one's own LifeBuckets.
- **Flow:** Log in signs in with Google and resumes. A connected or linked user opens their tracker, and a local user opens their tracker in this browser after a reload. If Google's approval has ended, "Drive needs approval" says so, and Reconnect resumes the recorded folder and tracker with nothing lost.
- **An unknown user** sees "No LifeBuckets account exists for this Google account." and Register. A Google sign-in alone creates no membership and no data. A closed account is unknown in the same way.
- **A local copy missing**, because this is another browser or this one was cleared: the page says the tracker is kept only in the browser where it was started, and asks the user to connect Google Drive from that browser. No new local tracker is offered, and the starter never replaces it (Pablo, 11 December: "Explain only"). If the original browser's data is gone, Close account and Register again are the only fresh start (S012-AC02).

## UC-19 Start locally

- **Goal:** use LifeBuckets at once, without setting up Drive.
- **Flow:** working A to G buckets come from a starter, a sanitized example until Pablo supplies his template, and can be edited in this browser. The whole day works locally: open, check in, plan, mark and close ([UC-21](20-sprint-012-close-and-leave.md)). A notice stays visible: "Saved only in this browser. Clearing browser data or losing this device can erase your work. Connect Google Drive to save your tracker there."
- **Rules:** local work and each closed day's snapshot always stay in this browser, on a shared device too and after signing out (D4), until the account is closed: then they are deleted, after a download is offered (D7, refined). Two accounts on one browser stay apart. The Assistant says it is unavailable and makes no call (D8). If the browser runs out of storage or loses it, the app says so and never starts again from the starter on its own.

## UC-20 Connect a folder

- **Goal:** keep the tracker in one's own Google Drive.
- **Flow:** Connect Google Drive is its own step after Log in, open only to allowlisted accounts. Before anything moves, the page says that Google's permission covers the whole Drive while LifeBuckets works only inside the folder chosen, files added later included, and who can see that folder. It also warns that Google will show an "unverified app" screen, which is expected for now. Google's consent opens in a pop-up from LifeBuckets' server, and the user then picks the folder, their LifeBuckets root in My Drive, in LifeBuckets' own folder list; no Google Picker is used (Pablo, 12 December).
- **Setup:** LifeBuckets checks the identity and write access and looks inside the folder first. A tracker found there is offered: Use this tracker keeps its contents as they are, or Create a new tracker from this browser makes one beside it; a History folder there is reused, and nothing found is overwritten. Otherwise it creates the working Sheet and a History subfolder, copies the current tracker in, an open day included, and verifies it before switching storage. Each earlier local snapshot then goes into History as its own file, and stays in the browser too (D6, "Keep in browser too").
- **Inside the root:** LifeBuckets may find, read and add to files already there that it neither made nor was given, such as a ChatGPT document or a bucket README (S012-AC18). In SPRINT-012 this has no screen of its own. Nothing outside the root is found, read or changed, and nothing is deleted, trashed or re-shared.
- **Success:** the user opens the Sheet in Google Sheets and can read and edit it. After a relaunch the app shows the same file and open day, and another signed-in user cannot reach this workspace through LifeBuckets.
- **Exceptions:** an account not on the allowlist sees one calm line (`not_invited`), nothing is created, and its local work goes on. Consent from a different Google account is refused (`account_mismatch`). Cancelling changes nothing. An interrupted setup keeps the local work, and a retry reconciles partial files first; a retry after success creates no second Sheet or snapshot, and a partial upload stays visible and resumes. Shared drives are not offered.
