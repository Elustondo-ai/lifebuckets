# Close day into a copy

[Source: close-copy.spec.ts](close-copy.spec.ts) checks the browser side of GUI page 29 and the UI model's DC-42 to DC-44 (page 21), for S012-AC05 and AC06. Every failure at every step, a lost answer and a restart are in `server/tests/test_day_copy.py`.

| Test | Shows |
| --- | --- |
| DC-43 | Close day makes one copy in History named "<day> — LifeBuckets — <time>", Closed says "Saved to History as <name>", the copy keeps C and D, the tracker is reset, and the History tab is unchanged. |
| DC-44 | A refused copy and a copy that fails its check each leave the day open with page 29's words; the failed one is kept as "(not verified) …"; the retry makes exactly one good copy. |
| DC-42 | A member linked before folders gets "Choose where saved days go" at Close day with the day still open; Cancel keeps it open; Choose a folder runs consent and the folder browser, then "Saved days now go to your folder."; the next tap closes into a copy. |
