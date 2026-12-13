# SPRINT-012: Google verification readiness, the checklist and its sources

Pablo wants LifeBuckets to pass Google's OAuth verification when he submits it, once public distribution becomes a goal. That means brand verification, restricted-scope verification for the full `drive` scope, and a yearly security assessment called CASA. [Page 31](31-sprint-012-verifiable-by-design.md) set the principle as ADR-09, and pages 32 to 38 turn it into a checklist. [Page 38](38-sprint-012-decisions-reviewed-for-verification.md) rates the decisions already on pages 24 to 31. Each row gives Google's requirement and its source, where LifeBuckets meets it by design, the gap, who closes it, and by when: **SPRINT-012**, **before inviting users** (page 31's stage 2) or **before submission** (stage 3).

**Status.** ASFG-05, 12 December 2026. Google's pages below were read that day. Anything not found on a Google page is marked **unverified**. Not reviewed; nothing is built. The external review Pablo pasted on 12 December reaches the same verdict, and every row of its table appears in these pages.

```mermaid
flowchart LR
    b["1 Brand verification<br/>(page 33)"] --> r["2 Restricted-scope review:<br/>justification, video, policy<br/>(page 34)"]
    r --> c["3 Security assessment, CASA<br/>(page 35)"]
    c --> v["Verified for drive"]
    v -->|"every 12 months"| c
    d["Deletion and retention<br/>(page 36)"] -.->|"read in"| r
    classDef step fill:#dbeafe,stroke:#1d4ed8,color:#1f2937
    class b,r,c step
```

*Figure: Google's three reviews in order. The risks of rejection and Pablo's decisions are on [page 37](37-sprint-012-rejection-risks-and-decisions.md).*

## Three reviews, in Google's order

- **Brand verification comes first.** Google checks the app name, logo, home page, privacy policy, authorized domains and contacts. The automated check takes minutes, and a manual review 2 to 3 business days ([Brand](https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification)).
- **The restricted-scope review follows.** Google's Trust and Safety team reads the scope justification, the demo video and the privacy policy. It can take several weeks ([Restricted](https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification)).
- **The security assessment is the last step.** An assessor Google approves tests the app against OWASP ASVS, at least every 12 months ([Assessment](https://support.google.com/cloud/answer/13465431), [Recertification](https://support.google.com/cloud/answer/13463816)).
- **Until then, the exemption.** Use by Pablo alone, or by a few users he knows personally, needs no verification. An unverified app shows a warning and takes at most 100 new users ([Unverified](https://support.google.com/cloud/answer/7454865), [Policies](https://developers.google.com/identity/protocols/oauth2/policies)). Dev and test projects need no verification, but must be separate from production ([Requirements](https://support.google.com/cloud/answer/13464321)).

## When CASA applies, and what is unverified

Google's pages word the trigger differently. One ties it to an app that can reach the data through a server; another to storing or sending restricted data on servers. LifeBuckets keeps refresh tokens and reads files on Cloud Run, so 05 plans on CASA (inferred). Who pays, the cost, and CASA's Tier 1 and Tier 3 are **unverified**: the pages state no fees, and the Tier 3 page is gone. Tier 2's self-scan is deprecated; the assessor's notice gives the steps ([CASA Tier 2](https://appdefensealliance.dev/casa/tier-2/tier2-overview)).

## Sources, read 12 December 2026

| Short name | Google's page |
| --- | --- |
| Help Center | [OAuth App Verification Help Center](https://support.google.com/cloud/answer/13463073) |
| Requirements | [Verification requirements](https://support.google.com/cloud/answer/13464321) |
| Submitting | [Submitting your app for verification](https://support.google.com/cloud/answer/13461325) |
| Brand | [Brand verification](https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification) |
| Restricted | [Restricted scope verification](https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification), with [its help page](https://support.google.com/cloud/answer/13464325) |
| Compliance | [Policy compliance](https://developers.google.com/identity/protocols/oauth2/production-readiness/policy-compliance) |
| Policies | [OAuth 2.0 policies](https://developers.google.com/identity/protocols/oauth2/policies) |
| Unverified | [Unverified apps](https://support.google.com/cloud/answer/7454865) |
| Practices | [OAuth 2.0 best practices](https://developers.google.com/identity/protocols/oauth2/resources/best-practices) |
| Drive scopes | [Choose Drive API scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth), with "Qualifications for restricted scopes" |
| Assessment | [Security assessment](https://support.google.com/cloud/answer/13465431) |
| Recertification | [Annual recertification](https://support.google.com/cloud/answer/13463816) |
| Changes | [Changes to an approved app](https://support.google.com/cloud/answer/13464018) |
| User Data | [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy), with Limited Use |
| Workspace | [Workspace API User Data and Developer Policy](https://developers.google.com/workspace/workspace-api-user-data-developer-policy), with its AI/ML rule |
| CASA | [App Defense Alliance: CASA](https://www.appdefensealliance.org/standards/casa), with [Tier 2](https://appdefensealliance.dev/casa/tier-2/tier2-overview) |
