# Handoffs and open questions

Moving the ChatKit proof turned up findings that other stages own. Each row is a proposal for that stage's owner, and nothing outside this folder was changed. Several repeat or extend the [Context handoffs](../01-context-and-domain-analysis/12-uncertainties-and-handoffs.md), and the overlap is marked.
The coordinator decides the actual routing.

```mermaid
flowchart LR
    poc["06 POC<br/>ChatKit proof"]
    poc --> p02["02 Purpose<br/>Assistant scope, data to OpenAI"]
    poc --> p05["05 Architecture<br/>unpinned widget, one-process state"]
    poc --> p07["07 Planning<br/>register Sprint 004"]
    poc --> p09["09 Build and Test<br/>phone keyboard, test counts"]
    poc --> p11["11 Operations<br/>release script on proof branch"]
    poc --> p12["12 Observability<br/>actual cost"]
    poc --> p00["00 Governance<br/>proof to production,<br/>old POC folder"]
```

*Figure: Where each finding from this migration should go next.*

## Proposed handoffs

| To | Proposal | Also raised by 01 |
| --- | --- | --- |
| 02 Purpose | Decide whether the Assistant, which started as a proof, is part of LifeBuckets' purpose, and whether sending chat text to OpenAI is acceptable. | Yes, scope |
| 05 Architecture | Record that the widget's `chatkit.js` loads unpinned at runtime and that chat state lives in one process. Adopt or move the ChatKit mockup. | Yes, both |
| 07 Planning | Register Sprint 004 ("chatkit-poc") in the sprint registry, noting that the proof was released to production in the same sprint. | Yes, stale registry |
| 09 Build and Test | Run the physical phone keyboard check the plan required. Confirm current Python test counts and the SDK deprecation warnings. | Partly |
| 11 Operations | [`deploy.py`](../../../scripts/chatkit/deploy.py) still accepts only the proof branch `codex/sprint-004-chatkit-poc`. | Yes |
| 12 Observability | Measure what a conversation actually costs. The proof only had a budget. | No |
| 00 Governance | Decide whether code that began as a proof needs a review against production standards. Retire or redirect the old POC README and its broken link. Test scripts write evidence into `docs/09-engineering/sprint-004/` and `sprint-005/`, and page 01 displays one of those files, so deleting the old tree must spare them. | Partly, old tree |

## Open questions

- **Is the deployed code this code?** The release commits in the Sprint 004 records are not in this repository, so the hosted Assistant cannot be matched to `5737a9b`. Context reports the same gap.
- **When did the extra limits arrive?** The conversation, item and request-size limits in the code appear in no Sprint 004 record. Did they come with the proof, the hosted hardening or Sprint 005?
- **Who reviewed the proof?** Every Sprint 004 record names the implementing agent as reviewer. No independent review is recorded.

## Status of this folder

ASFG-06 (POC) proposes these pages for review; no person has reviewed or accepted them. No experiment was run, no code changed, and no receipts were recorded in `.asfg/document-reviews.json` (deferred by Pablo).
