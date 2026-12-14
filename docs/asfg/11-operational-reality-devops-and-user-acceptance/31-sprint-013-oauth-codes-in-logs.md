# SPRINT-013: F5, OAuth authorization codes in Cloud Run logs

This page is 11's half of F5 from 08's dev-test feedback: Google's authorization `code` appears in the request log of `/api/drive/callback`. 05 decides, and this page gives the operational facts and options (assignment §9.5: no credentials in logs).
**Status.** ASFG-11, 13 December 2026. **Option 1 is in place** since 13 December (page 32, S9; it also covers `/api/proof/callback`). No log was deleted. Codes are counted, never printed.

## Facts (read-only, lifebuckets-dev)

- **Three request-log entries** in the last 30 days have `/api/drive/callback` with `code=`: 13 December at 00:13:25, 00:22:48 and 00:23:07 UTC. Each answered 302, and within a second the app logged `drive op=callback code=connected`. So each code was exchanged at once.
- **Why the risk is low.** A code works once, for minutes. Exchanging it needs the client secret, which is in Secret Manager. The `state` value in the same URL is single use too.
- **Who can read them.** The `_Default` bucket keeps logs **30 days**, with no exclusions today. Readers are Pablo (Owner) and the default compute account, which holds project Editor and runs the build trigger.
- The app's own `drive op=callback` line carries no code, so the outcome is still logged without the request entry.

```mermaid
flowchart LR
    g["Google redirect<br/>?code&state"] --> h["Hosting rewrite"] --> r["Cloud Run"]
    r -->|"request log:<br/>full URL"| l[("_Default bucket<br/>30 days")]
    r -->|"app line:<br/>op=callback, no code"| l
    x["Option 1:<br/>exclusion"] -. "drops the request<br/>entry only" .-> l
```

*Figure: The code reaches logs only through Cloud Run's automatic request log.*

## Options for 05

| # | Option | Who | Trade-off |
| --- | --- | --- | --- |
| 1 | **Exclusion** on the `_Default` sink: `gcloud logging sinks update _Default --project lifebuckets-dev --add-exclusion='name=drive-callback-codes,filter=log_id("run.googleapis.com/requests") AND resource.labels.service_name="lifebuckets-chat" AND httpRequest.requestUrl:"/api/drive/callback"'` | 11, after Pablo's yes | Loses the callback's HTTP status and latency; the app line keeps the outcome. Reversible |
| 2 | **PKCE** on the code flow, so a logged code is useless even with the secret | 09 | Google documents PKCE only in its [installed-app guide](https://developers.google.com/identity/protocols/oauth2/native-app). For web-server clients it is **undocumented**. Per 05's page 40: keep `state`, and rely on PKCE only after a dev test shows the token endpoint accepts `code_verifier` together with the client secret |
| 3 | **Redirect at once to a clean URL** (08's option) | 09 | Clears the browser's history and address bar, but the first request is still logged. 09 checks that the pop-up still reports its outcome |
| 4 | **Accept**, with a note in the runbook | 05 | No change; the entries age out |

**11's recommendation:** 1 on dev in SPRINT-013, and 2 only if its dev test passes. Production gets the same exclusion at its first Drive release.
**Existing entries** age out by about 12 January 2027. Don't delete them: Cloud Logging deletes whole logs, not single entries, and that would destroy unrelated evidence.
**UNVERIFIED:** whether Firebase Hosting also logs the URL. Its Cloud Logging integration isn't known to be on for this site.
