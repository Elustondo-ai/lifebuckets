# Actual: the context record describes LifeBuckets before Sprint 006

![Slide 2: five context facts read at 5737a9b compared with the code at 7a92fb4 and hosted release 1](slide.svg)

Actual is what we can show today. Start with the product. Release 1, commit `c272413`, is the hosted app. On 2 December, 00 reviewed Sprint 006 at commit `7a92fb4`: thirteen criteria pass, six are unverified, and none fail. On release 1, Pablo linked a tracker, saw the map match its Daily tab, and saw a color change land in the sheet.

Now the context. The package was read at commit `5737a9b`, before any Sprint 006 code, and five of its facts have changed since.
- **Users.** It describes one owner. The code serves any signed-in Google user with a tracker of their own.
- **Map data.** It describes 56 rows per owner in Firestore. The map now comes from the user's tracker spreadsheet, its Daily tab, through the server.
- **Writes.** Color edits used to stay on the device. Now the server writes colors, the open day and Close day into the sheet.
- **Google services.** There were none. Now the server calls Drive and Sheets as its own runtime identity, with no Google prompt for the user.
- **Storage.** A second Firestore database, `lifebuckets-links`, records which sheet belongs to which account, and browsers cannot reach it.

Some facts still hold. The Assistant still answers the owner only. One drift finding is half fixed: the seed script now reads the taxonomy from its real folder, but the owner initializer still points at the missing one. The old `docs/` folders are also still present at this commit.

One limit to keep in mind: 01 ran no tests and did not open the hosted app. These facts come from reading the code at `7a92fb4` and from 00's and 10's records. The hosted evidence is from release 1, and the screen fixes are not released.

## Fine print

- **Review results.** [00's Sprint 006 review](../../../../../00-governance/01-sprint-006-sprint-review.md), "Results": 13 PASS, 6 UNVERIFIED, none failing. Its suites are 10's runs on Node 24.23.0: unit 35/35, Python 198/198, rules 4/4, production config 3/3, browser 32 passed and 1 skipped. The page was uncommitted at the snapshot. Evidence status: relayed, not re-run by 01.
- **Release 1 and Pablo's steps.** [07's review report](../../../../../07-planning/sprint-006-review-report.md) gives release 1 as `c272413`, revision `lifebuckets-chat-00003-rx7` and Hosting `a8fcfb09f93974bc`. Pablo's walk-through (AC15) is only half done.
- **Users and objective.** [`.asfg/sprint.json`](../../../../../../../.asfg/sprint.json), `objective`.
- **Map data.** [`app/data/client.md`](../../../../../../../app/data/client.md): "the map comes from the server's `/api/tracker`, never from Firestore".
- **Writes and Google.** [`server/tracker.md`](../../../../../../../server/tracker.md): the `spreadsheets` and `drive.metadata.readonly` scopes, `google.auth.default`, and the writes to `Daily!E`/`F`, `LifeBuckets!B1` and Close day. The "no Google prompt" wording is from 07's report.
- **Storage.** [`firestore.links.md`](../../../../../../../firestore.links.md): every browser read and write is denied, and the server's grant covers this database alone.
- **Still true.** `server/app.py` line 369 reads `CHATKIT_OWNER_UID`. [`scripts/fixtures/seed.mjs`](../../../../../../../scripts/fixtures/seed.mjs) line 12 uses `docs/08-low-level-design/taxonomy.json`. [`scripts/production/initialize-owner.mjs`](../../../../../../../scripts/production/initialize-owner.mjs) line 12 still uses `docs/08-specifications-as-code/`, which 00 carries forward.
- **Pages now out of date.** [01](../../../../01-what-lifebuckets-is.md), [02](../../../../02-system-context.md), [03](../../../../03-people-and-stakeholders.md), [04](../../../../04-domain-model.md), [06](../../../../06-external-dependencies.md), [07](../../../../07-data-and-privacy-constraints.md), [10](../../../../10-repository-drift.md) finding 1 and [13](../../../../13-how-the-owner-works-today.md). They are correct for `5737a9b`, not for `7a92fb4`.
