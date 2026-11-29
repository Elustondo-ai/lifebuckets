"""Disposable Git integration tests; the fenced host orchestration runs with a fake Claude."""
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

import team as implementation

from roster import CATALOG, CHOICES


SKILL = Path(__file__).resolve().parent
PROJECT = SKILL.parents[2]
FLOW = (SKILL / "SKILL.md").read_text().split("```python\n")[1].split("```")[0]


class TeamTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name).resolve() / "demo"
        self.root.mkdir()
        self.reg = self.root / ".asdg/local/teams.json"
        entries = json.loads((PROJECT / CATALOG).read_text())["agents"]
        for rel in [CATALOG, CHOICES, ".gitignore"] + [a["entry"] for a in entries]:
            path = self.root / rel
            path.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(PROJECT / rel, path)
        self.git("init", "-q")
        self.git("add", ".")
        self.git("-c", "user.name=Test", "-c", "user.email=test@example.org",
                 "commit", "-qm", "disposable fixture")
        self.children = {}
        self.parent = SimpleNamespace(id="parent-A", section=None, history=[])
        self.interrupt = None

    def git(self, *args):
        return subprocess.check_output(["git", *args], cwd=self.root, text=True).strip()

    def call(self, *args, cwd=None, **opts):
        argv = [sys.executable, "-B", str(SKILL / "team.py"), *args]
        for key, val in opts.items():
            if val is not None:
                argv.extend(["--" + key, *(val if isinstance(val, tuple) else [val])])
        proc = subprocess.run(argv, cwd=cwd or self.root, text=True, capture_output=True)
        if proc.returncode:
            raise ValueError(proc.stderr.strip())
        return json.loads(proc.stdout)

    def run_flow(self):
        def resolve(saved, history, children):
            return saved["team_id"] if saved else next(iter(history), None)

        def start(parent, worktree, title, prompt):
            role = title[:2]
            self.assertNotIn(role, self.children)
            child = SimpleNamespace(id="child-" + role, parent=parent, worktree=worktree,
                                    title=title, prompt=prompt)
            self.children[role] = child
            if self.interrupt == role:
                raise InterruptedError("host created child before returning its ID")
            return child

        def match(children, prior, row, worktree):
            child = children.get(row["title"][:2])
            if child:
                self.assertEqual((child.parent, child.worktree, child.prompt),
                                 (self.parent.id, worktree, row["prompt"]))
            return child

        def verify(parent, members, team):
            self.assertEqual(len(members), 12)
            for row in team["specialists"]:
                child = self.children[row["title"][:2]]
                self.assertEqual((child.parent, child.title, child.id),
                                 (parent, row["title"], members[row["role_id"]]))
            return SimpleNamespace(all_twelve_ready_and_correctly_titled=True)

        scope = dict(current_session=lambda: self.parent, list_direct_children=lambda _: self.children.copy(),
                     helper=self.call, resolve_team=resolve, ask_name=lambda _: "Orion",
                     rename_session=lambda *args: None, match_direct_child=match,
                     start_direct_child=start, verify_children=verify, report=lambda *args: None)
        exec(FLOW, scope)
        return scope["created"]

    def test_fresh_rerun_linked_and_second(self):
        self.assertEqual(self.run_flow(), 12)
        self.assertEqual(self.run_flow(), 0)
        record = self.call("--lookup", parent=self.parent.id)
        self.assertEqual((record["status"], record["nickname"], len(record["sessions"])), ("ready", "Orion", 12))
        self.assertEqual(self.git("check-ignore", ".asdg/local/teams.json"), ".asdg/local/teams.json")
        second = self.call("--create", "002", parent="parent-B", cwd=record["worktree"], section="section-B")
        self.assertEqual(self.call("--lookup", parent=self.parent.id, cwd=second["worktree"]), record)
        self.assertFalse((Path(second["worktree"]) / ".asdg/local/teams.json").exists())

    def test_partial_uncheckpointed_launch(self):
        self.interrupt = "04"
        with self.assertRaises(InterruptedError):
            self.run_flow()
        before = self.call("--lookup", parent=self.parent.id)
        self.assertEqual((before["status"], len(before["sessions"])), ("creating", 3))
        self.assertEqual(self.run_flow(), 8)
        self.assertEqual(self.call("--lookup", parent=self.parent.id)["sessions"]["ASDG-04"], "child-04")

    def test_legacy_adoption(self):
        self.run_flow()
        self.reg.unlink()  # Simulate the persisted Git and host state of an older installation.
        self.parent.history = ["001"]
        self.assertEqual(self.run_flow(), 0)
        self.assertEqual(self.call("--lookup", parent=self.parent.id)["nickname"], "Orion")

    def test_concurrent_reservations_and_checkpoints(self):
        def reserve(parent):
            try:
                self.call("--create", "001", parent=parent)
                return parent
            except ValueError as exc:
                self.assertRegex(str(exc), "ownership|Stale")
                return None
        with ThreadPoolExecutor(max_workers=6) as pool:
            owners = list(filter(None, pool.map(reserve, ["p1", "p2"])))
            self.assertEqual(len(owners), 1)
            def checkpoint(number):
                return self.call("--checkpoint", "001", parent=owners[0],
                                 member=(f"ASDG-{number:02}", f"session-{number}"))
            list(pool.map(checkpoint, range(1, 13)))
        record = self.call("--finish", "001", parent=owners[0])
        self.assertEqual(len(set(record["sessions"].values())), 12)

    def test_interrupted_git_reservation(self):
        real_git = implementation.git
        def interrupted(root, *args, **kwargs):
            if args[:2] == ("worktree", "add"):
                raise InterruptedError("interrupted before Git add")
            return real_git(root, *args, **kwargs)

        create = SimpleNamespace(create="001", resume=None, checkpoint=None, finish=None,
                                 lookup=False, suggest=False, parent="p", nickname="Atlas", section=None)
        with patch.object(implementation, "git", interrupted), self.assertRaises(InterruptedError):
            implementation.dispatch(create, self.root, self.root / ".git")
        self.assertEqual(self.call("--suggest")["team_id"], "002")
        reservation = self.call("--lookup", parent="p")
        self.assertEqual(reservation["pending_commit"], self.git("rev-parse", "HEAD"))
        retry = self.call("--resume", "001", parent="p")
        self.assertEqual(retry["nickname"], "Atlas")
        self.assertTrue(Path(retry["worktree"]).is_dir())
        self.assertNotIn("pending_commit", self.call("--lookup", parent="p"))

    def test_corruption_preserved(self):
        self.reg.parent.mkdir(parents=True)
        self.reg.write_text('{"version":1,"teams":[]}')
        original = self.reg.read_bytes()
        with self.assertRaisesRegex(ValueError, "Inspect and repair"):
            self.call("--create", "001", parent="p")
        self.assertEqual(self.reg.read_bytes(), original)
        self.assertEqual(self.git("branch", "--list", "asdg/team/*"), "")


if __name__ == "__main__":
    unittest.main()
