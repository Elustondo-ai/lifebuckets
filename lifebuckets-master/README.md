# LifeBuckets master data

Files LifeBuckets uses to set up a new user's account. Nothing here belongs to a real person: every name is generic and every value is an invented sample.

| File | What it is |
| --- | --- |
| `lifebuckets-tracker-template-v1.xlsx` | The tracker a new user gets. Tabs: **Start here** (what the sheet is, who can see it, what to change, the color code), **Daily** (7 categories, 47 buckets, 30 sub-buckets, with invented sample colors and focus text), **History** (headers only) and **LifeBuckets** (no open day, so the app opens today on the first visit). SHA-256 `11d9b7e832063a955768134e6e5c601f165d505ede11c416056b5c0ed706964b`. |

## How the app will use it (planned, not built)

When a signed-in user has no tracker and presses **Create my tracker**:

1. Google asks once for the `drive.file` permission (create and edit only the files this app makes).
2. The browser creates a `LifeBuckets` folder in the user's Drive and uploads this file into it, converted to a Google Sheet. The user owns it.
3. The browser shares the sheet as Editor with the LifeBuckets service address.
4. The existing link step checks ownership and the Daily tab, adds the LifeBuckets tab and saves the link.

Building this needs its own sprint: the Create button, the Drive calls, tests, and `drive.file` on the Google consent screen.

## Rules for this folder

- No personal information: no real names, accounts, links, emails, dates or notes.
- Never change a released template. Add `-v2`, `-v3` and so on, and keep the old one until no code uses it.
- Keep the Daily headers in columns A to F and I, and the tabs `Daily` and `LifeBuckets`. The server's `parse_daily` in `server/tracker.py` must accept the Daily tab.

## Checks done for v1 (4 December 2026)

- Scanned every part of the file: no personal names, bank or card names, phone numbers, emails, links or project names; no cell notes or hyperlinks.
- `parse_daily` accepted the Daily tab: 84 rows (7 categories, 47 buckets, 30 sub-buckets), no invalid rows, and no open day.
- Built from Pablo's tracker: bucket structure and names kept, personal names generalized, all his values cleared.
