# Google Drive access for the server

**Question.** How should the LifeBuckets server get read access to the Drive files the owner approves, and how long should that access last?

**Status: selected by Pablo on 30 November 2026, as relayed by the Team 001 lead.** He chose option C, the Google Picker with `drive.file`, described to him as "Google limits access to the files you pick. AC07 is reworded to allow a short-lived browser token. Needs proving". He also chose the stored refresh token, option B's lifetime: "Connect once and approvals are kept."
ASFG-05 had recommended `drive.readonly` held in memory (option A). The [first-pass review](../../10-sprint-006-alignment-review.md) keeps that reasoning; this record follows Pablo's choice. The design is not accepted or built, and 06 must prove it first.
**Confirmed.** Pablo later described his earlier app, where the Firebase Google sign-in asked for Drive. ASFG-05 assessed that [sign-in token design](../../16-sprint-006-sign-in-token-option.md), and on 30 November 2026 Pablo kept the stored-token design above, as relayed by the lead. The sign-in option was considered and not chosen.

```mermaid
flowchart TB
    choice["Pablo's choice:<br/>Picker + drive.file,<br/>stored refresh token"]
    t{"Where does the<br/>Picker token come from?"}
    s{"Where does the<br/>refresh token live?"}
    t1["Issued by the server<br/>from the stored grant"]
    t2["Browser, from Google's<br/>sign-in script"]
    s1["Secret Manager,<br/>one secret"]
    s2["Firestore,<br/>server-only document"]
    choice --> t & s
    t -->|recommended| t1
    t --> t2
    s -->|recommended| s1
    s --> s2
    classDef rec fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef other fill:#f3f4f6,stroke:#6b7280,color:#1f2937
    class choice,t1,s1 rec
    class t2,s2 other
```

*Figure: Pablo's choice, and the two follow-on choices that ASFG-05 recommends. Green marks the selection and the recommendations.*

## Consequences

- AC07 is reworded so that one short-lived `drive.file` token reaches the browser, for the Picker only. 04's revised AC07 does this, and [page 13](../../13-sprint-006-commitments-traced.md) checks the fit.
- The Picker script, an API key and the project number come to the browser. Cloud Run gets two more secrets, the OAuth client secret and the grant secret, with new IAM on the grant secret only.
- `drive.file` is non-sensitive, so no verification is mandatory. The consent screen must be "In production" to avoid weekly reconnection (B5).
- Google enforces per-file access as well as LifeBuckets' picked list. That only holds if a server token can read files picked in the Picker, which is unverified.
- Revoking removes every scope the project was granted, for all its clients.

## Revisit when

- 06 shows that the server cannot read files picked through the Picker: return to options A or B with `drive.readonly`.
- Google changes `drive.file` or the Picker's token rules.
- The service needs more than one instance, because the callback state lives in memory.
- Sprint 007 adds Sheets scopes and writes.

[Options compared](01-options.md) · [Google facts](02-google-facts.md) · [What 06 must prove](03-proof-for-06.md) · [Design](../../11-sprint-006-drive-design.md)
