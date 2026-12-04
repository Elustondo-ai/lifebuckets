# Sprint 006 criteria: Google Drive access

In Sprint 006 the owner connects Google Drive once, picks files in Google's Picker, and the server reads facts about those files and nothing else. These criteria say what a check must observe for each Sprint 006 commitment, so that Planning can copy them word for word into the sprint.
**Status.** Final wording for the stored-token design, which Pablo chose on 30 November 2026. Proposed by ASFG-04 for Pablo to approve; nobody has reviewed it. The stored sprint record still holds Planning's drafts until Pablo replaces them.
The list reflects Pablo's choices (Picker with `drive.file`, a stored refresh token, files only, facts rather than contents, and disconnect clears approvals). It also folds in 02's A1, 03's A2 and 05's F3. The reasons are in the [alignment review](10-sprint-006-alignment-review.md), and the checks are in [evidence methods](12-sprint-006-evidence-methods.md).

```mermaid
flowchart LR
    sim["Python tests with<br/>simulated Google"]
    web["One browser journey,<br/>simulated Picker"]
    scan["Leak scan<br/>with canary values"]
    gate["Regression gate"]
    host["Pablo's hosted record"]
    rev["Sprint review"]
    sim --> a1["AC02–AC08,<br/>AC11–AC13"]
    web --> a2["AC01–AC03, AC05–AC08,<br/>AC12"]
    scan --> a3["AC07, AC12, AC13"]
    gate --> a4["AC09"]
    host --> a5["AC10: real Google"]
    rev --> a6["Companions check"]
    classDef auto fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef people fill:#e0f2fe,stroke:#0369a1,color:#1f2937
    class sim,web,scan,gate auto
    class host,rev people
```

*Figure: Which evidence covers which criterion. Green checks are automated and use no live Google service. Blue checks need a person.*

## Final criteria

| ID | Criterion | Against the stored record |
| --- | --- | --- |
| S006-AC01 | Drive access starts only when the signed-in owner chooses to connect and completes Google's consent screen; sign-in, page load and the Assistant never trigger a Drive consent or request. | **Stays** |
| S006-AC02 | Every consent LifeBuckets asks Google for requests drive.file and nothing else; a request for any broader or additional scope fails the check, and the server stores nothing if the grant includes any scope beyond drive.file and Google's sign-in scopes (openid, email, profile). | **Changed** |
| S006-AC03 | The owner approves individual files only, by choosing them in Google's Picker. A read returns an approved file's name, type and modified time, never its contents; any other file, including one pasted by link, is refused before the server calls Drive. | **Changed** |
| S006-AC04 | Every Drive endpoint the browser calls, including the Picker token handoff, answers 401 without a valid sign-in and 403 for any account other than the owner, before any Google call. If Google returns to the server after consent, the server accepts the return only with a single-use, unexpired state value issued to the owner's own connect request; otherwise it stores nothing. | **Changed** |
| S006-AC05 | When the owner disconnects, the server asks Google to revoke the grant, deletes the stored token and every approval, shows "not connected", and refuses reads, including by link, until a new explicit connect. If Google does not confirm the revocation, the token and approvals are still deleted, and the page says Google did not confirm and asks the owner to check their Google account. | **Changed** |
| S006-AC06 | If Google ends access, because the owner removed it in their Google account or the grant expired, the first read or Picker request that Google refuses shows no file details. The server deletes the stored token and approvals, and the page says access was removed, offers to connect again and shows nothing read earlier. | **Changed** |
| S006-AC07 | The OAuth client secret and the refresh token never leave the server. The only Google token the browser receives is a short-lived drive.file access token, in one no-store response, which the page passes only to Google's Picker; it never appears in browser storage, cookies, LifeBuckets addresses, any other response or any log. Production reads the client secret from Secret Manager; local and test runs use a simulated Google and no real secret. | **Changed** |
| S006-AC08 | Neither the server nor the browser makes a Drive or Sheets write or any Sheets call; life map data and local colors are unchanged. | **Changed** |
| S006-AC09 | On a supported Node version, the typecheck, build, unit, rules, browser, production-configuration and Python suites pass; the taxonomy test and both scripts read the taxonomy from its current path; the map and Assistant browser journeys run, and any skipped test is listed with its reason. | **Changed** |
| S006-AC10 | On the hosted app, Pablo connects (Google's screen asks only for drive.file), approves one file in the Picker and sees its name, type and modified time, and pastes the link of an unapproved file and sees it refused. At least an hour later Pablo reads the file again without a new consent. Pablo then disconnects, sees reads stop and LifeBuckets gone from the Google account, reconnects, removes access in the Google account and sees the reconnect state, noting how long that took. The record names the commit, Cloud Run revision, Hosting release, date, device and browser, with a screenshot of each step. | **Changed** |
| S006-AC11 | The release script accepts the release branch Pablo names for Sprint 006 and still refuses any other branch, an uncommitted tree or an unreviewed commit, without running a cloud command. | **Added**, for S006-RELEASE-BRANCH |
| S006-AC12 | Drive file details go only to the signed-in owner's Drive page: they are not saved on the device, and none reaches the Assistant or its model provider. | **Added**, for S006-OWNER-ONLY (02's A1, 03's A2) |
| S006-AC13 | In production the refresh token is stored only in its own Secret Manager secret, and in local and test runs only in server memory; no browser can read it, and it is never logged or returned. With it, the connection and approvals survive an expired access token and, in production, a server restart without a new consent. | **Added**, for S006-CONNECT and S006-SECRETS |

In summary, one stored criterion stays (AC01), nine change (AC02 to AC10), and three are added (AC11 to AC13). The alternative wording for requesting Drive at Google sign-in was considered and not chosen; it is kept on [page 13](13-sprint-006-sign-in-design-criteria.md) as a record. In the final check against 05's pages 11 to 13 and 15 and 03's SC-08 and SC-09, AC02, AC06, AC07, AC10 and AC13 were tightened; the [review](10-sprint-006-alignment-review.md) gives the reasons. In AC01, "Drive request" also covers a Google token request and opening the Picker.
**S006-COMPANIONS** gets no story criterion. It is a completion check at sprint review: every maintained source file the sprint adds or changes has a same-stem Markdown companion updated in the same change. Presence is listed from the diff, and a reviewer reads each companion for accuracy.
