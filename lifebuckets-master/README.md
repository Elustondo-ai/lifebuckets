# LifeBuckets master data

Files LifeBuckets uses to set up a new user's account. Nothing here belongs to a real person: every name is generic and every value is an invented sample.

| File | What it is |
| --- | --- |
| `lifebuckets-tracker-template-v1.xlsx` | The starter every new member's tracker is made from (SPRINT-012). Since 12 December 2026 it is Pablo's sanitized starter, which replaced the generic template. Tabs: **Daily** (7 categories, 47 buckets, 30 sub-buckets; 31 sample Status colors, 2 sample Day squares and 9 sample Current Focus texts), **LifeBuckets** (the thirteen v2.1 labels, no open day, revision 0) and **History** (headers only). No formulas. SHA-256 `322adee1cb2dad3eff8f9620c5bfa437553b452e154697a9bedd4733f26cff8d`. |

## How the app uses it

- **Local mode.** `GET /api/registration/starter` gives a registered member the starter's Daily and LifeBuckets values, which the browser keeps as its local tracker.
- **Connect a folder.** When a member with no tracker connects a LifeBuckets root folder, the server uploads this file into that folder under the member's own grant, converted to a Google Sheet named "LifeBuckets", so the member owns it and its formatting is kept. It then writes the member's local values into Daily A:M and LifeBuckets A:D, sets the schema version, and checks the result against them ([drive_setup.md](../server/drive_setup.md)).
- The server reads it from `lifebuckets-master/lifebuckets-tracker-template-v1.xlsx`, a path the server image copies ([Dockerfile](../server/Dockerfile)).

## Rules for this folder

- No personal information: no real names, accounts, links, emails, dates or notes.
- Never change a released template. Add `-v2`, `-v3` and so on, and keep the old one until no code uses it. SPRINT-012 made the one exception: 08's task table replaced v1 in place with Pablo's starter, before any member had a tracker made from it.
- Keep the Daily headers in columns A to F and I, and the tabs `Daily` and `LifeBuckets`. The server's `parse_daily` in `server/tracker.py` must accept the Daily tab, and `parse_lifebuckets` the LifeBuckets tab.

## Checks done for Pablo's starter (12 December 2026)

- Scanned every part of the file: no email addresses, links, external connections or macros.
- `parse_daily` accepted the Daily tab: 84 rows (7 categories, 47 buckets, 30 sub-buckets), no invalid rows. `parse_lifebuckets` read no open day, the phase New day and revision 0.
- The server's Python suite, which makes its trackers from this file, passed.

The generic v1 template it replaced was checked on 4 December 2026 the same way; it is in Git history.
