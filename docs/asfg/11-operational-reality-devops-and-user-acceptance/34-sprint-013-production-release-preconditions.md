# SPRINT-013: what production needs before the Drive flow is released

[Page 04](04-release-safeguards.md) keeps the general release rules. This page is the full list for SPRINT-013's constrained Drive flow on `lifebuckets-bd43d`. Sources: 05 pages 41 and 43, google-verification page 47 (`746b85278985`), 07 page 50 and 09. Unless marked, every Google item was checked against current Google pages.
**Status.** ASFG-11, 15 December 2026. Nothing here is done yet; it is all production backlog.

```mermaid
flowchart LR
    domain["A. lifebuckets.ca<br/>verified, hosted"] --> brand["B. Consent screen<br/>and brand verified,<br/>Publish branding"]
    brand --> ops["C. Production<br/>project setup"]
    ops --> code["D. Code and evidence<br/>ready"]
    code --> lift["Lift commit<br/>with Pablo's yes"]
```

*Figure: The domain comes first, because the redirect, home page, authorized domains and branding all depend on it.*

## The two locks (05 page 41, option (c))

The server refuses to start on `lifebuckets-bd43d` with `LIFEBUCKETS_DRIVE_FLOW=constrained`, and `deploy.py` refuses to set it there. Both read one released-projects constant in code. Both also refuse an integration account outside the runtime's own project (ADR-11). No setting lifts them; `check-production.mjs` checks only `VITE_` settings. **The lift commit** adds `lifebuckets-bd43d` to that constant, in one reviewed commit, only when A to D below hold and Pablo says yes. The checklist names the commit; it doesn't replace the locks.

## A. The domain (Pablo, 15 December)

1. `lifebuckets.ca` verified in Search Console by an Owner or Editor, and Firebase Hosting's custom domain for production, on HTTPS.
2. Firebase sign-in moves there: `authDomain` becomes `lifebuckets.ca`, with `https://lifebuckets.ca/__/auth/handler` on the sign-in client (11 and 09). Otherwise `firebaseapp.com` stays an authorized domain. **Unverified:** whether a `firebaseapp.com` subdomain can be verified in Search Console.
3. **Google requires:** a public home page on the domain that describes the app and links the privacy policy. The policy says how Google user data is accessed, used, stored and shared.
4. **LifeBuckets commits to:** Limited Use (voluntary under `drive.file`). **Per Q18 (open):** how files others own in the folder are treated. With the recommended answer, they are read, the policy says so, and their content goes to OpenAI. Otherwise the policy says they are skipped. Also: an in-app disclosure on the Connect screen just before consent, a deletion help page and a deletion contact.

## B. Consent screen and brand

5. External and **In production**. In Testing, `drive.file` refresh tokens expire after 7 days.
6. Authorized domains: `lifebuckets.ca` only. Redirect `https://lifebuckets.ca/drive-callback.html` on the production OAuth client, set before brand verification. A later change to the redirect, home page, policy link or domains returns the brand to "Draft Branding" for another verification.
7. Configured scopes equal requested scopes: `openid`, `email`, `profile` and `drive.file`, never `drive`. These are non-sensitive or basic sign-in scopes, so there's no sensitive-scope verification and no CASA.
8. Brand verification, which an External app needs to show its name or logo. It takes minutes if automated, usually 2 to 3 business days if a person reviews it. Then press **Publish branding**, or nothing takes effect.
9. The support email, developer contact, and project owners and editors are current, because Google writes to them.

## C. Production project setup (11, each with Pablo's yes)

10. The Drive, Sheets and IAM Credentials APIs are enabled. There's no unused OAuth client and no Picker API key.
11. Production's own keyless integration account, with Token Creator for the production runtime only. There's no Firebase Auth role on the runtime (05 page 43).
12. The callback-code log exclusion (dev's S9), the KMS key for refresh tokens, and `LIFEBUCKETS_INTEGRATION_ACCOUNT` set. IAM Data Access audit logs (dev's S8) are optional, and 11 recommends them. The current revision is recorded as the rollback.

## D. Code and evidence

13. No proof page in the production build, and a bundle test proves it (GUI — React, page 04). The daily cleanup of unfinished grants (page 32, S10c).
14. Row 13's acceptance test passed. **LifeBuckets evidence**, not a Google requirement. After release, log the claim match on production's first consent.
