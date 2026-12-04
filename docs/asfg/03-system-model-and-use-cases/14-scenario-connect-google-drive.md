# SC-08 Connect Google Drive once and read a picked file

The owner keeps part of their life system in Google Drive and wants LifeBuckets to read the files they pick, and nothing else. They connect once, pick a file in Google's own Picker, see it read, and see LifeBuckets refuse a file they did not pick. On later visits the connection and the picked files are still there.
Illustrates the proposed [UC-10 Connect Google Drive](02-use-cases.md) in the [system model](01-system-model.md). **Status: not built.** SPRINT-006 is active. Revised on 30 November 2026 for Pablo's decisions: the Picker with the `drive.file` scope, and the stored-token design.

![Concept mockup of a phone page titled "Google Drive", under an amber banner that reads "Concept mockup · not implemented · sample names". The page says LifeBuckets reads only the files you pick and never changes your Drive. A card shows "Connected" with a Disconnect button. Under "Picked files", "Life review 2026" (Google Sheets) has a Read button, followed by "+ Pick files in Google Drive". A green card shows the file's name, type and modified time with "Read from Google Drive just now". Under "Read a file by link", a pasted link has led to a red message: "Not picked. LifeBuckets reads only files you picked."](images/drive-panel-mockup.svg)

*Concept mockup drawn for this scenario. It is not a screenshot, and the file name is a sample. The layout is a proposal for Detailed Design.*

## Setting

- **Actors:** the owner; Google, which shows the consent screen and the Picker and serves the Drive API; Firebase Authentication, which vouches for the owner to the LifeBuckets server.
- **Trigger:** the owner taps a "Drive" link on the life map, next to "Assistant ↗".
- **Preconditions:** the owner is signed in on the map and online. The Google OAuth client has been set up with Pablo's approval (B5).

## Main flow: the first visit

1. The Drive page says "Not connected". It explains that LifeBuckets will read only the files the owner picks and never change anything. It adds that Google's consent screen may describe changing the picked files, but LifeBuckets only reads them. Nothing has been asked of Google yet.
2. The owner taps "Connect Google Drive". Google's consent screen opens in a popup and asks for access to the Drive files used with this app. The owner allows it.
3. The popup closes, and the Drive page reads "Connected"; the picked-files list is empty.
4. The owner taps "Pick files in Google Drive". Google's Picker opens over the page and shows the owner's Drive. The owner chooses one file and confirms. The Picker closes, and the file appears under "Picked files". Folders cannot be picked.
5. The owner taps Read. The page shows the file's name, type and last-modified time, labelled "Read from Google Drive just now". It shows no contents.
6. The owner pastes the link of a file they never picked and taps Read. The page says "Not picked. LifeBuckets reads only files you picked." The server refuses before it contacts Google.

*Considered and not chosen:* moving Drive consent into Google sign-in. Pablo chose the stored-token design on 30 November 2026.

## A later visit

The owner comes back days later and opens the Drive page. It still reads "Connected" and lists the picked files, with no new trip to Google. Nothing is read until the owner taps Read, and no earlier result is shown, because none is kept on the device.

## What the owner sees at Google

- **Consent.** The wording is Google's own, and nobody on the team has seen it yet. It may mention changing the picked files, which is why step 1 prepares the owner.
- **An unverified-app warning** may not appear at all. Google describes it only for sensitive and restricted scopes, and `drive.file` is neither; 06 will check (P5b).
- **The Picker** shows the owner their whole Drive, but LifeBuckets learns only the files picked.

## Alternatives and failures

- **The owner cancels at Google**, or closes the Picker: nothing changes.
- **On a device that is not trusted**, the popup keeps the owner signed in. If the browser blocks the popup, Google opens in the tab instead. Because sign-in on that device lives only in memory, the owner then signs in again and finds Drive already "Connected". The Picker never leaves the page.
- **Another account in production:** "Drive is restricted to the personal owner." **Signed out:** "Sign in on your life map to use Drive." **Offline:** Drive needs a connection, and no earlier result is shown.
- **A picked file was deleted or moved out of reach:** the read fails with a plain message.

## Observable outcome

The owner can see at a glance whether Drive is connected, which files are picked, what the last read returned and why a read was refused. Nothing in Drive changes, and nothing from Drive is saved on the device. The life map, local colors and the Assistant behave as before; the Assistant never sees Drive.
Commitments shown: S006-CONNECT (steps 1 and 2), S006-MINIMUM-SCOPE (2), S006-APPROVED-ONLY (4 to 6), S006-OWNER-ONLY and S006-READ-ONLY. Stopping access is in [SC-09](15-scenario-disconnect-or-revoke-drive.md).
