"""Print the Claude specialist roster for the ASFG checkout containing this file."""

import json
import re
import sys
from pathlib import Path

STAGES = set(range(1, 13))
CATALOG = "asfg/00-governance/types/agent-catalog.json"
CHOICES = "asfg/skills/asfg-focus/focus-choices.md"


def short_labels(root):
    labels = {}
    for line in (root / CHOICES).read_text(encoding="utf-8").splitlines():
        cells = [cell.strip() for cell in line.strip().strip("|").split("|")]
        match = re.fullmatch(r"(\d{2})\s+.+", cells[0])
        if not match:
            continue
        stage = int(match[1])
        if stage in labels or len(cells) < 2 or not cells[1]:
            raise ValueError(f"Missing or duplicate short label for stage {stage}")
        labels[stage] = cells[1]
    if set(labels) != STAGES:
        raise ValueError(f"Expected exactly stages 01–12 in {CHOICES}")
    return labels


def roster(root):
    labels = short_labels(root)
    agents = json.loads((root / CATALOG).read_text(encoding="utf-8"))["agents"]
    rows = {}
    for agent in agents:
        stage = agent["stage"]
        if stage == 0:
            continue
        if type(stage) is not int or stage not in STAGES or stage in rows:
            raise ValueError(f"Unexpected or duplicate specialist stage {stage!r}")
        role_id = agent["role_id"]
        if role_id != f"ASFG-{stage:02d}":
            raise ValueError(f"Unexpected role ID {role_id!r} for stage {stage}")
        entry = Path(agent["entry"])
        if entry.parts[:1] != ("asfg",) or ".." in entry.parts or not (root / entry).is_file():
            raise ValueError(f"Missing or invalid entry for {role_id}: {entry}")
        title = f"{stage:02d} {labels[stage]}"
        prompt = (
            f"You are {role_id}. Your assigned chat title is exactly '{title}'. "
            f"Use this form throughout setup, including after role activation. "
            f"Read {entry.as_posix()} in this checkout and load that role. "
            f"On success reply exactly '{role_id} ready', then wait for a task. "
            "If activation fails, report the reason. Leave project files and Git untouched."
        )
        rows[stage] = dict(role_id=role_id, title=title, entry=entry.as_posix(), prompt=prompt)
    if set(rows) != STAGES:
        raise ValueError(f"Expected exactly stages 01–12 in {CATALOG}")
    return [rows[stage] for stage in sorted(rows)]


if __name__ == "__main__":
    try:
        print(json.dumps(roster(Path(__file__).resolve().parents[3]), indent=2, ensure_ascii=False))
    except (OSError, ValueError, KeyError, TypeError) as error:
        sys.exit(f"Cannot build ASFG team roster: {error}")
