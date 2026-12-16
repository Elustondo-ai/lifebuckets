# Connect a shared folder, on the server

[Source: test_drive_folder.py](test_drive_folder.py) runs SPRINT-013's Connect through the app's own routes against [the simulated Google](../gwi/simulated.md), which holds each token to what phase 1 saw real Google allow (S013-AC01, AC02, AC05, AC06, AC07).

| Covers | Shows |
| --- | --- |
| The happy path | Google is asked for `openid` and `drive.file` only; the tracker and History land in the shared folder and belong to the member; the tracker reads, an earlier day uploads, and closing a day copies into History |
| Refusals | No share, a viewer share, a file, another site's link, someone else's folder, a folder inside another member's, another Google account, a full-Drive answer, an unticked box, no approval, no invitation. None makes or stores anything |
| Later | A retry makes nothing twice; unsharing stops the tracker and sharing again resumes it; Reconnect keeps the same tracker; Close account frees the folder and leaves the files; an account connected the old way gets `move_needed` |

Checked on 16 December 2026: removing the owner check, the nested-folder check, the filter on found trackers or the invitation check makes a test here fail.
