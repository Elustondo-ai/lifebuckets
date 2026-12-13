# SPRINT-013: verification readiness for hybrid Google access

Status: the Google verification reviewer's answer to 05, 13 December 2026, updated the same day after 05's second round, Pablo's binding decision and his sprint rules. It covers §10 of Pablo's assignment and rates 05's proposals P1 to P5 (ADR-10 to ADR-16 on [page 40](40-sprint-013-proposed-adrs.md)) before 05 records them. Planning only: it decides nothing and authorizes no code.
Google's pages were read on 13 December 2026. Where this page says "not stated", the pages read are silent. Those points go to 06's experiments, not into the design.

**Bottom line.** If production's consent screen lists only `drive.file` and the Google sign-in scopes, four things stop applying: the restricted-scope review, CASA, the unverified-app screen and the 100-user cap. Brand verification is still needed to show the app's name and logo. Google's user-data rules still apply. None of them mentions service accounts, so Google never reviews the folder-sharing path, but the same rules hold for it.

```mermaid
flowchart LR
    subgraph s12["SPRINT-012: full drive"]
        b1["Brand verification"] --> r1["Restricted-scope review"] --> c1["CASA, yearly"]
    end
    subgraph s13["SPRINT-013: drive.file only"]
        b2["Brand verification<br/>to show name and logo"] --> pol["Google user-data rules"]
        sa["Folder shared with<br/>the service account"] -.->|"no review"| pol
    end
    s12 -->|"P1 retires full drive"| s13
```

*Figure: Which Google reviews apply before and after P1. The dotted line is the sharing path: Google reviews nothing on it, but the same rules apply.*

## 05's proposals rated

| Proposal | Verdict | Source | Change needed |
| --- | --- | --- | --- |
| P1 Hybrid by default; full `drive` retired for everyone | Pass | [Drive scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth), [verification help](https://support.google.com/cloud/answer/13463073) | Production's consent screen lists only `drive.file` and the sign-in scopes, and the code asks for nothing more. If the code asks for scopes the screen doesn't list, Google shows the warning ([unverified apps](https://support.google.com/cloud/answer/7454865)) |
| P2 A dedicated service account per environment, with no keys, used by impersonation | Pass | [IAM practices](https://docs.cloud.google.com/iam/docs/best-practices-service-accounts) | None: Google says to use a dedicated account per application and to avoid keys. Give it a name users will recognize as LifeBuckets, because step 2 shows its address |
| P3, decided by Pablo (ADR-12). His sprint rules of 13 December allow no Picker, no Google token in the browser and no full-drive OAuth. The user pastes a link, and the service account makes five backend checks: the folder exists, is a folder, is editable by the account, is owned by the signed-in user, and is bound to no one else. Ownership is matched by Drive permission ID only, after consent. The account check compares Google subject IDs. If C1 fails, the options are C6 (create then place) and C3 (a folder LifeBuckets makes) | Pass | [files](https://developers.google.com/workspace/drive/api/reference/rest/v3/files), [about.get](https://developers.google.com/workspace/drive/api/reference/rest/v3/about/get), [Permission](https://developers.google.com/workspace/drive/api/reference/rest/v3/permissions), [sharing](https://developers.google.com/workspace/drive/api/guides/manage-sharing), [OpenID Connect](https://developers.google.com/identity/openid-connect/openid-connect), [Firebase UserInfo](https://firebase.google.com/docs/reference/admin/node/firebase-admin.auth.userinfo) | `about.get` accepts `drive.file`; ask only for `user/permissionId`. A permission ID is "the same for that user" across files and "opaque", so compare it only with another permission ID, never with an email or a subject. For the account check, compare the ID token's `sub`, which Google says is "never reused", with the `google.com` provider uid in Firebase's user record. Confirm once on dev that the two match. Email is never used as identity. Google documents `canEdit` and `canAddChildren`. Read only the fields the checks need, and delete the binding at Close account. Folders in shared drives have no `owners`, so they fail; the copy should say so. The 15-minute claim must last through consent. C6 needs the four changes from A1, including deleting the direct share after the move |
| P4 The callback lands on a static page that POSTs the code | Pass | [Code model](https://developers.google.com/identity/oauth2/web/guides/use-code-model), [web server](https://developers.google.com/identity/protocols/oauth2/web-server) | In redirect mode, Google puts the code in the URL's query string. So the page loads nothing from other sites, sends no referrer and clears the URL, and the server checks `state`. In popup mode, the code goes to a JavaScript callback and never appears in a URL. Settle the redirect URI before brand verification, because changing it later starts a new review ([changes](https://support.google.com/cloud/answer/13464018)) |
| P5 Data read through sharing follows the same Limited Use and AI rules | Pass, recommended | [Workspace policy](https://developers.google.com/workspace/workspace-api-user-data-developer-policy), [Terms](https://developers.google.com/terms) | Google ties Limited Use to sensitive and restricted scopes, so under `drive.file` it is voluntary. Keep it anyway, because no Google policy exempts a service account. Show the disclosure before the sharing step too, not only before OAuth consent |

## 05's questions answered

| Question | Answer | Source |
| --- | --- | --- |
| (i) Scope classes | Confirmed. `drive.file` is in the "Non-sensitive scopes" table, which Google recommends for most uses. `drive` is in "Restricted scopes" | [Drive scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth) |
| (ii) Non-sensitive scopes only | App verification "is not mandatory". Google shows the unverified screen only for sensitive or restricted scopes, and the 100-user cap counts users after that screen, so neither applies. CASA is "for restricted scopes only". Showing a name or logo needs brand verification: a domain you own, verified in Search Console; a home page that is more than a login page; a linked privacy policy; and a support email. Google adds that it keeps re-evaluating risk | [7454865](https://support.google.com/cloud/answer/7454865), [13464321](https://support.google.com/cloud/answer/13464321), [brand](https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification) |
| (iii) Access through sharing with the service account | Google's verification doesn't apply, because there is no consent screen. Its service-account exception covers an app that reads "only its own data" and no user data, so it doesn't cover LifeBuckets. Google's policies never mention service accounts, so treat this data as user data (P5). An Editor can re-share a file unless the owner turns that off, so the list of allowed operations must exclude permission changes | [brand exceptions](https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification), [roles](https://developers.google.com/workspace/drive/api/guides/ref-roles) |
| (iv) Picker and `drive.file` | `drive.file` covers files the user opens or shares with the app "while using the Google Picker API or the app's file picker". Not stated: whether picking a folder grants its children, or lets the app create files in it. Google's sample passes the project number to `setAppId`; whether that is required is not stated | [Drive scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth), [Picker reference](https://developers.google.com/workspace/drive/picker/reference) |
| (v) A full-drive "advanced" path | Yes, in effect. What Google requires follows "the scopes you added" to the consent screen, and any restricted scope brings the restricted-scope review. Asking for a scope the screen doesn't list brings the unverified screen. Not stated: asking only some users, incrementally. The dev project stays exempt as a test project | [13461325](https://support.google.com/cloud/answer/13461325), [restricted](https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification) |

## Second round, 13 December: PKCE and the rollback scope

| Check | Answer | Source |
| --- | --- | --- |
| PKCE in the web-server flow (11's page 31) | Undocumented for web-server clients. The web-server guide has no `code_challenge` or `code_verifier`, and `state` is "Recommended". Google documents PKCE in the installed-app guide, where `code_challenge` is "Recommended". Keep PKCE as an extra defense, cite the installed-app guide for its parameters, and test on dev that Google's token endpoint accepts `code_verifier` with a client secret | [web server](https://developers.google.com/identity/protocols/oauth2/web-server), [installed app](https://developers.google.com/identity/protocols/oauth2/native-app) |
| `drive` still listed on the consent screen as the rollback, but never requested | Google's text doesn't settle this. The unverified screen "is based on the specific scopes that your app includes in the request". But Google also warns when requested and configured scopes "differ". The 100-user cap counts users after that screen. Verification "is guided by the scopes you added". On dev, a test project with its consent screen In production, that is acceptable during the sprint: record what the screen shows. Pablo's rules forbid full-drive OAuth in the sprint, so the listing can no longer serve as a rollback, and removing it at the start is simplest. Production never lists `drive`, and dev removes it before any submission | [7454865](https://support.google.com/cloud/answer/7454865), [13461325](https://support.google.com/cloud/answer/13461325) |

## What changes on pages 32 to 38

- If P1 holds, these are no longer due: the restricted-scope review, CASA and its budget, the question of HSM-strength keys, the restricted-category justification and demo video, and the 100-user cap.
- Page 38's one "fail as written", for prompt injection, becomes a recommended practice. Google lists that protection under measures for restricted scopes. Keep it.
- Page 37's SPRINT-012 gap is reversed: dev now needs `drive.file` on its consent screen, and the full `drive` scope comes off after dev's one stored full-drive grant moves.
- Still due: an owned domain, a home page and a privacy policy (page 33); the disclosure before consent and the help pages (page 34); tokens encrypted at rest, deletion and incident notice (pages 35 and 36); the OpenAI notice.
- New: the privacy policy and the app's text describe both access paths, the shared folder and the OAuth grant, and how the user removes each.

## Not stated: questions for 06's experiments

- C1: can `drive.file` create files in the registered folder without a pick? If not, the options are C6 and C3, never a Picker. D: creating subfolders.
- A and C: can a folder in a personal My Drive be shared with a service account? Can that account own files there? Google says only that its files live in its own Drive storage.
- Any scope added later, such as Team 002's Calendar and Tasks scopes, must be checked first: a sensitive scope brings back app verification and the unverified screen.
