# SPRINT-012 verification readiness: brand, home page, domain and privacy policy

Brand verification is Google's first review. It checks that the consent screen, the home page and the privacy policy name the same app, on a domain its developer owns. This page is part of the checklist that [page 32](32-sprint-012-verification-readiness.md) introduces, and its sources are listed there. Page numbers are this folder's unless another stage is named.

**Status.** ASFG-05, 12 December 2026, updated for Pablo's 15 December choice of production domain, `lifebuckets.ca` (07's [page 46](../07-planning/46-sprint-013-pablos-decisions.md)). That work sits in 07's production backlog ([page 50](../07-planning/50-sprint-013-risks-migration-and-backlog.md)), outside SPRINT-013; dev stays on `lifebuckets-dev.web.app`. Updated on 17 December for SPRINT-015, whose assistant works the screen's controls when asked. Not reviewed; nothing is built.

```mermaid
flowchart LR
    dom["Owned domain,<br/>verified in Search Console"] --> home["Public home page:<br/>what LifeBuckets does"]
    home -->|"same link"| pol["Privacy policy, with the<br/>Limited Use statement"]
    cs["Consent screen in the<br/>production project"] -->|"same link"| pol
    cs --> home
    classDef gap fill:#fef3c7,stroke:#b45309,color:#1f2937
    class dom,home,pol,cs gap
```

*Figure: The four pieces brand verification checks. All four are gaps today: LifeBuckets runs on Firebase's `web.app` domains and has no public page. The domain is chosen, `lifebuckets.ca`, but not yet bought, verified or attached.*

| Requirement and source | Met by design, where | Gap | Who | When |
| --- | --- | --- | --- | --- |
| Separate projects for testing and production; only production is verified ([Requirements](https://support.google.com/cloud/answer/13464321), [Compliance](https://developers.google.com/identity/protocols/oauth2/production-readiness/policy-compliance)) | Yes: dev and production are separate projects (ADR-08, page 29) | Production has no OAuth client, no `drive` scope and no consent screen for it. Release 1 does not use Drive | 11 | Before submission |
| The name and logo represent the app. Changing the name, logo, redirect URI, home page or policy link later means brand review again ([Brand](https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification), [Changes](https://support.google.com/cloud/answer/13464018)) | No | No final name, logo or production redirect URI is chosen | Pablo, then 11 | Before submission |
| A user support email and developer contacts. Google writes to project owners and editors, who keep contacts current ([Submitting](https://support.google.com/cloud/answer/13461325), [Compliance](https://developers.google.com/identity/protocols/oauth2/production-readiness/policy-compliance)) | No | Choose an address the public will see. The policy needs it for deletion requests (page 31 §6) | Pablo | Before inviting users |
| A public home page on the owned domain. It describes what the app does, is not only a sign-in page, and links the policy ([Requirements](https://support.google.com/cloud/answer/13464321)) | No: the app opens on its sign-in page | Write and host a landing page on `lifebuckets.ca`: purpose, Drive use, the assistant, and links to the policy and help | 02 writes, 09 builds, 11 hosts | Before inviting users |
| Authorized domains verified in Search Console by an owner or editor. A provider's shared domain gives way to a subdomain of your own ([Help Center](https://support.google.com/cloud/answer/13463073), [Compliance](https://developers.google.com/identity/protocols/oauth2/production-readiness/policy-compliance)) | No: dev is `lifebuckets-dev.web.app`, production `lifebuckets-bd43d.web.app` | Pablo chose `lifebuckets.ca` on 15 December. Verify it in Search Console, attach it to Firebase Hosting, add it to the authorized domains, and put the redirect URI on it. Google asks you to verify "all domains listed" there. Whether `web.app` can be verified by its user is **unverified** (11's page 23 reports it). Firebase lets a Hosting custom domain serve the sign-in handler ([redirect best practices](https://firebase.google.com/docs/auth/web/redirect-best-practices), option 1), so `firebaseapp.com` need not stay listed | Pablo, then 11 | Before inviting users |
| A privacy policy on the home page's domain, linked from the home page and the consent screen with one URL. It says how the app accesses, uses, stores and shares Google user data ([Requirements](https://support.google.com/cloud/answer/13464321), [User Data](https://developers.google.com/terms/api-services-user-data-policy)) | Partly: page 31 §4 and §5 draft the lifecycle and the OpenAI transfer | Write, approve and publish it, and update it with each feature. Contents below | 02 drafts, Pablo approves, 11 publishes | Before inviting users |
| An affirmative Limited Use statement in the app or on the site, linking the User Data Policy ([Workspace](https://developers.google.com/workspace/workspace-api-user-data-developer-policy), "Limited use of user data") | No | Add it to the policy and the home page | 02, Pablo | Before inviting users |
| Consent screen fields: External, name, support email, logo, home page, policy, optional terms, authorized domains, developer contact; a published status ([Requirements](https://support.google.com/cloud/answer/13464321), [Restricted](https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification)) | Dev only: External, In production, 0 of 100 users (11's page 26) | Fill every field in production once `lifebuckets.ca` is attached | 11, with Pablo's console clicks | Before submission |
| The consent screen lists only the scopes the app requests ([Policies](https://developers.google.com/identity/protocols/oauth2/policies), [Requirements](https://support.google.com/cloud/answer/13464321)) | Yes in design: `openid`, `email` and `drive` (page 24) | Dev still lists `drive.file`, kept for 06's proof, which Pablo dropped on 12 December | 11 | SPRINT-012 |
| Remove unused OAuth clients ([Practices](https://developers.google.com/identity/protocols/oauth2/resources/best-practices)) | No | Delete the proof client and the Picker key once 09's flow works. The server-side folder browser needs no Picker (page 26) | 11 | SPRINT-012 |

## What the privacy policy must cover

From [Requirements](https://support.google.com/cloud/answer/13464321), [User Data](https://developers.google.com/terms/api-services-user-data-policy) and [Workspace](https://developers.google.com/workspace/workspace-api-user-data-developer-policy), filled in from page 31:

- **What.** The files inside the chosen folder and the recorded tracker, their metadata, and the Google account's email.
- **Use.** Only the screens' features: the tracker, Close copies, History, and reading or appending to a Doc. Google asks you to disclose "any actions you take on a user's behalf" ([User Data](https://developers.google.com/terms/api-services-user-data-policy)). So the policy says that the assistant, when asked, makes the change a tap would, adds the member's words to a note or reflection, and asks for a yes before moving the day.
- **Storage.** Page 31 §4's table: the Firestore records, the KMS-encrypted refresh token, audit records without content, the browser's local store, and logs. Cloud Logging's retention is **unverified**; 11 confirms it.
- **Sharing.** OpenAI, for the assistant only, with `store=False`, no training, and OpenAI's abuse logs of up to 30 days (page 31 §5). No ads, no sale and no data brokers.
- **Deletion.** Disconnect Google, Close account, the Google Account's third-party access page, and a contact for anyone who cannot sign in.
- **The Limited Use statement**, and the date of the last change.
