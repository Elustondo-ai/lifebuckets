# SPRINT-013: C4b's re-run and the T19 check

This run list is one short session on deployed dev, as decision 4 of 07's gate verdict sets it ([07's page 53](../07-planning/53-sprint-013-phase-2-gate-verdict.md)). It checks 09's named-range fix with C4b, then runs the forced mismatch that day 2 skipped ([page 24](24-sprint-013-phase-1-results.md), finding 5). Then it runs 05's T19 check in 05's two cases: a limited-access folder that another person makes in a member's root ([05's page 44](../05-high-level-design-and-architecture/44-sprint-013-trust-boundaries.md) and page 45). 00 guides Pablo and picks the date; 06 reads the results. [Page 18](18-sprint-013-hybrid-proof-setup.md)'s stop rules apply, and nothing here records a token, secret, email or file ID. Every result is recorded only: none changes the gate.

**Before the run,** 00 checks each:
- Pablo has given phase 2's go.
- 09's named-range fix and its T19 skip are live on dev and verified, with a step that reports T19's evidence. "Run T19" is 06's name for it, and 09 may choose another. For each named item, it records as booleans: whether the account's listing of LB013-root shows it, whether the account opens it, whether its inherited access reads off, and whether it is in T1's items.
- The proof flag is still on for T1 and T2, and 11's cleanup S13 hasn't started, since this run needs LB013-root, the adopted tracker and T2's Editor share.

```mermaid
flowchart TB
    pre["Pablo's go; 09's fix<br/>and T19 skip on dev"] --> a["A: share again,<br/>connect again"] --> b["B: C4b, then<br/>the forced mismatch"]
    b --> c["C: T19 limited,<br/>no direct share"] --> d["D: T19 shared<br/>with the account"] --> rec["06 records;<br/>cleanup is S13"]
    classDef hold fill:#fef3c7,stroke:#b45309,color:#1f2937
    class pre hold
```

*Figure: The run in order. Amber is the condition that must hold before anything starts. G removed the account's share and T1's grant, so Part A puts both back first.*

## Part A: access back

1. In Drive, T1 shares LB013-root with the integration account again, as Editor.
2. Pablo reloads both `/proof` pages. T1 presses "Disconnect first grant", which clears the record G left (finding 9 on [page 27](27-sprint-013-phase-1-results-d-to-g.md)), and "Disconnect second grant" if Status shows one. T1 then presses "Connect" and approves with the Drive box ticked (finding 12). Status: First grant: Yes.
3. T1 presses "Run root", expecting `root_ok`, and "Run discover"; 06 needs the count.

## Part B: C4b

4. T1 presses "Run C4b". Expected **pass**: every kept item equal, with the copied range renamed (1 renamed, 0 added, 0 left over), the original untouched on all four checks, and the switch still off. 06 needs the full result. If it still mismatches, record it and go on: the old tracker stays active, and Pablo decides C4.
5. T1 ticks "Mismatch C4b", presses "Run C4b", then unticks it. Expected: a mismatch, the copy marked "(not verified)", nothing deleted, the switch off and the old tracker active.

## Part C: T19, limited access with no direct share

6. In T2's Drive, T2 opens LB013-root, makes "T19 folder" there and makes "T19 Doc" inside it. T2 then turns off inherited access on "T19 folder", the setting Google's limited-access guide describes. If Drive doesn't offer it to T2, record that and skip Parts C and D.
7. T2 copies the links of "T19 folder" and "T19 Doc". On T1's panel, "Name item" names them "T19 folder" and "T19 Doc".
8. T1 presses "Run discover", then "Run T19". **Pass:** neither item is in T1's items, and discovery doesn't error. Recorded: whether the account still sees "T19 folder" listed in LB013-root, and whether it opens either item.
9. In Drive, T1 opens LB013-root. Record whether "T19 folder" shows and whether T1 can open it; 05's page 44 assumes not.

## Part D: T19, shared directly with the account

10. T2 shares "T19 folder" directly with the integration account, as Editor.
11. T1 presses "Run discover", then "Run T19". **Pass:** the account opens both items, yet neither is in T1's items, because T1 doesn't own the folder. Recorded: whether inherited access reads off.
12. T1 tries "T19 folder" in Drive again and records the result.

**Stop and tell 05 and 09** if either item is ever in T1's items, or if in Part C the account opens an item while its inherited access is off: the first is a fault in the skip, and the second means Google differs from its guide.

**After the run:** 06 records the results and updates page 24's C4 line. The new copies, "T19 folder" and "T19 Doc" join 11's cleanup S13, and every deletion there needs Pablo's yes.
