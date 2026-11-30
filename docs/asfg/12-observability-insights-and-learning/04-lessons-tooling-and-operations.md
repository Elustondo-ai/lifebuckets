# Lessons from Sprints 001–005: tooling and operations

These lessons come from the corrections and limits the sprint records report, the same way as the [delivery lessons](03-lessons-delivery-and-verification.md). They concern the development machine, the tests and running the app in production.

```mermaid
flowchart LR
    s1["Sprint 001"]
    s2["Sprint 002"]
    p0["Production setup<br/>11 Sep"]
    s3["Sprint 003"]
    s4["Sprint 004"]
    l5["L5 First calls to new<br/>cloud resources fail"]
    l6["L6 The local machine<br/>keeps getting in the way"]
    l7["L7 Assert what<br/>the user sees"]
    l8["L8 Updates wait for every tab;<br/>clearing data loses edits"]
    l9["L9 Assistant cost<br/>is not measured"]
    p0 --> l5
    s4 --> l5
    s1 --> l6
    s3 --> l6
    s4 --> l6
    s1 --> l7
    s2 --> l7
    s4 --> l7
    s3 --> l8
    s4 --> l8
    s4 --> l9
```

*Figure: Each arrow means that sprint's records show the lesson. Paths under `docs/` outside `docs/asfg/` are old records at commit `5737a9b`; read one with `git show 5737a9b:<path>`.*

## L5 — First calls to new cloud resources fail

On 11 September, the owner-record script hit a credential-format error and then a missing quota project. Both were corrected before any record was written (deployment: `docs/11-operational-reality/production-deployment-2026-09-11.md`). In Sprint 004, the first Cloud Build returned "permission denied" right after the APIs were enabled. An unchanged retry succeeded without granting broader roles (deployment: `docs/11-operational-reality/sprint-004-hosted-deployment.md`).
*Suggests:* when a first call fails, check the setup and retry before widening permissions. The team already worked this way.

## L6 — The local machine keeps getting in the way

The sandbox blocked local servers on loopback in Sprints 001, 003 and 004 (twice in 004). Node 26, outside the supported 22–24 range, was in use in Sprint 001 until Node 24 replaced it, and Sprint 003's tests ran on it (Sprint 001: `docs/09-build-and-test/sprint-001-test-report.md`, Sprint 003: `docs/09-build-and-test/sprint-003-validation.md`). Sprint 004 also hit a missing browser cache and a leftover test account (hosted validation: `docs/09-engineering/sprint-004/hosted-validation.md`, validation: `docs/09-engineering/sprint-004/validation.md`).
*Suggests:* a preflight that checks the Node version, ports and caches would save a rerun most sprints.

## L7 — Assert what the user sees

A test that watched network events missed the Assistant's replies; the fix was to check the rendered messages. Screenshots had to wait for the widget's animation, and mixed time-zone timestamps broke message ordering (Sprint 004: `docs/09-engineering/sprint-004/validation.md`). Escape lost keyboard focus (Sprint 002: `docs/09-build-and-test/sprint-002-report.md`), and the app waited forever for an evicted cache while the browser reported it was online (Sprint 001: `docs/09-build-and-test/sprint-001-test-report.md`).
*Suggests:* tests found real defects when they checked the screen and the user's experience.

## L8 — Updates wait for every tab, and clearing data loses edits

A new version waits until every LifeBuckets tab is closed. The records repeat one rule: never clear site data to force an update, because unsent edits would be lost (Sprint 003: `docs/10-qa-review/sprint-003-release.md`, Sprint 004: `docs/10-qa-review/sprint-004-review.md`). This is tied to [L3](03-lessons-delivery-and-verification.md#l3--unsent-edits-pile-up-with-no-path-to-the-server).

## L9 — Assistant cost is not measured

The local real-GPT test had a US$0.10 budget, but the test tool does not count tokens. Production billing was "not measured" (Sprint 004: `docs/11-operational-reality/sprint-004-hosted-deployment.md`). Dictation adds paid transcription. This lesson rests on one sprint, but the gap is still open.
