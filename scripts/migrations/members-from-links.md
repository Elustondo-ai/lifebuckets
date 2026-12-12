# Members from links: SPRINT-012's one-time migration

[Source: members-from-links.py](members-from-links.py) is the script 11 runs once per environment, with the list of linked users Pablo approves (05's page 25; 08's task table, T2).

```mermaid
flowchart LR
    a["approved.json<br/>uid → email, kept<br/>outside the repo"] --> s["members-from-links.py<br/>--project, --apply"]
    l[("links/{uid}")] --> s
    s -->|"approved"| m["allowlist/{email}<br/>members/{uid}: linked_no_folder"]
    s -->|"others, with --retire-others"| f["former_links/{uid}: a date only"]
```

*Figure: Each approved linked user becomes a member who keeps their link; everyone else is skipped by default.*

- **Arguments:** `--project` is one of the two hosted projects, `lifebuckets-bd43d` or `lifebuckets-dev`; `--approved` is a JSON file mapping each approved uid to its Google email; `--apply` writes; `--retire-others` replaces every link not approved by a marker holding only a date, which makes `GET /api/registration` answer `formerLink: true`.
- **Dry run by default.** Without `--apply` it reads the real links and members, then runs the same steps on an in-memory copy, so nothing reaches the database.
- **Output:** one line per uid, `migrated`, `already_member`, `skipped` or `retired`, plus a count of approved uids with no link. No email or sheet ID is printed.
- It reads and writes only the `lifebuckets-links` database, with the credentials of whoever runs it.

The steps are `server.membership.migrate`, tested in [test_membership.md](../../server/tests/test_membership.md).
