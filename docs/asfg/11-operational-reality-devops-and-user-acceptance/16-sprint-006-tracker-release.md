# Sprint 006 tracker release

This page covers the release, rollback and hosted check for Sprint 006's tracker spreadsheet. Any signed-in Google user links their own tracker, which becomes their life map's source, with an open and close day. The server checks ownership through the Drive API, stores the link in a separate Firestore database, and reads and writes the sheet as its runtime identity. It records release 1, of 2 December 2026, and Pablo's hosted check so far; the screen-fix release that follows is on [page 17](17-sprint-006-screen-fix-release.md).

**Baseline.** 00's report of release 1 on 2 December 2026, 04's criteria in the sprint record, and `scripts/chatkit/deploy.py`, `firebase.json` and `firestore.links.rules` read over `212aefa`. 11 inspected nothing live.
**Status.** ASFG-11 proposes this page; nobody has reviewed it. Pablo runs or approves every cloud step.

```mermaid
flowchart TB
    r1["Release 1, 2 December:<br/>provision, backend, hosting"] --> part["AC15 part done:<br/>link, read, writes both ways"]
    part --> r2["Screen-fix release, page 17"] --> rest["AC15's other steps,<br/>AC16 to AC18"]
    rest --> merge["Merge into main<br/>once AC15 passes"]
    r1 & r2 -. "stop condition" .-> rb["Rollback"]
    classDef done fill:#dcfce7,stroke:#15803d,color:#1f2937
    class r1,part done
```

*Figure: Where the tracker release stands. Green steps are done, as 00 reports.*

## Release 1, 2 December 2026

**00 reports** it, and 11 has not inspected it. Each step ran with Pablo's OK:
- **Commit** `c27241397d3c6e32e93b8904d46671ed59bae02d` on `codex/sprint-006-tracker-sheet`, also on `origin`. The release state file `.env.chatkit-release.json` is bound to it.
- **Cloud Run** `lifebuckets-chat-00003-rx7` serves 100%, with `previousTraffic` `lifebuckets-chat-00002-t8b`. **Hosting** version `a8fcfb09f93974bc`, with `previousHostingRelease` `d369e00b6623fead` (R4's).
- **Google changes, by `provision`** (lines 88 to 129): the Sheets, Drive and Firestore APIs on; `lifebuckets-links` in `northamerica-northeast1`, which `firestore.links.rules` closes to every browser; and the runtime identity's only project grant, `roles/datastore.user` conditioned on that database, with no user-managed keys. No OAuth client, consent change, secret or Picker.
- **What it shows:** the stored link and the single-cell writes show the identity's token carries the Sheets and Drive scopes, 05's condition 1.

## Release steps

| Step | What happens | Pablo approves |
| --- | --- | --- |
| Before | The branch in `RELEASE_BRANCH` (line 19), now `codex/sprint-006-screen-fixes` (AC14); 10's reviewed commit, pushed; Node 24 | The exact commit |
| `preflight` | Read-only project, billing and owner checks | Running it |
| `provision` | No new secret. **Code shows** `backend` refuses to run without `provision` (line 132). With a fresh release state, `provision` adds an OpenAI key version from `.env.local` (line 101), and it always reapplies the links database, its grant and its rules (line 117) | Running it |
| `backend` | One new revision. The env map carries `LIFEBUCKETS_TRACKER=google` and `LIFEBUCKETS_TRACKER_SHARE_WITH` (line 150), because `--set-env-vars` replaces every variable. `verify_endpoint` expects 401 from anonymous chat and `/api/tracker` (line 172). Then Pablo checks the Assistant answers | Running it |
| `hosting` | Builds and publishes; `firebase.json` sends `/api/tracker` and `/api/tracker/**` to the service before the `**` catch-all. **Code shows** it needs a backend in the same state (line 184) | Running it |
| After AC15 | Merge the release branch into `main`, only once AC15 passes (AC14) | The merge |

**Read-only look, before each release:** Cloud Run's serving revision, traffic, env names and secret reference; the runtime identity's project roles and keys; enabled APIs and Firestore databases; and Hosting's release history. Record names and states only.

## Rollback

1. **Stop tracker access at once:** turn off the Sheets API, which stops every user's tracker reads and writes (**inferred**; how fast is unverified). For one tracker, its owner removes the identity from the Share list.
2. **Hosting and Cloud Run:** roll back to the state's `previousHostingRelease` and `previousTraffic`. For release 1 these are `d369e00b6623fead` and `lifebuckets-chat-00002-t8b`, which bring back R4's Firestore map without the tracker. Then remove the Firestore grant.
3. **Data:** owners restore cells, a cleared Day column included, from File, Version history, and may delete the "LifeBuckets" tab. `lifebuckets-links` holds only links; keep or delete it with Pablo's approval. The default database is untouched. No secret needs revoking.

## AC15 hosted check record

Record, for each step, the commit, Cloud Run revision and Hosting release it ran on, with the date, device, browser and account (owner or second), one screenshot cropped to the cells used, and no email address or token. Progress as 00 reports on 2 December:
1. **Pablo links and reads. Done on release 1:** he shared the tracker as Editor, the link was stored, the server added the "LifeBuckets" tab with open day 2026-12-01, and the map matched the Daily tab.
2. **Edits both ways. Writes done on release 1; the version-history check is still to do:** a color change wrote one cell (logs show 7 single-cell status writes), and a sheet edit showed after a reload. Still to do: version history shows only that cell changed.
3. **The day, over two calendar days. To do:** the day opened on 2026-12-01 is still open the next day; "Close day" blanks every Day cell and version history shows nothing else changed; the next visit opens the new date, every action square white.
4. **Offline. To do:** on a trusted device with the network off, the last tracker shows read-only, with its load time.
5. **Second account links its own copy. To do:** it links its own copy and sees only that copy's values.
6. **Second account tries Pablo's tracker. To do:** linking it is refused, and none of Pablo's values appear.

## Cleanup candidates

The spike's OAuth client and Picker key, if the spike created them, and the Picker API if it turned it on; the Drive API stays. Each deletion needs Pablo's approval.

Sources: [`deploy.py`](../../../scripts/chatkit/deploy.py), [`firebase.json`](../../../firebase.json), [`firestore.links.rules`](../../../firestore.links.rules), 05's [tracker design](../05-high-level-design-and-architecture/17-sprint-006-tracker-sheet-design.md), 04's [criteria](../04-benchmarks-and-eval-strategy/14-sprint-006-tracker-criteria.md), 08's [storage](../08-low-level-design/25-sprint-006-tracker-data-and-storage.md).
