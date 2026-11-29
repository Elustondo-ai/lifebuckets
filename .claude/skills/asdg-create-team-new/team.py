"""Create or reuse one local Git worktree and print its ASDG roster."""

import argparse
import fcntl
import json
import re
import subprocess
import sys
from pathlib import Path

from roster import roster


def git(root, *args, check=True):
    command = ["git", "-C", str(root), *args]
    return subprocess.run(command, check=check, capture_output=True, text=True)


def next_id(root, nickname=None):
    refs = git(root, "for-each-ref", "--format=%(refname:short)",
               "refs/heads/asdg/team/").stdout.splitlines()
    used = []
    for ref in refs:
        name = ref.rsplit("/", 1)[-1]
        if nickname and name.casefold() == nickname.casefold():
            raise ValueError(f"Nickname already in use: {nickname}")
        if re.fullmatch(r"[0-9]{3}", name):
            used.append(int(name))
    if max(used, default=0) == 999:
        raise ValueError("All three-digit team IDs have been allocated.")
    return f"{max(used, default=0) + 1:03d}"


def team(root, common, name, nickname, resume):
    branch = f"asdg/team/{name}"
    key = f"branch.{branch}.asdgNickname"
    worktree = root.with_name(f"{root.name}-teams") / name
    branch_exists = git(root, "show-ref", "--verify", "--quiet", f"refs/heads/{branch}",
                        check=False).returncode == 0

    if resume:
        if not branch_exists or not worktree.is_dir():
            raise ValueError(f"Cannot resume {name}: expected {branch} at {worktree}")
        actual_root = git(worktree, "rev-parse", "--show-toplevel").stdout.strip()
        actual_branch = git(worktree, "branch", "--show-current").stdout.strip()
        team_common = git(worktree, "rev-parse", "--path-format=absolute", "--git-common-dir").stdout.strip()
        if (Path(actual_root).resolve() != worktree or actual_branch != branch
                or common != Path(team_common).resolve()):
            raise ValueError(f"Cannot resume {name}: worktree, branch or repository differs.")
        nickname = git(root, "config", "--local", "--get", key, check=False).stdout.strip()
    else:
        if worktree.parent.is_symlink():
            raise ValueError(f"Team directory is a symbolic link: {worktree.parent}")
        commit = git(root, "rev-parse", "HEAD").stdout.strip()
        changes = git(root, "status", "--porcelain", "--", "asdg").stdout.strip()
        if changes:
            raise ValueError("ASDG files have uncommitted changes. A team starts from committed HEAD.")
        # Validate the source roster before creating Git state.
        roster(root)
        with (common / "asdg-team.lock").open("a") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            if next_id(root, nickname) != name:
                raise ValueError("The proposed ID is stale. Ask for the next team ID again.")
            if nickname:
                saved_names = git(root, "config", "--local", "--get-regexp",
                                  r"^branch\.asdg/team/.*\.asdgnickname$", check=False)
                for line in saved_names.stdout.splitlines():
                    if line.split(maxsplit=1)[1].casefold() == nickname.casefold():
                        raise ValueError(f"Nickname already in use: {nickname}")
            if worktree.exists() or worktree.is_symlink():
                raise ValueError(f"Worktree path already in use: {worktree}")
            git(root, "worktree", "add", "-b", branch, str(worktree), commit)
            if nickname:
                git(root, "config", "--local", key, nickname)

    try:
        rows = roster(worktree)
    except (OSError, ValueError, KeyError, TypeError) as error:
        raise ValueError(f"Team worktree is at {worktree}, but its roster failed: {error}") from error
    for row in rows:
        row["prompt"] = (
            f"Before loading the role, confirm your Git root is {str(worktree)!r} "
            f"and your current branch is {branch!r}. "
            "If either differs, report the actual root and branch and wait. "
            + row["prompt"]
        )
    title = f"{root.name} ASDG · {nickname or f'Team {name}'}"
    return dict(team_id=name, nickname=nickname or None, title=title, branch=branch, worktree=str(worktree),
                created=not resume, specialists=rows)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--suggest", action="store_true", help="show the next available ID")
    mode.add_argument("--create", metavar="ID", help="create the team with the proposed ID")
    mode.add_argument("--resume", metavar="ID", help="reuse the same team's worktree")
    parser.add_argument("--nickname", help="optional unique display name")
    arguments = parser.parse_args()
    try:
        root = Path(git(Path.cwd(), "rev-parse", "--show-toplevel").stdout.strip()).resolve()
        if arguments.suggest:
            print(json.dumps({"team_id": next_id(root)}))
            return
        name = arguments.create or arguments.resume
        if not re.fullmatch(r"[0-9]{3}", name) or name == "000":
            raise ValueError("Use a team ID from 001 to 999.")
        nickname = arguments.nickname.strip() if arguments.nickname else None
        if arguments.nickname and (
            not arguments.create or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9 -]{0,39}", nickname)
            or re.fullmatch(r"team[ -]+[0-9]{3}", nickname, re.IGNORECASE)
        ):
            raise ValueError("Use up to 40 letters, digits, spaces or hyphens for a nickname. "
                             "Names like Team 001 are reserved.")
        common = Path(git(root, "rev-parse", "--path-format=absolute",
                          "--git-common-dir").stdout.strip()).resolve()
        result = team(root, common, name, nickname, bool(arguments.resume))
    except subprocess.CalledProcessError as error:
        sys.exit(f"Cannot prepare ASDG team: {error.stderr.strip()}")
    except (OSError, ValueError, KeyError, TypeError) as error:
        sys.exit(f"Cannot prepare ASDG team: {error}")
    print(json.dumps(result, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
