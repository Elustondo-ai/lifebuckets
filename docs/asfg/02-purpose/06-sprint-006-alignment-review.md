# Sprint 006 alignment review: Purpose, first pass

02 Purpose's independent first-pass review of SPRINT-006 (Google Drive access), assigned by the Team 001 lead at 2026-11-30T21:48:46Z and written before reading any other stage's Sprint 006 review.
It answers why the sprint matters to the owner, which purpose constraints each commitment must respect, Planning's two proposed exclusions and the shared scope question. Pablo called the sprint "very easy", so it stays short.

```mermaid
flowchart LR
    d2["D2: read only what<br/>the owner approves"] --> life["CONNECT, MINIMUM-SCOPE,<br/>APPROVED-ONLY,<br/>DISCONNECT, REVOKE"]
    pers["Personal:<br/>one owner's data"] --> always["OWNER-ONLY, SECRETS"]
    nd["Writes, Sheets and<br/>map edits not decided"] --> ro["READ-ONLY"]
    d1["D1 open: the Assistant<br/>stays out of Drive content"] -.->|"A1, added in the<br/>correction round"| a1["AC12: Drive details never<br/>reach the Assistant"]
    work["Existing workflows<br/>and ASFG rules"] --> del["REGRESSION, HOSTED,<br/>RELEASE-BRANCH, COMPANIONS"]
    classDef ok fill:#dcfce7,stroke:#15803d,color:#1f2937
    classDef gap fill:#fef3c7,stroke:#b45309,color:#1f2937
    class life,always,ro,del,a1 ok
    class d1 gap
```

*Figure: Each purpose constraint (left) and the commitment IDs it governs (right). Green commitments respect their constraint. D1 stays amber because it is still open; the first pass found no commitment for it, and 04's AC12 now covers it.*

## Baseline and sources

- Sprint `SPRINT-006`, active: `.asfg/sprint.json` SHA-256 `2953d11bbf9b…383b`, which matches the brief's snapshot. Branch `codex/sprint-006-google-drive-access` at `0ec542d`.
- Brief: Planning's [13-sprint-006-alignment-brief.md](../07-planning/13-sprint-006-alignment-brief.md) (`79b44123e47b`) and [14-sprint-006-alignment-questions.md](../07-planning/14-sprint-006-alignment-questions.md) (`8e80deec4e4e`). Method: `asfg/skills/asfg-sprint-align/reviews.md`.
- Purpose evidence, current and uncommitted, recorded after the brief's snapshot: [02-outcomes-and-boundaries.md](02-outcomes-and-boundaries.md) (`411c8dc582f3`) and [03-acceptance-questions.md](03-acceptance-questions.md) (`0a52669787cb`), which records D2 from Pablo's direction as relayed by the lead. Both are drafts that no one has accepted.
- Also read, unchanged at `0ec542d`: Planning's proposal 08 (`5d662f6a6361`), scope 09 (`0c91e12fb374`), criteria 10 (`d74d2255010a`) and blockers 11 (`6258d2911672`); Context 13 (`e3237339e5f7`); `server/provider.py` (`8cdf5a5ac123`).

## Why it matters, and the outcome

A reason Planning can quote, written by Purpose from the documented problem and D2: *"The owner already keeps much of their life in Google Drive folders and keeps them consistent with LifeBuckets by hand. Sprint 006 lets the owner give LifeBuckets read access to exactly the Drive resources they choose, and nothing else, and take it back at any time. It is the first step toward one place that draws on what the owner already keeps."*
This reason is not in Pablo's own words; it rests on [01-purpose.md](01-purpose.md) and Context 13. The outcome the sprint delivers is the controlled connection and a visible read (question 8). Linking Drive material to life areas is not decided and not in this sprint.

## Planning's exclusions

- **No Drive writes: confirmed.** D2 covers read access only, and nothing was decided about writes, so they are outside the purpose. S006-READ-ONLY (AC08) already enforces this.
- **No Assistant use of Drive content: confirmed.** D1, whether the Assistant belongs in the purpose at all, is still open. Its instructions say "You have no access to the user's life map or personal data", and passing it Drive content would also send that content to its model provider. Scope 09 already leaves "Assistant chat and its provider" untouched.

## Gaps and the required amendment

- **Missing:** no commitment makes the Assistant exclusion observable. AC01 says the Assistant never *triggers* a Drive request; nothing says Drive content never *reaches* it.
- **A1** (owner: 04, recorded by Planning): add to AC08, or as a new commitment, that Drive content and metadata go only to the signed-in owner and never to the Assistant or its model provider. This falls within the criteria refinement Pablo already allowed; the scope does not change.
- **Ambiguous, for 03 and 05:** whether approving a folder also approves files added to it later. Either answer satisfies D2, provided the owner can see what each approval covers.
- **No contradiction found.** The stored objective rewords Pablo's goal without changing its meaning, and all twelve commitments respect D2 and the Personal constraint. The four delivery commitments trace to the existing regression gate, Pablo's hosted check and ASFG rules; Purpose has no objection to them. No Purpose page needs to change.

## Could a smaller scope meet every commitment?

From Purpose, no commitment can go: each traces to a constraint above or to an existing workflow. Purpose requires no particular page, route or stored approval list. Approval held by Google, with the owner choosing files in Google's own picker under a per-file scope, satisfies "only what the owner approves" as well as a list kept by LifeBuckets does. That might let 05 drop the stored list; 05 decides, and the option was not checked against Google's current documentation.
None of the 36 paths adds a write, Sheets or Assistant capability, judging by scope 09's descriptions. Purpose would object to any path that did.

## Downstream effects

- 03: show what each approval covers and what the owner sees after a read. The Assistant takes no part in any Drive scenario.
- 04: write A1. Map question 8 to AC03 and AC10.
- 05: the purpose needs no Drive write scope, and the Assistant's path must not receive Drive content.
- 07: quote the reason above, labelled as Purpose's draft, and record A1. Pablo has no decision to make for Purpose: D1 still blocks the Purpose from being ready for acceptance, but not this sprint while A1 holds.

## Correction round, 30 November 2026

Pablo chose Google's Picker with the `drive.file` scope and the stored-token design. This respects D2: Google's grant also allows changing the picked files, but LifeBuckets never does.
Checked, uncommitted drafts: 03's [SC-08](../03-system-model-and-use-cases/14-scenario-connect-google-drive.md) (`59cf983ac5a8`) now warns, before Connect, that Google's consent screen may describe changing the picked files. 04's [criteria](../04-benchmarks-and-eval-strategy/11-sprint-006-drive-criteria.md) (`11d2c3f98054`) name `drive.file` in AC02, enforce read-only in AC08 and cover A1 in AC12. AC07 keeps the refresh token on the server, and AC05 deletes it with every approval on disconnect.
Still a note for 05 and 11: in Google's Testing status, refresh tokens expire after 7 days, which would undercut "connect once".

Verdict: `ALIGNED`
