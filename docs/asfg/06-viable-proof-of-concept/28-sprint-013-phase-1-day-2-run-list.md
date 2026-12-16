# SPRINT-013 phase 1, day 2: run list

Pablo paused the phase 1 session at about 02:45 UTC on 15 December 2026. Results so far are on pages [24](24-sprint-013-phase-1-results.md) and [27](27-sprint-013-phase-1-results-d-to-g.md). This list finishes the session and folds in the items deferred on day 1. Button names are those on the `/proof` screen. 00 guides Pablo, and 06 reads the results. The stop rules of [page 18](18-sprint-013-hybrid-proof-setup.md) still apply.

**State at the pause:** T1's LB013-root registration stands, T2 has none, and the proof flag is on for T1 and T2 only. Row 17 hadn't started.

**00's decision, 15 December:** day 1 is finished. 09's six fixes are live on dev and verified (commit `a938046`), so day 2 runs Parts A, B and C in full. Pablo reloads both `/proof` pages first, to get the Mismatch box and D4b.

```mermaid
flowchart TB
    a["Part A: rows 17, 19, 18,<br/>13 in a Guest window, E"] --> q{"09's fixes<br/>on dev?"}
    q -->|"yes"| b["Part B: C4b again,<br/>mismatch, D4b"] --> c["Part C: G, last"]
    q -->|"not yet"| wait["Stop: G waits for B"]
    classDef hold fill:#fef3c7,stroke:#b45309,color:#1f2937
    class wait hold
```

*Figure: Day 2 in order. G removes the shares and grants that Part B needs, so it runs only after Part B.*

## Part A: no new code needed

1. **Row 17.** T1 ticks "Set aside" and presses "Run aside". T2 registers "T2 Inside" by its link: registered. T1 registers LB013-root: `folder_contains_other`. T1 unticks "Set aside" and presses "Run aside": restored. Optionally, T2 presses "Run root": `folder_nested`.
2. **Row 19, before 18.** T2 registers LB013-T2-root, which replaces "T2 Inside". In Drive, T2 moves LB013-T2-root into LB013-root. T2 presses "Run root": `folder_nested`. T1 presses "Run discover": T1's items don't include LB013-T2-root or New Sheet. T2 moves LB013-T2-root back to My Drive.
3. **Row 18.** T1 sets Scan limit to 1 and registers LB013-root: `folder_too_large`. Then T1 clears the scan limit.
4. **Row 13, in a Chrome Guest window** signed in to Google as T1 and T2. Pablo signs in to the dev site as T1, opens `/proof`, presses "Connect" and picks T2 at Google: `account_mismatch`, and Status still shows the first grant. Then Pablo closes the Guest window.
5. **Row 20, E.** In T1's profile, Pablo signs out of Google, opens `/proof` in a new window, and presses "Run E1", "Run E2" and "Run E3": all pass, with a token minted on the server and two scopes only. Pablo then signs T1 back in to Google.

## Part B: only once 09 says its fixes are on dev

6. **C4b again,** after 09 fixes the restore step (05's page 49): "Run C4b", expected to pass. 06 needs the kept rows.
7. **Mismatch check:** tick "Mismatch C4b" and press "Run C4b": a mismatch, the copy marked, nothing deleted.
8. **C4c,** only if C4b still mismatches. Without a pass, Pablo decides at the gate.
9. **D4b,** "Run D4b": the account makes one Sheet in the root. Any refusal passes, with its reason (403 `storageQuotaExceeded` expected). A success is a finding: the Sheet is kept, and the account trashes it only after Pablo's yes.

## Part C: G, last

10. **Row 21, G1.** In Drive, T1 removes the integration account from LB013-root's sharing. T1 ticks "Repeat G1" and presses "Run G1": stopped within 10 minutes. Optionally, T1 looks at "D4 folder" in Drive and takes a cropped screenshot. Then 11 trashes it as the account, with Pablo's yes.
11. Skipped: 09's G3 fix is on dev, so G3 runs after G1 with no re-share.
12. **Row 22, G2.** T2 presses "Run G2" and screenshots LB013-T2-root's sharing.
13. **Row 23.** T1 presses "Connect a second time" and approves; this consent also gives 05's claim check. "Run G3": the first refresh is refused, and the second is recorded. T1 presses "Connect", approves, then "Run G4".
14. **Row 24.** In Google Account, Security, third-party connections, T1 removes "LifeBuckets hybrid proof" and screenshots it. "Run G5": refused.
15. **G6.** The account is still unshared from G1, so T1 just presses "Run G6": nothing reached.

**After the session:** day 2 ran from 19:01 to 20:27 UTC. Pablo skipped row 13 and the forced mismatch run, and 00 simplified E's sign-out. Results are on pages 24 and 27, with 06's go or no-go recommendation at the end of page 24. Cleanup is 11's S13.
