# SPRINT-012: test accounts, and Pablo's first production close under D3

This page answers 11's second and third questions on 07's [page 42](../07-planning/42-sprint-012-owner-questions.md). The consent screen and client are on [page 23](23-sprint-012-oauth-consent-and-client.md).
**Status.** ASFG-11, 11 December 2026. Proposed; no account was created or changed. Account names and emails stay out of every record.

## Disposable accounts

| Identity | What it is | Used for |
| --- | --- | --- |
| **T1, new user** | The Google test account Pablo created on 4 December 2026 for new-user testing | Dev: Register, Start locally, Connect a folder (D6 snapshot upload), Close into a copy, Close account (R4). This is the brief's walkthrough. |
| **T2, second identity** | A new consumer Google account that Pablo creates for this sprint, with no tracker | Dev: 06's refusal check, where T2 can't reach T1's folder, copy or tracker |
| **Owner** | Pablo's main account, the dev owner, with his DEV tracker copy | Dev: the D3 rehearsal of an existing linked user's folder step ([below](#pablos-real-tracker-and-d3)) |

- **Testing status.** On dev, add all three as test users while the consent screen is in Testing, which allows 100 test users per Google docs.
- **Production.** One smoke run with T1 after the release (Register, connect a folder, then Close account). No other test accounts.
- **Rules.**
  - No real data goes into T1 or T2.
  - Agents never type passwords; Pablo signs in.
  - Records name T1 and T2 only by these labels.
  - After the sprint, Pablo can remove the app's access from each test account in its Google Account settings.

## Pablo's real tracker and D3

Today his production tracker is shared with the runtime account. Under D3, his first production Close day after the release asks him for a folder before it closes.

1. **Rehearse on dev first.** Use the Owner identity and the DEV tracker copy on the same path: an existing linked user, the folder step, then copy, verify and reset. This is also evidence for 04's close-recovery rows.
2. **Back up before the production release.** Pablo makes a copy of the real tracker (File → Make a copy) and notes its version-history point. The existing History and History-Legacy tabs stay untouched (D3).
3. **Pick a day with time.** Release production by hand on a day Pablo can close with attention, not before a trip.
4. **The folder step.** He picks or creates a folder in his own My Drive. Under `drive.file` the app reaches only files it created or that he picked. So whether the existing tracker must also be picked, or is copied into the folder (D6), is an open question for 05. 06's proof shows that picker access works.
5. **Check after the close:**
   - the History folder holds that day's copy, with its formatting, tabs and formulas;
   - the tracker is reset;
   - the server log for that close shows `code=ok`.
6. **Keep the old sharing** with the runtime account until two good closes. Removing it afterwards is Pablo's choice, and **UNVERIFIED** as safe until 05 confirms that the server no longer needs it.
7. **Rollback:** go back to the previous production release (pages 05 and 16), which still closes into the History tab.

**Lesson already seen on dev (11 December, [page 25](25-sprint-010-dev-use-record.md)):** Close day stopped twice with `history_layout` on an old History tab, until Pablo renamed it. D3 retires the History-tab close, but the rehearsal should still include a tracker with legacy tabs.
