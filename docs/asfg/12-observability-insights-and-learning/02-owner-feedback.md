# What the owner reported after each release

Between 11 and 13 September 2026, LifeBuckets went to production four times. All the feedback on record comes from one person, Pablo. It was given in the sprint chat while the release was happening, and an agent wrote it down. No record exists of how the app was used after 13 September.

```mermaid
flowchart LR
    r1["11 Sep<br/>Personal production<br/>map with real luckets"]
    r2["12 Sep 05:27 UTC<br/>Sprint 003<br/>status matrices"]
    r3["12 Sep 18:10 UTC<br/>Sprint 004<br/>GPT Assistant"]
    r4["13 Sep<br/>Sprint 005<br/>dictation"]
    f2["Asked for gray surfaces,<br/>a shared left edge, compact rows"]
    f3["Reported that<br/>all works well"]
    o1["Signed-in reads waited<br/>on a passkey challenge"]
    o2["Never checked live: new color edit,<br/>offline restart, fresh sign-in"]
    o4["Microphone check by Pablo:<br/>no result recorded"]
    r1 --> r2 --> r3 --> r4
    r2 --- f2
    r3 --- f3
    r1 -.- o1
    r2 -.- o2
    r4 -.- o4
    classDef open fill:#fef3c7,stroke:#b45309,color:#1f2937
    classDef said fill:#dbeafe,stroke:#1d4ed8,color:#1f2937
    class o1,o2,o4 open
    class f2,f3 said
```

*Figure: Blue boxes are Pablo's feedback; amber boxes are checks the records leave open. Times come from the Hosting release records.*

## What the records report

- **11 September, personal production.** Pablo chose Google sign-in, the 49-lucket structure with blank colors, and the Montréal region. The page loaded, but signed-in reads, color saving and reopening offline waited on a passkey challenge (deployment record: `docs/11-operational-reality/production-deployment-2026-09-11.md`). The next day's release shows signed-in reads working.
- **12 September, Sprint 003.** After reviewing locally, Pablo asked for three visual changes: gray surfaces, a shared left edge for the matrices, and compact rows ordered circle, square, code, name. All three went into the same sprint, and the left-edge change also updated the sprint plan and acceptance wording (validation: `docs/09-build-and-test/sprint-003-validation.md`). Live checks covered the owner's data and the new layout, and pending local colors survived the update. New color edits, offline restart and a fresh Google sign-in were not tried in production (release: `docs/10-qa-review/sprint-003-release.md`, deployment: `docs/11-operational-reality/production-deployment-2026-09-12.md`).
- **12 September, Sprint 004.** Pablo used the hosted Assistant, saw real GPT answers and "reported that all works well". Pablo then asked for the merge into `dev` (review: `docs/10-qa-review/sprint-004-review.md`). The same check found 18 color changes on that device still not sent to the server.
- **13 September, Sprint 005.** Deployed, with the microphone visible. Pablo's check of permission, capture, editing and sending is listed as pending, and no later record exists (deployment: `docs/11-operational-reality/sprint-005-hosted-deployment.md`). The ChatKit microphone button has no accessible name, and LifeBuckets cannot fix that inside the widget's iframe (validation: `docs/09-engineering/sprint-005/validation.md`).

## What this suggests

*Interpretation.* The feedback loop is quick and personal, and it focuses on how the screens look. It says little about everyday use, reliability or data safety. Because the reviewer is also the only user, one quiet week means nothing either way: no data is collected to show whether the app is used at all.

*Sources.* Paths under `docs/` outside `docs/asfg/` are old records, cited as they stood at commit `5737a9b`. To read one, run `git show 5737a9b:<path>`.
