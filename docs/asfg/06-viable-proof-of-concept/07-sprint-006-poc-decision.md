# Sprint 006: does Drive access need a proof of concept?

> **Superseded on 30 November 2026.** This Drive spike never ran. The rescoped Sprint 006 reads and writes each user's own tracker sheet through the server's service account; see [page 11](11-sprint-006-rescope-proof.md).

For SPRINT-006, Pablo chose Google's Picker with the `drive.file` scope and a refresh token kept on the server, describing the choice as "Needs proving". 05 Architecture lists what must be proven, P1 to P5, in [What 06 must prove](../05-high-level-design-and-architecture/decisions/Google%20Drive%20access%20for%20the%20server/03-proof-for-06.md).
This page records ASFG-06's decision of 30 November 2026. Nothing has been run or authorized.

## Decision: one short spike, before the Picker code is built

Two checks decide whether the chosen design works at all. P1: the Picker accepts an access token the server minted. P2: a later server token reads the file that was picked. Only the real Google can answer them; a simulated Google cannot.
Without a proof, the answer would first appear at Pablo's hosted check (AC10), after the Picker, the token handoff and the reworded AC07 were built. The spike takes about an hour once Google is set up, and AC10 needs most of that setup anyway.

```mermaid
flowchart TB
    setup["Pablo approves and makes<br/>the Google setup"] --> s["One spike session,<br/>about an hour"]
    s --> p1{"P1: Picker opens<br/>with a server token?"}
    p1 -->|yes| p2{"P2: a later server token<br/>reads the picked file?"}
    p1 -->|no| alt["Back to 05 and Pablo:<br/>Picker token from the browser"]
    p2 -->|yes| go["05's design stands;<br/>implementation proceeds"]
    p2 -->|no| back["Back to Pablo:<br/>drive.readonly, 05 options A or B"]
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef bad fill:#fee2e2,stroke:#b91c1c,color:#1f2937
    class go ok
    class alt,back bad
```

*Figure: The decision the spike settles. Green means continue as designed; red sends the choice back, as 05's "Revisit when" says.*

## Hypothesis

With LifeBuckets' own OAuth client in the production project, a `drive.file` access token that the server refreshes from its grant opens the Google Picker. A second token, refreshed separately afterwards, reads the picked file's name, type and modified time, and Google refuses a file that was not picked.

## What the session covers

- **The gate:** P1 and P2.
- **Cheap extras in the same session:** P3, the unpicked file refused; P5a, the granted scope; P5c, folders not pickable. Each is one call or one look. P4a, revocation, is the closing clean-up step.
- **Noted if it happens:** P4d, whether Pablo's next Google sign-in asks for consent again.
- **Left to later:** P4b and P5b fall to AC10, which removes access in the Google account and shows the consent screen once B5 sets the publishing status. P4c is record-only, and P5d depends on LifeBuckets' page. Whether Hosting passes the callback's query string to Cloud Run shows at the first hosted connect.

## Inside the 36 scope paths, or separate?

It could be the sprint's first task: everything it needs fits in the 36 paths (`server/drive/`, `server/app.py`, `app/features/drive/`, `app/routes/drive.tsx`, `e2e/serve.mjs`, `scripts/chatkit/run.py`). ASFG-06 recommends the separate spike instead:
- [Sprint alignment](../../../asfg/skills/asfg-sprint-align/SKILL.md) requires the experiment's findings before product implementation starts, so a first task would need an exception.
- Product code also needs 08's endpoint contracts, its Markdown companions and tests, so the answer comes later and costs more code.
- A real-Google local run of the product would need AC07's "local and test runs use a simulated Google" reworded. The spike leaves AC07 alone.
- If P2 fails, Picker code built for the product is thrown away. The spike's script is always thrown away, but it is about 200 lines including its page, and nothing from it enters the product.

## Status and verdict

Proposed by ASFG-06 with the verdict NEEDS_DECISION. On 30 November 2026 Pablo chose "Approve setup and spike", relayed by the Team 001 lead. The [method and thresholds](08-sprint-006-spike-plan.md), the [Google setup](09-sprint-006-spike-setup.md) and the [run guide](10-sprint-006-spike-run-guide.md) follow.
No person has reviewed these pages. The finding is pending until the session runs.
