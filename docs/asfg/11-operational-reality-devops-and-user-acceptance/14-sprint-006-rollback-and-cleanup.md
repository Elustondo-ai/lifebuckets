# Sprint 006 rollback and cleanup

Rolling back Sprint 006 restores the previous Hosting release and backend revision, as on the [rollback page](05-rollback-and-recovery.md). It also removes the Google grant the release created. Life map data is never touched: the Drive code writes nothing to Firestore (05's [design](../05-high-level-design-and-architecture/11-sprint-006-drive-design.md), AC08). Nothing here has been run.

```mermaid
flowchart TB
    stop(["A stop condition"])
    never["Never: Firestore data, rules,<br/>the OpenAI secret, browser storage"]
    rev["1 Revoke: Disconnect in the app,<br/>or remove at the Google account"]
    host["2 Hosting: restore<br/>previousHostingRelease"]
    run["3 Cloud Run: all traffic to<br/>the previousTraffic revision"]
    grant["4 Grant secret: destroy<br/>any enabled version"]
    keep{"5 Retry soon?"}
    keepit["Keep client, key,<br/>client secret, IAM"]
    remove["Delete client secret secret,<br/>production client and key"]
    rec["6 Check live, record"]
    stop --> rev --> host --> run --> grant --> keep
    stop -.-> never
    keep -- yes --> keepit --> rec
    keep -- no --> remove --> rec
    classDef forbidden fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    class never forbidden
```

*Figure: Rollback order. Revoking comes first, because the Disconnect button needs the new code to still be running.*

## When to roll back

- A token or the client secret appears anywhere AC07 forbids, such as browser storage, a log or a response. Also rotate the client secret: add a new secret to the client in Google, add a new version, and destroy the old version.
- Chat stops working under the new revision.
- The server reads a file nobody approved, or a request without the owner's sign-in gets through (AC03, AC04).
- Pablo decides to. A failed AC10 step that exposes nothing may be fixed forward instead, if Pablo chooses.

## Steps

1. **Revoke.** Disconnect on the Drive page: it revokes at Google and destroys the stored grant. If that fails, remove LifeBuckets on the Google account's third-party access page. Google says revocation "might take some time".
2. **Hosting.** Restore `previousHostingRelease` from the release state, using Firebase's release history. The previous web app has no Drive page.
3. **Backend.** `gcloud run services update-traffic lifebuckets-chat --to-revisions=<previous revision>=100 --region=northamerica-northeast1 --project=lifebuckets-bd43d`, with the revision from `previousTraffic`. The older revision binds only the OpenAI key.
4. **Grant secret.** Destroy any enabled version, which would hold the refresh token, or delete the secret. Check with `gcloud secrets versions list` (read-only); never `versions access`.
5. **Client, key and client secret.** To abandon Drive: delete the client-secret secret, which removes its IAM; delete the production client and key; remove `DRIVE_CLIENT_SECRET` from `.env.local`. To retry soon: keep them; the older revision cannot use them.
6. **Check and record.** Run the live checks on the rollback page, confirm LifeBuckets is gone from the Google account, and write a rollback record here.

## What stays, and what is unknown

- **Stays:** the Drive and Picker APIs (**inferred**: no charge without calls), the publishing status, the OpenAI secret and its versions, Firestore data and rules.
- **Partial release:** if `backend` succeeded and `hosting` failed, the previous web app still serves. Send the traffic back, or fix forward.
- **Unknown:** whether the revision and Hosting release that serve today still exist as rollback targets; the [read-only look](15-sprint-006-approvals-and-read-only-look.md#the-read-only-look-proposed-first) checks this first. Also what revocation does to per-file grants ([05's facts](../05-high-level-design-and-architecture/decisions/Google%20Drive%20access%20for%20the%20server/02-google-facts.md)).
