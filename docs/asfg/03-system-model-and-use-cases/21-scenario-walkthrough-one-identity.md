# SC-11 One disposable identity, from Register to Register again

This is the acceptance walkthrough in Pablo's brief of 11 December 2026: "Use one disposable Google identity throughout. Make a local plan, connect Drive, close the day, open its copy in Google Sheets, unregister and register again. Show that the old copy survives each step." It strings SPRINT-012's use cases into one journey a reviewer can repeat on dev.
Illustrates [UC-17 to UC-20](19-sprint-012-register-and-connect.md), [UC-21 to UC-23](20-sprint-012-close-and-leave.md) and [UC-16](02-use-cases.md). **Status:** proposed by ASFG-03 on 11 December 2026, revised on 12 December to follow 04's [S012-AC16](../04-benchmarks-and-eval-strategy/20-sprint-012-criteria.md) (`149d089582f9`), Pablo's live test on dev, which replaced the separate Drive proof. Nothing is built, and no one has run it.

| Start and local mode | Connect and close |
| --- | --- |
| <img src="images/sprint-012-start-mockup.svg" width="280" alt="Concept mockup: an unknown account offered Register, and a local-mode New day under the Saved only in this browser notice"> | <img src="images/sprint-012-connect-close-mockup.svg" width="280" alt="Concept mockup: connecting a folder with earlier days uploading, and Closed naming the day's copy with Open in Google Sheets"> |

*Figure: 03's concept mockups for the steps below; not the app and not 08's specification.*

## Setting

- **Actors:** one disposable Google identity on dev's allowlist, never Pablo's own; a reviewer; Google Drive and Sheets; the LifeBuckets dev site.
- **Preconditions:** a fresh browser, marked trusted at sign-in, and an empty My Drive for that identity.
- **Evidence:** a screenshot and the build, browser, expected and actual result of each step, and a Drive listing before and after step 6, with no email address or token. A second disposable identity, not on the allowlist, is used only for the alternatives.

## Main flow, with a check after each step

1. **Register.** *Check:* the starter buckets appear, with the local notice; no Drive file exists; the Assistant says it is unavailable.
2. **Plan and close one day locally.** Open today, check in, plan three luckets, and close. *Check:* Closed shows the counts, the snapshot stays in the browser after a reload, and no Drive copy is claimed.
3. **Connect Drive.** Read the explanation and the unverified-app warning, consent in Google's pop-up, and pick a new folder in LifeBuckets' folder list. *Check:* the Sheet and the History folder exist, owned by the identity; the local day's snapshot was uploaded once and is still in the browser. The Sheet opens directly in Google Sheets, and after a relaunch the app shows the same file.
4. **Plan the next day.** Open it, from Plan tomorrow now or the next morning, and plan 20 squares within a minute. Mark one Done for today and one Not today, then choose Still to do today on the second. *Check:* every mark shows at once and all 20 are saved with no Too many requests; the second returns to its earlier red or yellow, and only one choice is ever selected.
5. **Close the day.** Resolve the rest and close. *Check:* the counts agree, and Closed names the copy. The copy opens in Google Sheets with the day's plan and outcomes as they were, while the live Sheet's Action squares are white and its Status circles unchanged. Record the copy's file ID, its folder and a checksum of its values.
6. **Close the account.** Sign in again if asked, go through both confirmations, and take the offered download. *Check:* the user is signed out, the old session cannot submit edits, and LifeBuckets' Google access is revoked. The Sheet, the copies, the folder and their sharing have the same IDs, parents, permissions, tabs and values as before.
7. **Register again** with the same identity, as the brief asks. *Check:* a fresh workspace with starter buckets and no link to the old Sheet. Connect a different folder: the old copy still opens unchanged. Connecting the original folder finds the old tracker and offers it, and nothing in it is overwritten.

## Alternatives

- **Not invited:** the second identity registers and works locally, but Connect answers with one calm line, and nothing is created in its Drive.
- **Isolation:** that identity, signed in to LifeBuckets, cannot reach the first identity's workspace or files.
- **An existing document** placed in the root before the run is found, read and given one marked change; its twin outside the root is neither read nor changed (S012-AC18).
- **Disconnect Google, then Reconnect:** "Drive needs approval" shows until Reconnect, which resumes the same folder and tracker with nothing lost. A copy that fails its check shows as "(not verified)" and is kept.

## Observable outcome

From step 5 on, the day's copy opens unchanged after every step, and no step changes a file LifeBuckets did not create for this identity. The record shows each check passed or failed; nothing is assumed from an earlier run.
Criteria: S012-AC16, with the dev evidence of AC03 to AC05, AC08, AC13 and AC18. Step 7 is the brief's own addition.
