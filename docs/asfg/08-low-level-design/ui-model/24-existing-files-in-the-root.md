# Accounts: existing files in the root folder

Under the full `drive` scope, LifeBuckets can see files already in the user's root folder, including files it neither created nor had picked. This page says how it finds them, how it tells a tracker among them, what reading and changing one requires, and how it stays inside the root. The root is picked on [page 16](16-connecting-a-folder.md), and its limits are on [page 23](23-drive-access-events.md).

**Status.** ASFG-08's UI Model proposal of 12 December 2026 for SPRINT-012, on Pablo's choice that day of the full `drive` scope with LifeBuckets kept inside the root folder, and his requirement that it find, read and change an existing document there, as 08 relays. It maps to 04's S012-AC18 on its [page 20](../../04-benchmarks-and-eval-strategy/20-sprint-012-criteria.md). It follows 05's discovery and root rule on its pages [26](../../05-high-level-design-and-architecture/26-sprint-012-connecting-a-folder.md) and [30](../../05-high-level-design-and-architecture/30-sprint-012-root-boundary-and-risk.md). Sprint 010 built the earlier version, last at `7a338b8`. Not reviewed; not built.

```mermaid
flowchart LR
    r["Root picked"] --> l["List the root's<br/>direct children, by parent"]
    l --> c{"Sheets that pass<br/>the tracker check"}
    c -- "none" --> n["Create 'LifeBuckets'<br/>(page 16)"]
    c -- "one or more" --> ch["choose-tracker:<br/>use one, or create new"]
    ch -- "use" --> u["Read and change it<br/>under the tracker rules"]
    ch -- "create new" --> n
    o["A file outside the root"] -. "403 outside_root" .-> x["Never found, read or changed"]
```

*Figure: Discovery at setup. Nothing existing is changed until the user chooses it.*

## Finding files

- **At setup**, the server lists the root's direct children by parent, with no Drive-wide search. A folder named "History" is reused and tagged.
- **Other files**, such as a document ChatGPT wrote or a bucket's README, are found on demand at any depth inside the root, always by parent (05's page 26).
- Files LifeBuckets did not make carry no tags, so they are matched by type, name and header.

## Telling a tracker

- **The check.** A Sheet counts as a tracker when its Daily header passes S010-AC20's checks, or when it carries `lifebuckets.schema`.
- **None.** Setup creates "LifeBuckets" from the local tracker, as on page 16.
- **One or several (`choose-tracker`).** The page lists them by name and last change, with "Create a new tracker from this browser's work". The user's tap on one is the explicit authorization to use it. Several are never merged, and none is chosen silently.
- **Local work is never written into a found file.** If the user chooses one, the browser's work stays in the browser, inactive, as D4 keeps it (05).

## Reading and changing an existing file

- **Allowed only inside the root,** by its parent chain, and only through 05's closed list of operations. That list covers reading content, writing Sheets values under the tracker rules, and reading a Doc and appending text to it. Anything else answers 403 `operation_not_allowed`.
- **A chosen tracker** is recorded on the membership. Its reads are those of [page 03](03-tracker-layout.md), and its writes follow S012-AC08: no tab, row or column changes in Daily, and only the LifeBuckets tab extended.
- **For S012-AC18:** a test document placed in the root beforehand is found by parent, read for a known value, and changed once: by a mark if it is a chosen tracker, or by appended text if it is a Doc. Its copy outside the root is never listed, and any call on it answers 403 `outside_root`. Which screen starts the Doc case is Open with 04.

## Staying inside the root

A file is allowed only if it is the root, if its parent chain reaches the root, or if it is the tracker recorded for a D3 user. Shortcuts count only when both ends are inside the root, and nothing is ever moved out. A file moved out later is refused from then on (05's page 30).
