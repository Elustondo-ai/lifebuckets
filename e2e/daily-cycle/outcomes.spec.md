# Not today and Still to do today

[Source: outcomes.spec.ts](outcomes.spec.ts) checks the For today choices (GUI pages 09, 20 and 21) and the UI model's DC-48 to DC-50 (page 21), for S012-AC09 and AC11.

| Test | Shows |
| --- | --- |
| DC-48 | On Close, Not today on a red and a yellow square writes white with "Not today" and the earlier number in C and D, keeping a reflection in B; exactly one choice shows selected before saving and after a reload; Still to do today restores red and yellow and clears C and D. |
| DC-49 | Done, Not today, Done before a batch end blue with no LifeBuckets row left for the item. |
| DC-50 | Twelve planned with 3 done and 9 not today count once each and allow Close day; one still yellow disables it; a blue circle on a white square without an outcome is in no count; Undo opening is not offered while an outcome is kept. |

The owner is a member who took the folder step, so writes go through the member's grant to the same simulated Sheet.
