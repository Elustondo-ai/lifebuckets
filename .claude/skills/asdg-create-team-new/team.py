"""Create or reuse one local Git worktree and print its ASDG roster."""

import argparse
import fcntl
import json
import re
import subprocess
import sys
from pathlib import Path

import registry
from roster import roster


# What team setup depends on in a checkout: the methodology, the bootstrap files and this skill.
LOADED = ("asdg", "AGENTS.md", "CLAUDE.md", ".claude/skills/asdg-create-team-new")


def git(root, *args, check=True):
    command = ["git", "-C", str(root), *args]
    return subprocess.run(command, check=check, capture_output=True, text=True)


def current_branch(worktree, name):
    current = git(worktree, "branch", "--show-current").stdout.strip()
    if not current:
        raise ValueError(f"Team {name} has no current branch (detached HEAD) at {worktree}. "
                         "Check out a branch there, then run again.")
    return current


def next_id(root, records, nickname=None):
    refs = git(root, "for-each-ref", "--format=%(refname:short)",
               "refs/heads/asdg/team/").stdout.splitlines()
    used = [int(key) for key in records]
    if nickname and any((item["nickname"] or "").casefold() == nickname.casefold() for item in records.values()):
        raise ValueError(f"Nickname already in use: {nickname}")
    for ref in refs:
        name = ref.rsplit("/", 1)[-1]
        if nickname and name.casefold() == nickname.casefold():
            raise ValueError(f"Nickname already in use: {nickname}")
        if re.fullmatch(r"[0-9]{3}", name):
            used.append(int(name))
    if max(used, default=0) == 999:
        raise ValueError("All three-digit team IDs have been allocated.")
    return f"{max(used, default=0) + 1:03d}"


def team(root, common, name, nickname, pending_commit):
    branch = f"asdg/team/{name}"
    key = f"branch.{branch}.asdgNickname"
    worktree = root.with_name(f"{root.name}-teams") / name
    branch_exists = git(root, "show-ref", "--verify", "--quiet", f"refs/heads/{branch}",
                        check=False).returncode == 0

    created = bool(pending_commit) and not (worktree.exists() or worktree.is_symlink())

    if created:
        if worktree.parent.is_symlink():
            raise ValueError(f"Worktree path unavailable: {worktree}")
        if not branch_exists:
            git(root, "worktree", "add", "-b", branch, str(worktree), pending_commit)
        elif git(root, "rev-parse", f"refs/heads/{branch}").stdout.strip() != pending_commit:
            raise ValueError(f"Cannot finish creating {name}: {branch} has left its reserved commit.")
        else:  # An interrupted attempt left the branch without its worktree.
            git(root, "worktree", "add", str(worktree), branch)
    elif pending_commit and not branch_exists:
        raise ValueError(f"Worktree path unavailable: {worktree}")
    else:
        if not branch_exists or not worktree.is_dir():
            raise ValueError(f"Cannot resume {name}: expected {branch} at {worktree}")
        actual_root = git(worktree, "rev-parse", "--show-toplevel").stdout.strip()
        team_common = git(worktree, "rev-parse", "--path-format=absolute", "--git-common-dir").stdout.strip()
        if Path(actual_root).resolve() != worktree or common != Path(team_common).resolve():
            raise ValueError(f"Cannot resume {name}: worktree or repository differs.")
        saved = git(root, "config", "--local", "--get", key, check=False).stdout.strip()
        if nickname and saved and nickname != saved:
            raise ValueError(f"Nickname differs for {branch}")
        nickname = saved or nickname

    # The checkout may have moved off the team branch, for example to a sprint branch.
    current = current_branch(worktree, name)
    if nickname and pending_commit:
        git(root, "config", "--local", key, nickname)
    try:
        rows = roster(worktree)
    except (OSError, ValueError, KeyError, TypeError) as error:
        raise ValueError(f"Team worktree is at {worktree}, but its roster failed: {error}") from error
    for row in rows:
        row["prompt"] = (
            f"Before loading the role, confirm your Git root is {str(worktree)!r} "
            f"and your current branch is {current!r}. "
            "If either differs, report the actual root and branch and wait. "
            + row["prompt"]
        )
    title = f"{root.name} ASDG · {nickname or f'Team {name}'}"
    return dict(team_id=name, nickname=nickname or None, title=title, branch=branch,
                current_branch=current, worktree=str(worktree), created=created, specialists=rows)


def dispatch(args, root, common):
    path = root / ".asdg/local/teams.json"
    data = registry.read(path)
    records = data["teams"]
    owned = next((r for r in records.values() if r["parent_session_id"] == args.parent), None)
    if args.suggest:
        return {"team_id": next_id(root, records)}
    if not registry.valid_id(args.parent):
        raise ValueError("Supply the observed --parent session ID.")
    if args.lookup:
        return owned
    name = args.create or args.resume or args.checkpoint or args.finish
    if not re.fullmatch(r"(?!000)[0-9]{3}", name):
        raise ValueError("Use a team ID from 001 to 999.")
    record = records.get(name)
    if (record and record is not owned) or (owned and owned is not record):
        raise ValueError("Team and parent session ownership differ.")
    nickname = args.nickname.strip() if args.nickname is not None else None
    if nickname is not None and (not args.create or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9 -]{0,39}", nickname)
                                 or re.fullmatch(r"team[ -]+[0-9]{3}", nickname, re.I)):
        raise ValueError("Invalid nickname: use 1–40 letters, digits, spaces or hyphens; Team NNN is reserved.")
    target = root.with_name(root.name + "-teams") / name
    branch = f"asdg/team/{name}"
    if record and record["worktree"] != str(target):
        raise ValueError("Registered worktree differs from expected location.")
    if args.checkpoint or args.finish:
        if not record:
            raise ValueError("Unknown team.")
        if args.checkpoint:
            if not args.member:
                raise ValueError("Supply --member ROLE SESSION.")
            role, child = args.member
            prior = record["sessions"].get(role)
            if prior and prior != child and prior != args.replaces:
                raise ValueError(f"Conflicting child for {role}: {prior}")
            record["sessions"][role] = child
        else:
            current_branch(target, name)  # A team is not ready while its checkout is detached.
            record["status"] = "ready"
        registry.save(path, data)
        return record
    if not record and args.create:
        if next_id(root, records, nickname) != name:
            raise ValueError("Stale proposal; suggest again.")
        saved = git(root, "config", "--local", "--get-regexp", r"^branch\.asdg/team/.*\.asdgnickname$", check=False)
        if nickname and any(line.partition(" ")[2].casefold() == nickname.casefold() for line in saved.stdout.splitlines()):
            raise ValueError(f"Nickname already in use: {nickname}")
        if target.exists() or target.is_symlink() or target.parent.is_symlink():
            raise ValueError(f"Worktree path unavailable: {target}")
        dirty = [line[3:] for line in git(root, "status", "--porcelain", "--", *LOADED).stdout.splitlines()]
        if dirty:
            raise ValueError("A team starts from committed HEAD. Commit or discard first: "
                             + ", ".join(dirty[:5]) + (f" and {len(dirty) - 5} more" if len(dirty) > 5 else ""))
        roster(root)
    if not record:
        record = dict(team_id=name, nickname=nickname, branch=branch, worktree=str(target),
                      host="claude", parent_session_id=args.parent, section_id=args.section,
                      status="creating", sessions={})
        if args.create:
            record["pending_commit"] = git(root, "rev-parse", "HEAD").stdout.strip()
            records[name] = record
            registry.save(path, data)  # Reserve before the first Git mutation.
    result = team(root, common, name, record["nickname"], record.get("pending_commit"))
    record.pop("pending_commit", None)
    records[name] = record
    record.update(nickname=result["nickname"], status="creating")
    registry.save(path, data)
    return dict(result, sessions=record["sessions"])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    for flag in ("suggest", "lookup"):
        mode.add_argument("--" + flag, action="store_true")
    for flag in ("create", "resume", "checkpoint", "finish"):
        mode.add_argument("--" + flag, metavar="ID")
    parser.add_argument("--parent")
    parser.add_argument("--section")
    parser.add_argument("--nickname")
    parser.add_argument("--replaces", help="previous child ID confirmed absent from this parent")
    parser.add_argument("--member", nargs=2, metavar=("ROLE", "SESSION"))
    args = parser.parse_args()
    try:
        cwd = Path.cwd()
        common = Path(git(cwd, "rev-parse", "--path-format=absolute", "--git-common-dir").stdout.strip())
        first = git(cwd, "worktree", "list", "--porcelain", "-z").stdout.split("\0", 1)[0]
        root = Path(first[len("worktree "):]).resolve()
        if args.suggest or args.lookup:
            result = dispatch(args, root, common)
        else:
            with (common / "asdg-team.lock").open("a") as lock:
                fcntl.flock(lock, fcntl.LOCK_EX)
                result = dispatch(args, root, common)
    except subprocess.CalledProcessError as error:
        sys.exit(f"Cannot prepare ASDG team: {error.stderr.strip()}")
    except (OSError, ValueError, KeyError, TypeError) as error:
        sys.exit(f"Cannot prepare ASDG team: {error}")
    print(json.dumps(result, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
