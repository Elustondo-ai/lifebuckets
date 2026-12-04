# Actual: five of twelve scenarios seen hosted

What demonstrably works? I sorted the twelve scenarios by the strongest evidence each one has.

Five were seen on the hosted app, release 1, commit `c272413`, on 1 December. Pablo linked his tracker (k), and the server added its LifeBuckets tab. The map matched the Daily tab (a). Color changes landed in the sheet (b). A sheet edit showed after a reload (c). The open day, 1 December, was stored (g).

The other seven pass only in 10's test suites at `7a92fb4`, against a simulated tracker: the conflict refusal (d), a second account with its own tracker (e), an unusable sheet (f), a day left open overnight (h), Close day (i), a refused link (j) and the offline copy (l). Nothing fails. On the hosted app, these seven are unknown.

One gap is my own. Stage 03's pages lag the code. Page 16 still says "proposed, not built". The use-case catalogue and the model diagram don't list UC-11. Page 16 also predates the six screen fixes: the numbered link steps, the user's own initial in the avatar, and the Assistant link shown only to the owner.

## Fine print

- Hosted evidence: 00's [sprint review](../../../../../00-governance/01-sprint-006-sprint-review.md), rows AC01 to AC07 and AC15, and 11's [page 16](../../../../../11-operational-reality-devops-and-user-acceptance/16-sprint-006-tracker-release.md) for release 1 (Cloud Run revision `lifebuckets-chat-00003-rx7`). "Seven one-cell writes read back" was 00's check; "a color in the sheet" was Pablo's.
- Suite evidence: 10's [screen-fix review evidence](../../../../../10-document-review-and-release/sprint-006-screen-fixes-review-evidence.md) at `7a92fb4`: unit 35/35, Python 198/198, browser 32 passed and 1 skipped (it needs the hosted app).
- Scenario-to-criterion mapping is 03's reading of 04's [page 14](../../../../../04-benchmarks-and-eval-strategy/14-sprint-006-tracker-criteria.md): (d) is in AC05, (e) and (j) in AC01 and AC10, (f) in AC12, (h) in AC06, (i) in AC07, (l) in AC08.
- Draft status: 00's sprint review and 07's [review report](../../../../../07-planning/sprint-006-review-report.md) were uncommitted at the snapshot.
- Limits: 03 re-ran no suite and opened no hosted page. The screen fixes in `7a92fb4` are not released.
