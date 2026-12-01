# Sprint 006 tracker release

This page covers the Google changes, release, rollback and hosted check for the rescoped Sprint 006. Any signed-in Google user links their own tracker spreadsheet, which becomes their life map's source, with an open and close day. The user shares the tracker with the server's runtime identity and pastes its link; the server checks ownership through the Drive API and stores the link in a separate Firestore database. It replaces the Drive checklist in pages 10 to 15.

**Baseline.** Pablo's decisions as relayed by 00 on 1 December 2026, with 05's [design](../05-high-level-design-and-architecture/17-sprint-006-tracker-sheet-design.md), 04's [criteria](../04-benchmarks-and-eval-strategy/14-sprint-006-tracker-criteria.md), and `scripts/chatkit/deploy.py` and `firebase.json` read at `c64efe1`. No tracker code exists yet.
**Status.** ASFG-11 proposes this page; nothing has been reviewed or run. Pablo runs or approves every cloud step.

```mermaid
flowchart TB
    look["Read-only look"] --> google["Pablo: Sheets API on,<br/>Drive API kept,<br/>links database and grant"]
    google --> pre["preflight, read-only"] --> prov["provision,<br/>only while the script needs it"]
    prov --> back["backend: new revision"] --> host["hosting: /api/tracker rewrites"]
    host --> ac15["AC15 hosted check,<br/>two calendar days"] --> merge["Merge into main"]
    back & host & ac15 -. "stop condition" .-> rb["Rollback"]
```

*Figure: The release in order. Every step after the look needs Pablo's approval at the time.*

## Google changes, one approval each

1. **Turn on the Sheets API:** Google Cloud console, project `lifebuckets-bd43d`: APIs & Services, Library, "Google Sheets API", Enable. 08's T6 would have `provision` do it instead.
2. **Keep the Drive API on:** the server checks a pasted tracker's owner through it. 00 reports the spike turned it on; the read-only look confirms.
3. **Create the links database:** Firestore, Create database, ID `lifebuckets-links`, never the default database, in `northamerica-northeast1` beside Cloud Run (proposed; the location is permanent), with rules that refuse all browser access. It is billed; Pablo approved the small cost.
4. **Grant Firestore write on that database alone:** IAM & Admin, IAM, Grant access, principal `lifebuckets-chat@lifebuckets-bd43d.iam.gserviceaccount.com`, role Cloud Datastore User (`roles/datastore.user`), with the IAM condition `resource.name == "projects/lifebuckets-bd43d/databases/lifebuckets-links"`. If 08's T6 keeps the grant in `provision`, it carries the same condition.

Nothing else: no OAuth client, consent screen change, secret, Picker or sheet-ID setting. **Not verified on this project:** the console labels; the condition's exact form, and that it keeps the grant to that one database; that the identity's token carries the Sheets scope and `drive.metadata.readonly`, which the first hosted link shows (05's condition 1; its fallback, Token Creator on the identity itself, would be one more approval); and that Drive shows the identity a shared file's owner. **Code shows** `firebase.json` names one rules file, for the default database, so the new database's rules need their own entry or the console.

## Read-only look, first

00 looks in the browser pane if Pablo signs in there, and records names and states only, never values:
- **Cloud Run**, `lifebuckets-chat` in `northamerica-northeast1`: the serving revision and its traffic; on that revision, the environment variable names and the secret reference.
- **Runtime identity:** the revision's service account (the code expects `lifebuckets-chat@…`, line 18), its project roles in IAM, including any Firestore access, and who may act as it.
- **APIs & Services and Firestore:** whether the Sheets, Drive and Picker APIs are on, and which Firestore databases exist. The closeout saw no successful spike.
- **Firebase console, Hosting:** release history, the current release and whether R4's `d369e00b6623fead` remains.

## Release steps

| Step | What happens | Pablo approves |
| --- | --- | --- |
| Before | Branch `codex/sprint-006-tracker-sheet`, which `deploy.py` must accept instead of Sprint 004's (line 71, AC14); 10's reviewed commit, pushed; Node 24 | The exact commit |
| `preflight` | Read-only project, billing and owner checks | Running it |
| `provision` | No new secret. **Code shows** `backend` refuses to run without `provision` (line 112), and with a fresh release state `provision` adds a new OpenAI key version from `.env.local` (line 96). 08 may let `backend` reuse the current version instead | Running it, or the change that skips it |
| `backend` | One new revision, with no sheet-ID setting. 08's `LIFEBUCKETS_TRACKER=google` and `LIFEBUCKETS_TRACKER_SHARE_WITH` join the same env map, because `--set-env-vars` replaces every variable (line 130). Checks: health and anonymous chat 401 today, anonymous `/api/tracker` 401 proposed. Then confirm the Assistant still works | Running it |
| `hosting` | Builds and publishes with `/api/tracker` and `/api/tracker/**` rewrites, placed before the `**` catch-all. **Code shows** it needs a backend from the same commit (line 162) | Running it |
| After AC15 | Merge `codex/sprint-006-tracker-sheet` into `main`, only once AC15 passes | The merge |

## Rollback

1. **Stop tracker access at once:** turn off the Sheets API, which stops every user's tracker reads and writes (**inferred**; how fast is unverified). For one tracker, its owner removes the identity from the Share list.
2. **Hosting and Cloud Run:** roll Hosting back to the release saved as `previousHostingRelease` (Firebase console, Hosting, release history), and send all Cloud Run traffic to the revision saved in `previousTraffic`. Then remove the Firestore grant.
3. **Data:** owners restore cells, a cleared Day column included, from File, Version history, and may delete the "LifeBuckets" tab. `lifebuckets-links` holds only links; keep or delete it with Pablo's approval. The default database and its 11 September map copy are untouched. No secret needs revoking.

## AC15 hosted check record

Record the commit, Cloud Run revision, Hosting release, dates, device, browser and which account (owner or second), with one screenshot per step cropped to the cells used, and no email address or token:
1. **Pablo links and reads:** he shares his tracker as Editor with the runtime identity, unchecks "Notify people", and in Share settings stops editors from changing permissions. He pastes the link; the server adds the "LifeBuckets" tab, and the map matches the Daily tab.
2. **Edits both ways:** change one color; the cell takes its number (2 blue, 1 green, 0 white, -1 yellow, -2 red), and version history shows only that cell changed. Edit one sheet cell; after a reload the map shows it.
3. **The day, over two calendar days:** with no day open, today opens. Left open overnight, it is still open the next day. "Close day" blanks every Day cell, and version history shows nothing else changed. The next visit opens the new date, with every action square white.
4. **Offline:** on a trusted device with the network off, the last tracker shows read-only, with its load time.
5. **Second account links its own copy:** it shares and links its own copy, and sees only that copy's values.
6. **Second account tries Pablo's tracker:** linking it is refused, and none of Pablo's values appear.

## Cleanup candidates

The spike's OAuth client and Picker key, if the spike created them, and the Picker API if it turned it on; the Drive API stays. Each deletion needs Pablo's approval, and the read-only look shows which exist.

Sources: [`deploy.py`](../../../scripts/chatkit/deploy.py), [`firebase.json`](../../../firebase.json), 05's [tracker design](../05-high-level-design-and-architecture/17-sprint-006-tracker-sheet-design.md), 04's [criteria](../04-benchmarks-and-eval-strategy/14-sprint-006-tracker-criteria.md), 08's [tasks](../08-low-level-design/24-sprint-006-tracker-browser-and-tasks.md) and [storage](../08-low-level-design/25-sprint-006-tracker-data-and-storage.md), 06's [spike setup](../06-viable-proof-of-concept/09-sprint-006-spike-setup.md).
