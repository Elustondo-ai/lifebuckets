# SPRINT-013 phase 2: the gate verdict for Pablo

Status: 07, 15 December 2026. **Accepted by Pablo the same day: "Accept all nine"** ([page 46](46-sprint-013-pablos-decisions.md)), so every decision below holds as recommended, and the build starts. Q16 is done: 00 removed dev's viewer role at about 20:57 UTC, and dev answered normally. As 06's [page 21](../06-viable-proof-of-concept/21-sprint-013-proof-gate-and-options.md) and 04's S013-AC32 require, it joins 06's results ([page 24](../06-viable-proof-of-concept/24-sprint-013-phase-1-results.md) `c1c3e4cb08ca`, [page 27](../06-viable-proof-of-concept/27-sprint-013-phase-1-results-d-to-g.md) `79d7213dc312`), 04's per-criterion check (15 December, on 06's results and 11's [page 33](../11-operational-reality-devops-and-user-acceptance/33-sprint-013-phase-2-gate-evidence.md)) and 05's design consequence. All three owners say **go, with conditions**. It is a recommendation, not acceptance.

```mermaid
flowchart LR
    r["06: results,<br/>go with conditions"] --> v{"07: verdict"}
    e["04: AC24 to AC31 pass,<br/>Pablo's part remains"] --> v
    c["05: no blocker,<br/>build conditions"] --> v
    v --> p["Pablo: Accept<br/>all nine"]
    p -->|"go"| b["Phases 3 and 4:<br/>the build"]
    p -->|"no-go"| alt["Options on<br/>06 page 21"]
```

*Figure: Three owners feed one verdict. Pablo decides each line below, one at a time through 00. Pablo's four non-negotiables held throughout.*

## 04's check against the criteria

| Criterion | 04's check (15 December) |
| --- | --- |
| AC24, dev only, T1 and T2 | **Pass** on [11 page 33](../11-operational-reality-devops-and-user-acceptance/33-sprint-013-phase-2-gate-evidence.md): `00016-jgk` serves `a938046` with the proof for T1 and T2 only; production still `00003-rx7`. The 10 known SPRINT-012 failures remain, with no new one; the switch-off is checked at sprint close |
| AC25, the keyless integration account | **Pass**, with one recorded deviation: no key, no project role, Token Creator for the runtime identity only, every token mint from it, and no code, token, secret, email or file ID in 755 log entries. The deviation: the proof client's first secret appeared in a screenshot; it is deleted |
| AC26, `openid` and `drive.file` only | Pass, with one recorded deviation: E ran while Pablo stayed signed in to Google, which doesn't change what E shows |
| AC27 and AC28, A, B and C1 | Pass. C1 answers the central unknown: no Picker is needed |
| AC29, F4 | **Pass, with a condition**: both halves of the code review found no email comparison and none across namespaces. Row 13, a different account, never ran live; 04's condition is decision 2 |
| AC30, F1 to F3, F5 and F6 | Pass. F3's clause that T1's grant still reaches the moved file is moot under Q9b |
| AC31, G | Passes, G6 in substance. 00 holds the screenshots outside the repo, since they show test accounts' emails: G5's Linked apps after the removal, and G2's share dialog before the run. G2's after-state is the run result (removed) plus Pablo's words, "lifebuckets is gone" |
| AC32 and AC20, the gate | AC24 to AC31 all pass. **Only Pablo's part remains:** the verdict, AC29's condition and the recorded deviations, then 11's clean-up with Pablo's yes (the D4 folder, dev's temporary viewer role). AC20: no blocker, no material change |

## 05's design consequence

No blocker and no material change: the integration account for other files, the member's grant for the tracker, the four steps. New build conditions: a refused callback revokes only when the subject matched and the member holds no stored grant, never on `account_mismatch`, which closes 04's row 13 concern; four-step consent always asks again; the copy warns that moving the folder can drop the share, and names the box to tick. google-verification confirmed (15 December) that Google documents a revoke as ending every scope of the project, sign-in included, so `scope_missing` never revokes either. **T19**, new: the walk skips a limited-access folder another person made in the root, with its subtree, with a unit test and a dev check.

## Pablo's decisions, all accepted as recommended on 15 December

1. **Phase 2:** go, so the build (phases 3 and 4) starts with 05's conditions (Rec.); or no-go, with page 21's options.
2. **Row 13:** carry it into the build: 05's no-revoke-on-mismatch rule built, a unit test, and one Guest-window run on dev before phase 7 showing `account_mismatch` and T2's stored grant still refreshing (Rec.); or accept AC29 on its own words alone.
3. **Four recorded deviations:** E while signed in to Google (AC26), the proof secret in a screenshot, now deleted (AC25), the forced C4b mismatch run skipped, and G6 in substance. Accept all four, as 04 does (Rec.).
4. **C4:** C4b with 09's named-range fix, then one more run with the forced mismatch, after LB013-root is shared again and T1 connects again, together with T19's two-case dev check once 09's skip is on dev, by 06's [page 29](../06-viable-proof-of-concept/29-sprint-013-c4b-rerun-and-t19-check.md) (Rec.). If it still differs, the old tracker stays active and Pablo decides. C4c loses formatting and the chart.
5. **Clean-up timing:** the build starts once AC32's read-only evidence is in, and the clean-up waits for C4b's run and row 13's run, which need the test folders and T2 (Rec.); or clean up now and set up again later.
6. **AC30's F3 clause:** record it as void under Q9b, without restarting the sprint (Rec.).
7. **Q16:** remove `roles/firebaseauth.viewer` from dev's runtime account now, since the claim check is verified (Rec.).
8. **Q17, the D4 folder:** leave it until the clean-up, then the account trashes it with Pablo's yes (Rec.).
9. **The exposed `:2` secret:** keep it until a real Drive connect works on `:3` through the regular app, with no full-Drive consent, then delete it with Pablo's yes (Rec.).

**Owners' steps, no decision needed:** 11's reads are done, and the proof client's exposed first secret is deleted; 00 confirms the G2 and G5 screenshots; 09 builds to the spec's refusal names (the proof's `owner_unverified` and `folder_not_owned` both become `not_folder_owner`) and drops step A's `emailAddress` field.
