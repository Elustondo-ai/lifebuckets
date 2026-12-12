"""11's one-time migration for SPRINT-012 (05's page 25; 08's task table, T2).

For each linked user Pablo approves, it writes the `allowlist/{email}` entry and a `linked_no_folder` membership, and
keeps their link; anyone already a member is left alone. Every other link is skipped, unless --retire-others, which
replaces it by a content-free marker so the page can explain. It reads and writes only the lifebuckets-links database
of the project named, prints one line per uid with no email or sheet ID, and changes nothing unless --apply is given.

    python scripts/migrations/members-from-links.py --project lifebuckets-dev --approved approved.json [--apply]

`approved.json` maps each approved uid to its Google email: {"uid": "name@example.com"}. Keep it out of the repository.
"""
import argparse
import asyncio
import json
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

from server.gwi.simulated import MemoryDocs  # noqa: E402
from server.membership import FirestoreDocs, migrate  # noqa: E402


# The two hosted projects (server/app.py's APPROVED_PROJECTS), copied so importing the app never configures it.
APPROVED_PROJECTS = ("lifebuckets-bd43d", "lifebuckets-dev")


def read_approved(path):
    approved = json.loads(Path(path).read_text())
    if not isinstance(approved, dict) or not all(isinstance(k, str) and isinstance(v, str) and "@" in v
                                                 for k, v in approved.items()):
        raise SystemExit("approved.json must map each uid to its Google email")
    return approved


async def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--project", required=True, choices=APPROVED_PROJECTS)
    parser.add_argument("--approved", required=True)
    parser.add_argument("--apply", action="store_true", help="write; without it, a dry run on a copy")
    parser.add_argument("--retire-others", action="store_true", help="replace links not approved by a marker")
    args = parser.parse_args(argv)
    approved = read_approved(args.approved)
    live = FirestoreDocs(args.project)
    client = live.client()
    links = {snapshot.id: snapshot.to_dict() for snapshot in client.collection("links").stream()}
    target = live
    if not args.apply:
        target = MemoryDocs()   # a dry run: the same steps on an empty copy, so nothing reaches the database
        for uid in links:
            member = await live.get("members", uid)
            if member is not None:
                await target.put("members", uid, member)
    done = await migrate(target, links, approved, time.time(), retire_others=args.retire_others)
    for uid, outcome in done.items():
        print(f"{uid} {outcome}")
    missing = sorted(set(approved) - set(links))
    if missing:
        print(f"{len(missing)} approved uid(s) have no link and were not migrated")
    print("applied" if args.apply else "dry run: nothing written")


if __name__ == "__main__":
    asyncio.run(main())
