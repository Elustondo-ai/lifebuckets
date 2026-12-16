# SPRINT-013 hybrid access proof: setup on deployed dev

Plan only: nothing here runs before the sprint is approved and Pablo says yes to the session. Agents never create accounts or sign in, and never handle passwords, codes, tokens or secrets. On 13 December Pablo decided that the definitive results come from the deployed dev environment ([07's page 46](../07-planning/46-sprint-013-pablos-decisions.md)). That means Firebase sign-in, the real consent and callback, and Cloud Run's managed identity with impersonation. There is no new project, and production stays untouched. Pablo's manual steps, with exact values, are S1 to S9 on 11's [page 32](../11-operational-reality-devops-and-user-acceptance/32-sprint-013-manual-setup-before-start.md). Accounts and folders follow 11's [page 29](../11-operational-reality-devops-and-user-acceptance/29-sprint-013-test-accounts-and-folders.md) and [page 28](../11-operational-reality-devops-and-user-acceptance/28-sprint-013-integration-identity-and-consent.md).

## Accounts and Google pieces

| Item | What | Who |
| --- | --- | --- |
| T1 and T2 | T1 is Pablo's 4 December test account, owner of the main folders, already on dev's allowlist. T2 is a new consumer account used nowhere else, the other tenant; it needs one allowlist entry | Pablo, who also approves the entry |
| SA | `lifebuckets-drive`: no keys and no project role, and only dev's runtime identity may get its tokens | Created by 00, with Pablo's approval |
| OAuth client | "LifeBuckets hybrid proof": a web client whose only redirect is the static page `/proof-callback.html` on the dev site, agreed with 09. That page posts the code to `/api/proof/callback`, so no code reaches the request log, which tests 05's ADR-15 too. The client has no JavaScript origin. It asks only `openid` and `drive.file`. Its secret, named by 11, is in Secret Manager, readable only by the runtime identity, never shown or logged | Pablo creates it; 11 guides |
| Audit logs | Data Access audit logs for the IAM credentials API, off by default, turned on before the session for F7 | 11, with Pablo's yes |

Pablo's main account and the family testers' accounts are never used. Page 15's Team 002 risk stands: a project has one consent screen.

## Test folders, made by hand in Drive before sharing

```mermaid
flowchart LR
    subgraph t1["T1's My Drive"]
        direction TB
        root["LB013-root<br/>SA: Editor"] --> files["Existing Doc,<br/>Existing Sheet,<br/>Independent file,<br/>Shortcut out,<br/>Adopted tracker*"]
        root --> nest["Nested:<br/>Nested Doc,<br/>Later file*"]
        nest --> deep["Deep*: Deep Sheet"]
        priv["LB013-private<br/>not shared"] --> pd["Private Doc,<br/>Private Sheet"]
        view["LB013-viewer*<br/>SA: Viewer"]
        drag["To drag*:<br/>Drag Doc,<br/>Drag Sheet,<br/>Drag folder"]
        view ~~~ drag
    end
    subgraph t2["T2's My Drive"]
        direction TB
        r2["LB013-T2-root<br/>SA: Editor"] --> t2s["New Sheet"]
        s2["Shared to t1*<br/>T1, SA: Editor"]
    end
    classDef shared fill:#dbeafe,stroke:#1d4ed8,color:#1f2937
    classDef closed fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    class root,r2 shared
    class priv closed
```

*Figure: The test data. Blue roots are shared with the SA as Editor, and red is never shared. General access stays Restricted everywhere. Items marked * are 06's additions to 11's list.*
- **As made by Pablo on 15 December (S7):** the names match the proof code. LB013-root was shared with the SA before anything was in it, so page 25 re-shares it at the start, to test files that existed before a share. Shortcut out was added without updating Private Doc's access. "Adopted tracker" has 8 of page 26's 10 features.
- Shortcut out points to Private Doc. "Moved Doc" is a file T1's token creates in C, which F moves by hand into LB013-private.
- For F6, T1 makes T2 an Editor of LB013-root, and T2 creates "T2 inside" there.
- "To drag", "LB013-app-root" and "Made sub" are used only by page 22's C3. Drag folder holds Drag sub, with Drag file inside it.

## The proof endpoint on deployed dev (agreed with 09)

- **Where:** routes `/api/proof/start`, `callback` (POST only), `run` and `disconnect` on dev's Cloud Run service, the static `/proof-callback.html`, and a hidden `/proof` screen behind the existing Firebase sign-in. The flag `LIFEBUCKETS_PROOF` switches them on: it is for dev only, and the production deploy refuses it. Only T1 and T2 may use them, and the working registration flow stays as it is. Local runs, with simulated Drive, help 09 build it, but only runs on deployed dev count.
- **Identities:** the runtime identity gets short-lived SA tokens by impersonation. T1's and T2's calls use the `drive.file` grant from the real consent and callback, and the refresh token is kept under SPRINT-012's KMS key in a proof-only collection.
- **Steps and checks:** the screen has one button per step. The endpoint holds the reference checks: Pablo's five binding checks, with the owner compared within one identity namespace (05 page 42); the root and shortcut check (05 page 30); overlap in both directions; and a tenant map.

## Evidence, stop rules and cleanup

- **One structured log line per call,** shown on the screen too: UTC time, step, identity (SA, T1 or T2), item name, HTTP status, Google's error reason, and the fields `ownedByMe`, `isAppAuthorized` and `capabilities`. No token, secret, key, email or file ID is logged; a proof-only record links item names to IDs. 06 reads the logs read-only and writes the results as page 24.
- **Screenshots:** Pablo takes them of the consent screen and the sharing dialog, with emails cropped. 08 gets the consent wording exactly as Google shows it.
- **Stop rules:** stop at once and report if a call reaches anything outside the test folders; or a token, secret, email or file ID appears; or consent shows any other scope; or Google asks for verification; or a confirm-only result contradicts Google's pages.
- **Cleanup, after G**, as on 11's page 29: the flag goes off, and the proof collection and its tokens are deleted. The proof client's secret is disabled, and the old "LifeBuckets Drive proof" client is deleted. Pablo trashes the folders, and 11 removes T2's allowlist entry and shares.
