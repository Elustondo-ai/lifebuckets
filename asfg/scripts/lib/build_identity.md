# Build identity

[Source](build_identity.py). Name every build by its canonical commit, so nobody has to bump a pilot number to tell builds apart.

| Responsibility | Collaborators |
| --- | --- |
| Derive `ASFG build <UTC committer time> · <short hash>` from one commit | Git (`show`, `ls-tree`), read-only |
| Attribute only package bytes that equal that commit's blobs | [`cli_install_source`](cli_install_source.md), [`build_distribution`](../build_distribution.md), [`cli_sync`](cli_sync.md) |
| Read, validate and describe a client's own `asfg/metadata/build.json` | [`cli_project.inspect`](cli_project.md), [`cli_status`](cli_status.md) |

```text
commit ──► commit_build ──► build.json ──► ZIP / clone install / upgrade ──► client asfg/metadata/build.json ──► status
             ▲ refuses unless every selected file equals the commit's blob
```

## Interfaces

- `commit_build(repo, commit, release, entries, prefix='')` returns the record below or raises `Conflict` when the commit cannot be read, is not a full ID, or any selected file differs (`commit_mismatch`).
- `commit_mismatch(repo, commit, entries, prefix)` returns the first differing path, `'(commit tree unavailable)'`, or `None`.
- `package_build(core, info)` accepts a shipped record only when its `snapshot_sha256` and `release` equal the frozen package; a mismatch raises.
- `installed_build(core, entries, source, upgrade)` reads the delivered build record, adopted upstream snapshot, or original install evidence. Status reports the full `base_commit` and compares package contents with the recorded baseline for `local_changes`. A missing commit yields `NOT_RECORDED`.
- `commit_package(repo, commit, prefix='')` reads the package list and every selected file as the commit recorded them (one `git cat-file --batch`), or returns `None`; update uses it to recover an installed baseline.
- `snapshot_sha256(entries)` equals the installer's package snapshot digest; `label(record)` gives the display text.

## Record (`metadata/build.json`)

`build_id` (`20261114T013334Z-1a2b3c4`), full `commit`, `commit_short` (7), `committed_at` (UTC, from the committer timestamp), `release` (the named version label, unchanged), `snapshot_sha256` and `attribution: PACKAGE_MATCHES_COMMIT`.
Only commit metadata and package bytes feed it, so rebuilding the same commit tomorrow yields the same identifier and bytes; two commits with the same timestamp differ by hash.
The record is never a package-list member: `distribution_files` and `methodology_path` reject it, so it cannot reference its own digest.

## Use

```python
record = commit_build(repo, head, '0.3.0-pilot.4', entries)
print(label(record))  # ASFG build 2026-11-14T01:33:34Z · 1a2b3c4
```

To nominate client changes for upstream review, set `promotion_candidate` to true and `base_commit` to the full upstream commit in `.asfg/promotion.json`. Status and `--version` show the nomination while the selected package differs from that base. An absent marker, a different base, or a clean package clears the effective flag.
