# Actual: release 1 supports U1, U2 and U4; nothing failed

What demonstrably works? Release 1 went live on 2 December. Everything on this slide is as 00 and 11 report it; 06 did not inspect the live system.

Three checks are supported.
U1: Pablo shared his tracker as Editor with the service account, the link was stored, and the server added its LifeBuckets tab. Seven single-cell writes read back. The version-history check, that only that one cell changed, is still to do.
U2: the stored link and those writes show that the runtime identity's token carries the Sheets and Drive scopes, which was 05's first condition.
U4: Pablo saw the map match his Daily tab, and the unit and browser suites cover the rows and the colors.

Two are half shown.
U5: Pablo's own link was accepted, so the ownership check works for an owner. We don't know which path proved it: the owner's email in Drive, or 05's fallback through the permission list. No second account has tried his tracker on the hosted app yet.
U6: a read-back shows one grant, limited to the links database, and no service-account keys. The link survived a reload. Between accounts, isolation is shown only by the test suites so far.

One is unknown. U3: nobody recorded load or write times, so the speed limits from page 11 are untested. No quota error was reported, but that is not a measurement.

Nothing failed. Two limits remain: the six screen fixes are built but not released, and 06 has not yet written the result page that page 11 promised.

## Fine print

- **Release 1:** commit `c272413`, Cloud Run revision `lifebuckets-chat-00003-rx7`, Hosting version `a8fcfb09f93974bc`, 2 December 2026. Source: 11's [page 16](../../../../../11-operational-reality-devops-and-user-acceptance/16-sprint-006-tracker-release.md), "Release 1" and "AC15 hosted check record" steps 1 and 2, which says 11 inspected nothing live.
- **U1, U4, U6:** 00's [sprint review](../../../../../00-governance/01-sprint-006-sprint-review.md), Results rows AC01–AC02, AC05–AC07 and AC09–AC12 (the gcloud read-back of the grant is 00's).
- **U2:** page 16, "What it shows: the stored link and the single-cell writes show the identity's token carries the Sheets and Drive scopes".
- **U5:** the fallback is in 05's [tracker design](../../../../../05-high-level-design-and-architecture/17-sprint-006-tracker-sheet-design.md), "The link and the ownership check". Which path ran is not recorded.
- **Suites:** 10's runs at `7a92fb4`: unit 35/35, Python 198/198, browser 32 passed and 1 skipped. They use a simulated Google.
- **Evidence strength:** reported, not observed by 06. The Drive spike's folder still exists on Pablo's computer, `~/lifebuckets-drive-spike-006`, checked by listing it. Slide: [slide.svg](slide.svg).
