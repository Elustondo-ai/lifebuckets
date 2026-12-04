# Uncertainties, assumptions and handoffs

This page lists what the package could not settle, what it assumed, and which findings belong to other specialists.
Each handoff is a proposal for that stage's owner. Nothing here was changed outside this folder.

```mermaid
flowchart LR
    ctx["01 Context<br/>this package"]
    p02["02 Purpose<br/>Is the Assistant in scope?"]
    p05["05 Architecture<br/>real structure, unpinned widget,<br/>single-instance state"]
    p07["07 Planning<br/>stale registry and README,<br/>open decisions status"]
    p08["08 Detailed Design<br/>LB-004, data fields, write path"]
    p09["09 Build and Test<br/>broken taxonomy path,<br/>tests not run, companions"]
    p11["11 Operations<br/>test tools in image, deploy branch,<br/>env example, release history"]
    p00["00 Governance<br/>receipts, old docs tree,<br/>independent review"]
    ctx --> p02
    ctx --> p05
    ctx --> p07
    ctx --> p08
    ctx --> p09
    ctx --> p11
    ctx --> p00
```

*Figure: Where each finding should go next. The coordinator decides the actual routing.*

## Main uncertainties

- **Is production running this code?** The release commits are missing from this repository, so the deployed version cannot be matched to `5737a9b`.
- **What does production look like today?** Every cloud fact here (region, rules deployment, Cloud Run revision, Hosting release) comes from September 2026 records. Nothing was inspected live.
- **Do the tests pass?** Dependencies are not installed in this worktree, and nothing was run. The broken taxonomy path suggests the end-to-end suite would fail.
- **What do the colors mean?** OD-01 is still open, so condition and action carry no agreed meaning.
- **Where does the word "lucket" come from?** The prior context defines a lucket as an area with its own condition, attention and activities, but never explains the word. A blend of "life" and "bucket" is a guess.
- **What urgency ranking does the tracker use?** Sprint 002 evidence mentions "legacy urgency rankings" for colors, but no document records them ([how the owner works today](13-how-the-owner-works-today.md)).

## Assumptions

- The September documents are the latest statements of intent; no newer source exists outside the repository.
- The owner named in the operations records is the only real user.
- The two screenshots are representative, except that the map now shows the Assistant link.

## Handoffs

| To | Proposal |
| --- | --- |
| 02 Purpose | Decide whether the GPT Assistant is part of the purpose. The intent still excludes AI automation. |
| 05 Architecture | Document the structure actually built (`client.ts` store, `LifeMap`, `ColorPicker`, chat server), the runtime `chatkit.js` dependency and the single-instance state limit. |
| 07 Planning | Update the sprint registry and README status. Re-check which open decisions Sprint 002 and later settled in practice. |
| 08 Detailed Design | Revise LB-004 and LB-011, the unused `currentFocus` and `updatedAt` fields, and the missing server write path. |
| 09 Build and Test | Fix or confirm the broken taxonomy path, run the suites, and add the missing source companions (no `.md` sits beside any source file). |
| 11 Operations | Remove test packages from the production lock, fix the hard-coded release branch, add `VITE_CHATKIT_DOMAIN_KEY` to `.env.example`, and recover the release history. |
| 00 Governance | Decide whether to record exact-hash receipts for this package in `.asfg/document-reviews.json` (not recorded, because this assignment allowed writes only in this folder), the future of the old `docs/01-`–`12-` tree, and how to get independent review. |
