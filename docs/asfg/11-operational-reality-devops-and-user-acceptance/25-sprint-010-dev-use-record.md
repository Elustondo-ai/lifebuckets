# Sprint 010: Pablo's dev use, for the carried-forward AC14 and AC33

SPRINT-010 closed unfinished (receipt `dd22a260`). AC14, AC15 and AC33 were carried forward until 11 records Pablo's use of dev. This page records what Pablo reported and what the dev server logs show. It is not the walkthrough the criteria ask for.
**Sources.** Pablo's reports as 00 relayed them on 11 December 2026, and 11's read-only look at lifebuckets-dev Cloud Run logs for 10 and 11 December (UTC). The logs carry no emails or user IDs, and none are recorded here.

## What served

- **Before 20:57 UTC on 10 December:** `d62254a`, revision `00008-2th`, Hosting `9d6c82d53ee3a35a`.
- **From then on:** `99c9a36` (GUI v2.1), revision `00009-w2j`, Hosting `8f13c6f4f7914fe3` ([page 22](22-dev-push-releases.md)).

## What Pablo reported

- **10 December:** he used dev. Close day stopped on the old History tab until he renamed it.
- **11 December:** he reviewed the v2.1 screens as "ok".

## What the logs show

| When (UTC) | Lines | Reading |
| --- | --- | --- |
| 10 Dec, 14:03–16:13 and 20:03–20:14 | 11 `cycle` ok, with reads and status checks | Daily-cycle use on `d62254a` |
| 10 Dec, 21:05 | 1 `cycle` ok | First use on v2.1 |
| 11 Dec, 18:00 and 20:01 | 3 `link` `link_refused` | A link attempt refused: the sheet wasn't shared, or not owned by the signed-in user. Which account is unknown. |
| 11 Dec, 19:39–19:54 | 1 `cycle` ok, 2 `cycle` `history_layout` (19:40, 19:48), then `cycle` ok | Close day stopped on the History layout, then worked. This matches Pablo's rename, though logs date it **11 December**, not the 10th as relayed. |
| 11 Dec, 20:30–20:58 | 7 `cycle` ok, 33 `changes` ok | Further use on v2.1 |
| 10 and 11 Dec, whole period | **0** `rate_limited`; Google never 429 or 403 | AC33's log condition is met for these days |

## Against the criteria

| Criterion | Met here | Still missing |
| --- | --- | --- |
| S009/S010-AC14 (two-day walkthrough on dev) | Use on two calendar days, and a close that completed (inferred from `cycle` ok after the rename) | The screenshot of each step. The second device, the day left open overnight, the closed day refused, and the version-history check. Device and browser. **Not met.** |
| AC33 (20 squares in a minute, then the full cycle) | No `rate_limited` line on 10 or 11 December | The 20-squares-in-a-minute check, the step screenshots, and the device and browser. **Not met.** |
| AC15 | Nothing recorded | All of it |

Pablo's "ok" on the v2.1 screens is recorded as his opinion, not as either walkthrough. Both criteria stay carried forward to SPRINT-012, unless Pablo accepts this record in their place.
