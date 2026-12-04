# Fixture seeding

[Source: seed.mjs](seed.mjs) prepares synthetic data for local review and the browser suites, against the emulators and the simulated tracker only.

```mermaid
flowchart LR
    s["seed()"] --> auth["Auth emulator:<br/>owner, other, fresh, unverified, matrix"]
    s --> links["Firestore emulator, lifebuckets-links:<br/>owner, other, matrix linked"]
    r["resetTracker()"] --> sim["Python /api/tracker/simulated:<br/>reset, taxonomy Daily tab for owner and other"]
    t["taxonomy.json<br/>docs/08-low-level-design/"] --> r
```

*Figure: Accounts and links go to the emulators; spreadsheets go to the Python server's simulation.*

## Exports

| Name | Contract |
| --- | --- |
| `assertLocal(env)` | Throws unless the project is `demo-lifebuckets` and both emulators are on loopback. |
| `seed()` | Creates or updates the accounts with the password `password` (Pablo's choice, 4 December 2026: easy to remember; the accounts exist only in the local emulator); every email is verified except `unverified`. `other` gets the display name "Zoë Example" (`DISPLAY_NAMES`), so its avatar shows Z; the others have none and show their email's initial. Then `resetLinks()`. |
| `resetLinks()` | Replaces every link record with those of `owner`, `other` and `matrix`. |
| `trackerTabs()` | A Daily tab from the taxonomy: 7 categories and 49 buckets, sub-buckets `A1a` and `A1b` (the canary row `Canary-Row-7f3a`), a blank row, an unknown value in `B9`, and Current Focus on A1 and C8. |
| `resetTracker()`, `setTabs`, `setOwner`, `setFailure`, `report` | Thin calls to the test-only simulated routes. |
| `sheetId(name)`, `sheetLink(name)`, `CANARY_ROW`, `CANARY_TOKEN`, `HEADER` | Shared fixture names. |

## The taxonomy path fix

It reads `docs/08-low-level-design/taxonomy.json`, where the file is, instead of the missing `docs/08-specifications-as-code/taxonomy.json`, and checks for 7 categories and 49 luckets. Running `node scripts/fixtures/seed.mjs` directly seeds the emulators; it exits 1 with a message if they are not local.
