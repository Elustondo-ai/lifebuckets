# Sprint 010 R2: suite logs

ASFG-10 repeated every SPRINT-010 suite on 10 December 2026, from 20:52 to 20:55 UTC, at commit `99c9a36` with the code tree clean. These are the unedited outputs, except that the home folder's path is shortened to `~`. No log holds an email address or a token. [The R2 re-check](../../sprint-010-r2-recheck.md) explains them.

| Log | Command | Result |
| --- | --- | --- |
| [Environment](00-environment.txt) | Node, npm, Java, Python, Playwright and macOS versions | Node v24.23.0 |
| [Typecheck](01-typecheck.txt) | `npm run typecheck` | Exit 0 |
| [Build](02-build.txt) | `npm run build` | Exit 0 |
| [Unit](03-unit.txt) | `npm run test:unit` | 110 passed |
| [Production configuration](04-production-config.txt) | `node --test e2e/chatkit/production-config.test.mjs` | 5 passed |
| [Python](05-python.txt) | `server/.venv/bin/python -m pytest server/tests -q` | 340 passed |
| [Rules](06-rules.txt) | `npm run test:rules` | 4 passed |
| [Browser](07-browser.txt) | `npm run test:e2e`, as written | 91 passed, 1 skipped (`hosted.spec.ts`, opt-in) |
| [Summary](summary.txt) | Exit code and start and end time of each command | All exit 0 |
