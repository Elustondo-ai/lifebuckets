# Close-into-a-copy tests

[Source: test_day_copy.py](test_day_copy.py) drives [Close day into a copy](../day_copy.md) through the real app with the simulated Google, in-memory documents and the simulated tracker. Each test registers, connects, sets up a root folder from the starter, and closes the day.

| Test | Shows | Criteria |
| --- | --- | --- |
| Copy, verify, recheck, reset | The answer names the copy, which sits in History, tagged, holding the day exactly as it was; the Day column and the open day are blank, Last closed day is set, the History tab is untouched, one reset batch appends nothing, one `files.copy`, and the record is `done` | S012-AC05 |
| A refused copy | `copy_failed`, the tracker unchanged and History empty; the retry makes one verified copy | S012-AC06 |
| A copy that fails its check | Kept, renamed "(not verified) …", marked `verified: false` and named in `kept`; the retry makes a new copy and never adopts the marked one; the record lists it | S012-AC05 |
| An edit during the copy | One edit: the copy is marked and the close succeeds on the second try. Two edits: `changed_during_close`, nothing reset | S012-AC05, AC06 |
| A failed reset | `close_incomplete` with the copy verified and the lease freed; the retry resets from the same copy, with no second one | S012-AC06 |
| A live lease | `close_in_progress`, nothing copied | S012-AC06 |
| Linked before folders | `folder_needed` and nothing changes; after the folder step the tracker stays where it is and its close copies into History | S012-AC06 |
| The old tab | The first open on a tab still holding a day copies that day and opens today | S012-AC05 |
| Grant ended | Disconnected answers `grant_ended` with reason `disconnected`; after Reconnect it reads; a revoked grant answers reason `ended` | S012-AC19, AC06 |
| Too new | A tracker whose schema is newer than the code answers `tracker_too_new` | S012-AC08 |
| Outside the root | A tracker moved out of the root answers `outside_root` | S012-AC08 |
| The assistant's read | A linked member's question reads their own tracker under their grant, sending only the item shown, and copies or creates nothing | S012-AC08 |
| The browser suites' members control | Seeded with a folder, an account reads as `linked` with its regId, its tracker recorded as outside the root, readable, and its close copied into History with the tracker unmoved; without a folder it reads as `linked_no_folder`; a malformed control answers 400; the simulated Drive's report changes nothing | S012-AC15 |

The outcome changes, the reset of A14:D1012 for a tracker with no membership, and the outcome shape checks are in [test_tracker.md](test_tracker.md).
Run with `server/.venv/bin/python -m pytest server/tests -q`. Google is simulated; no live Google call is made.
