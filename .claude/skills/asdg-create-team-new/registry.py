"""Machine-local team records. Callers hold the shared Git team lock."""
import json
import os
from pathlib import Path
import re
import tempfile


def valid_id(value):
    return isinstance(value, str) and bool(value.strip())


def validate(data):
    if not isinstance(data, dict) or data.get("version") != 1 or not isinstance(data.get("teams"), dict):
        raise ValueError("expected version 1 and a teams object")
    parents = set()
    children = set()
    for key, item in data["teams"].items():
        if not isinstance(item, dict) or not re.fullmatch(r"(?!000)[0-9]{3}", key):
            raise ValueError("invalid team entry")
        parent = item.get("parent_session_id")
        roles = item.get("sessions")
        if (item.get("team_id") != key or item.get("branch") != f"asdg/team/{key}"
                or not valid_id(item.get("worktree")) or not Path(item["worktree"]).is_absolute()
                or not valid_id(parent) or parent in parents or item.get("host") != "claude"
                or ("pending_commit" in item and (not isinstance(item["pending_commit"], str)
                    or not re.fullmatch(r"[0-9a-f]{40}|[0-9a-f]{64}", item["pending_commit"])))
                or item.get("status") not in ("creating", "ready") or not isinstance(roles, dict)
                or any(k not in item or (item[k] is not None and not valid_id(item[k]))
                       for k in ("nickname", "section_id"))):
            raise ValueError(f"invalid record for team {key}")
        parents.add(parent)
        for role, child in roles.items():
            if not re.fullmatch(r"ASDG-(0[1-9]|1[0-2])", role) or not valid_id(child) or child in children:
                raise ValueError(f"invalid or repeated specialist in team {key}")
            children.add(child)
        if item["status"] == "ready" and len(roles) != 12:
            raise ValueError(f"incomplete ready team {key}")
    if parents & children:
        raise ValueError("parent also recorded as specialist")


def read(path):
    try:
        data = json.loads(path.read_text()) if path.exists() else {"version": 1, "teams": {}}
        validate(data)
        return data
    except ValueError as exc:
        raise ValueError(f"Inspect and repair {path}: {exc}") from exc


def save(path, data):
    validate(data)
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode="w", dir=path.parent, delete=False) as tmp:
        try:
            json.dump(data, tmp, indent=2, ensure_ascii=False)
            tmp.write("\n")
            tmp.flush()
            os.fsync(tmp.fileno())
            tmp.close()
            os.replace(tmp.name, path)
        finally:
            Path(tmp.name).unlink(missing_ok=True)
