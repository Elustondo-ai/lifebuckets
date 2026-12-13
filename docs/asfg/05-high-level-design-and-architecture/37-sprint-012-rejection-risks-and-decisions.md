# SPRINT-012 verification readiness: risks of rejection, and Pablo's decisions

Pages 32 to 36 found no LifeBuckets design that Google's published rules forbid. [Page 38](38-sprint-012-decisions-reviewed-for-verification.md) rates 22 decisions: one fails as written, for a missing prompt-injection control. Approval still depends on Google's review of the built app. This page lists the ways a submission could fail, the gaps due in SPRINT-012, and the choices only Pablo can make. The sources are listed on [page 32](32-sprint-012-verification-readiness.md).

**Status.** ASFG-05, 12 December 2026. Not reviewed; nothing is built. No decision below is made here.

```mermaid
flowchart LR
    s1["SPRINT-012:<br/>five small gaps"] --> s2["Before inviting users:<br/>domain, home page, policy,<br/>AI notice, prompt injection"]
    s2 --> s3["Before submission:<br/>justification, video,<br/>production setup, CASA"]
    classDef sprint fill:#dbeafe,stroke:#1d4ed8,color:#1f2937
    class s1 sprint
```

*Figure: The gaps by when they are due. Most fall at page 31's stage 2, before anyone beyond Pablo uses Drive.*

## Risks of rejection, with mitigations

1. **Google asks for a narrower scope.** Google may direct an app to a narrower scope, and recommends `drive.file` with the Picker ([Requirements](https://support.google.com/cloud/answer/13464321), [Drive scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth)). *Mitigation:* justify `drive` by files added to the root later, which no pick covers, and show that in the video. Keep page 28's `drive.file` model as the documented fallback.
2. **The use reads as a backup to Drive, or as work outside the interface** ([Workspace](https://developers.google.com/workspace/workspace-api-user-data-developer-policy)). *Mitigation:* every Drive action follows a screen action. History copies and the snapshot upload are described as the user's own files.
3. **The brand pieces fail.** A `web.app` domain, a sign-in-only home page, or a policy whose link differs from the consent screen's ([Requirements](https://support.google.com/cloud/answer/13464321)). *Mitigation:* an owned domain, a public page and one policy URL.
4. **An undisclosed AI transfer, or no prompt-injection control** ([Workspace](https://developers.google.com/workspace/workspace-api-user-data-developer-policy)). *Mitigation:* a notice and consent before the first question, a named control, and OpenAI named in the policy.
5. **Scopes for features that do not exist yet.** Team 002's Calendar and Tasks scopes on the consent screen before their features ship. *Mitigation:* add each scope with its feature. A new scope needs approval before the app calls it ([Changes](https://support.google.com/cloud/answer/13464018)).
6. **Late changes.** A new name, logo, domain, redirect URI or policy link after verification restarts brand review ([Changes](https://support.google.com/cloud/answer/13464018)). *Mitigation:* settle them all before submitting.
7. **Assessment findings.** Old dependencies, missing input checks, or the key's protection level. *Mitigation:* scan before the lab does, and fix what the scan finds.
8. **Losing the exemption early.** Invited users Pablo does not know personally, or more than 100 of them, make verification due ([Unverified](https://support.google.com/cloud/answer/7454865), [Policies](https://developers.google.com/identity/protocols/oauth2/policies)). *Mitigation:* invite only people he knows, through the allowlist.

## The five SPRINT-012 gaps

- 11 removes `drive.file`, the proof client and the Picker key from dev ([page 33](33-sprint-012-brand-domain-and-policy.md)).
- 08 adds one sentence about the stored key to GUI page 28's disclosure ([page 34](34-sprint-012-drive-scope-and-limited-use.md)).
- 08 and 09 handle a grant that lacks `drive` (page 34).
- 08 deletes a dead grant record on `invalid_grant` ([page 35](35-sprint-012-security-and-casa.md)).
- Pablo's dev test checks whether a folder picked under `drive.file` grants its children. If it does, the case for `drive` fails (page 38).

## Decisions only Pablo can make

- The product name and logo for the consent screen.
- Whether and when to buy a domain, and which one.
- The public support address and developer contact.
- The privacy policy's final words, and whether a lawyer reads them.
- Whether invited users get the assistant, which brings the OpenAI notice forward.
- Google's Model Armor, another product, or LifeBuckets' own prompt-injection screening.
- HSM protection for production's key.
- The assessment lab, the budget and the date to submit.
- If Google asks for a narrower scope: accept `drive.file` with the Picker, or stay personal.
- Whether the allowlist keeps a closed member's email.
