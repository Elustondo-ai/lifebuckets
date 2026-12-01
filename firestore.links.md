# Tracker link database rules

[Source: firestore.links.rules](firestore.links.rules) are the Security Rules of the `lifebuckets-links` Firestore database, which keeps each user's tracker link (`links/{uid}`) and each sheet's account (`sheets/{sheetId}`).

```mermaid
flowchart LR
    b["Any browser, signed in or not"] -->|"denied"| db[("lifebuckets-links")]
    s["Cloud Run server<br/>(server library, IAM grant on this database only)"] -->|"read and write"| db
```

*Figure: Only the server reaches the link database.*

The rules deny every read and write. Server libraries bypass Security Rules, so the server's access rests on its IAM grant, `roles/datastore.user` with a condition on this database alone, which [deploy.py](scripts/chatkit/deploy.md) applies. Keeping links out of the default database means that grant cannot reach anyone's life map (05's condition 2).

`firebase.json` lists this file for the `lifebuckets-links` database; `deploy.py` deploys it with `--only firestore:lifebuckets-links`. Locally, [inside.mjs](e2e/inside.md) loads it into the emulator, and [ownership.test.mjs](tests/rules/ownership.test.md) proves that browsers are refused.
