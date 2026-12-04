# Actual: what release 1 shows about the design

Here is what we can actually show. The hosted app runs release 1, and the design works there for Pablo's own account. He shared his tracker with the server's identity and linked it. The server checked ownership, stored the link and added the LifeBuckets tab, and the map matched his Daily tab. Seven single-cell color writes read back from the sheet.

That also settles the first condition on page 17. The server's identity got a token with the Sheets and Drive scopes; otherwise none of that would have worked.

The safety pieces we could see hosted hold too. An anonymous call to the tracker endpoint gets 401, before any Google call. A readback of the cloud setup shows the identity's only project grant is limited to the links database, and there are no keys.

What we haven't seen hosted is the part that matters most with many users: a second account linking its own copy and being refused Pablo's tracker. Close day hasn't run on a real sheet either. Both pass in the test suites with a simulated Google, but that's not the same as seeing them live. The six screen fixes are built and tested but not released.

## Fine print

- Hosted evidence: release 1 of 2 December 2026, commit `c272413`, Cloud Run revision `lifebuckets-chat-00003-rx7`, Hosting `a8fcfb09f93974bc`. Observed by Pablo and by 00's read-only checks, as reported in 00's [Sprint 006 review](../../../../../00-governance/01-sprint-006-sprint-review.md) (AC01, AC02, AC05 to AC07, AC09 to AC12) and 11's [page 16](../../../../../11-operational-reality-devops-and-user-acceptance/16-sprint-006-tracker-release.md).
- Scoped token: inferred by 11's page 16 from the stored link and the writes; no separate record.
- Suites: 10's runs at `7a92fb4`, as 00's review reports: unit 35/35, Python 198/198, rules 4/4, production config 3/3, browser 32 passed and 1 skipped. 00 did not re-run them, and 10 is an AI reviewer that did not build the change.
- Unknown hosted: the second account (AC15 steps 5 and 6), Close day and overnight (AC15 step 3), offline on a device, AC16 to AC19.
- Draft status: 00's review page was uncommitted at the snapshot.
- Architecture read only; 05 ran nothing and inspected no cloud resource.
