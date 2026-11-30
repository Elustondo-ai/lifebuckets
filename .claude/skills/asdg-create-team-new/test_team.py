"""Disposable Git integration tests; the fenced host orchestration runs with a fake Claude."""
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import re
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
        self.parent = SimpleNamespace(id="parent-A", section=None, history=[], cwd=str(self.root))
        self.move_requests = []
        self.reports = []     # Arguments of each report() call.
        self.waits = 0        # Calls to wait_for_update across runs.
        self.interrupt = None
        self.hidden = set()   # Roles an incomplete inventory fails to list.
        self.suffix = ""      # Distinguishes a replacement child from the one it replaces.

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

    def run_flow(self, loading_checks=0):
        def resolve(saved, history, children):
            return saved["team_id"] if saved else next(iter(history), None)

        def start(parent, worktree, title, prompt):
            role = title[:2]
            self.assertNotIn(role, self.children)
            # A host keeps the launch brief; only the role ID is read back from it.
            child = SimpleNamespace(id="child-" + role + self.suffix, parent=parent, worktree=worktree,
                                    title=title, prompt=prompt,
                                    role_id=re.search(r"You are (ASDG-\d\d)\.", prompt)[1])
            self.children[role] = child
            if self.interrupt == role:
                raise InterruptedError("host created child before returning its ID")
            return child

        def matching(children, row, worktree):
            # Identity is the stable parent ID, role ID and worktree. The launch prompt is not compared:
            # it names whichever branch was checked out when the child started. Every match is returned,
            # so the flow can refuse a role that has two.
            return [child for child in children.values()
                    if (child.parent, child.role_id, child.worktree) == (self.parent.id, row["role_id"], worktree)]

        def verify(parent, members, team):
            self.assertEqual(len(members), 12)
            for row in team["specialists"]:
                child = self.children[row["title"][:2]]
                self.assertEqual((child.parent, child.title, child.id),
                                 (parent, row["title"], members[row["role_id"]]))
            return SimpleNamespace(awaiting_activation=loading_checks > 0,
                                   all_twelve_ready_and_correctly_titled=loading_checks == 0)

        def wait_for_update(members):
            nonlocal loading_checks
            self.assertEqual(set(members.values()), {child.id for child in self.children.values()})
            self.assertGreater(loading_checks, 0)
            self.assertEqual(self.call("--lookup", parent=self.parent.id)["status"], "creating")
            loading_checks -= 1
            self.waits += 1

        def absent(parent, session):
            return all(child.id != session for child in self.children.values())

        def stop(*why):
            raise RuntimeError(" ".join(str(part) for part in why))

        def listed(_):
            return {role: child for role, child in self.children.items() if role not in self.hidden}

        def change_directory(path):
            record = self.call("--lookup", parent=self.parent.id)
            self.assertEqual((record["status"], record["worktree"]), ("ready", path))
            self.move_requests.append(path)
            return "move queued for end of turn"

        scope = dict(current_session=lambda: self.parent, list_direct_children=listed,
                     confirm_absent=absent, stop=stop,
                     helper=self.call, resolve_team=resolve, ask_name=lambda _: "Orion",
                     rename_session=lambda *args: None, matching_children=matching,
                     start_direct_child=start, verify_children=verify, wait_for_update=wait_for_update,
                     change_directory=change_directory,
                     report=lambda *args: self.reports.append(args))
        exec(FLOW, scope)
        self.scope = scope
        if hasattr(scope["checks"], "lead_move"):
            self.parent.cwd = self.move_requests[-1]  # Simulate the native end-of-turn move.
        return scope["created"]

    def test_loading_children_finish_before_lead_leaves_previous_team_folder(self):
        self.parent.cwd = str(self.root.parent / "previous-team")
        self.assertEqual(self.run_flow(loading_checks=2), 12)
        team = self.call("--lookup", parent=self.parent.id)
        self.assertEqual(team["status"], "ready")
        self.assertEqual(self.move_requests, [team["worktree"]])
        self.assertEqual(self.parent.cwd, team["worktree"])

    def test_activation_wait_is_bounded_and_a_rerun_finishes(self):
        previous = self.parent.cwd = str(self.root.parent / "previous-team")
        self.assertEqual(self.run_flow(loading_checks=10**6), 12)  # children that never settle
        self.assertEqual(self.waits, self.scope["MAX_WAITS"])
        self.assertEqual(self.call("--lookup", parent=self.parent.id)["status"], "creating")
        self.assertEqual((self.move_requests, self.parent.cwd), ([], previous))
        self.assertTrue(self.reports[-1][2].awaiting_activation)  # reported, not finished
        self.assertEqual(self.run_flow(), 0)  # the same parent resumes the same twelve children
        team = self.call("--lookup", parent=self.parent.id)
        self.assertEqual(team["status"], "ready")
        self.assertEqual((self.move_requests, self.parent.cwd), ([team["worktree"]], team["worktree"]))

    def test_lead_move_on_create_and_existing_team_resume(self):
        self.assertEqual(self.run_flow(), 12)
        team = self.call("--lookup", parent=self.parent.id)
        target = team["worktree"]
        self.assertEqual(self.move_requests, [target])
        self.assertEqual(self.run_flow(), 0)
        self.assertEqual(self.move_requests, [target])
        self.parent.cwd = str(self.root)  # Existing lead whose native folder is still the primary checkout.
        self.assertEqual(self.run_flow(), 0)
        self.assertEqual(self.move_requests, [target, target])
        self.assertEqual(self.parent.cwd, target)
        self.assertEqual(self.call("--lookup", parent=self.parent.id), team)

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

    def test_replacement_needs_confirmed_absence(self):
        self.run_flow()
        self.hidden = {"05"}  # The saved session is alive but missing from the inventory.
        with self.assertRaisesRegex(RuntimeError, "ASDG-05"):
            self.run_flow()
        self.assertEqual(len(self.children), 12)
        self.assertEqual(self.call("--lookup", parent=self.parent.id)["sessions"]["ASDG-05"], "child-05")
        self.hidden = set()
        del self.children["05"]  # Now it is really gone.
        self.suffix = "-b"
        self.assertEqual(self.run_flow(), 1)
        self.assertEqual(self.call("--lookup", parent=self.parent.id)["sessions"]["ASDG-05"], "child-05-b")
        with self.assertRaisesRegex(ValueError, "Conflicting child"):
            self.call("--checkpoint", "001", parent=self.parent.id, member=("ASDG-05", "other"))

    def test_resume_follows_a_branch_switch(self):
        team = self.call("--create", "001", parent="p")
        self.assertEqual(team["current_branch"], "asdg/team/001")
        subprocess.check_call(["git", "-C", team["worktree"], "checkout", "-q", "-b", "codex/sprint-001-demo"])
        again = self.call("--resume", "001", parent="p")
        self.assertEqual((again["branch"], again["current_branch"]), ("asdg/team/001", "codex/sprint-001-demo"))
        self.assertIn("'codex/sprint-001-demo'", again["specialists"][0]["prompt"])

    def test_branch_switch_keeps_all_twelve_children(self):
        self.assertEqual(self.run_flow(), 12)
        before = self.call("--lookup", parent=self.parent.id)
        subprocess.check_call(["git", "-C", before["worktree"], "checkout", "-q", "-b", "codex/sprint-001-demo"])
        self.assertEqual(self.run_flow(), 0)  # Same parent, roles and worktree: nothing new is started.
        after = self.call("--lookup", parent=self.parent.id)
        self.assertEqual((after["status"], len(after["sessions"])), ("ready", 12))
        self.assertEqual(after["sessions"], before["sessions"])
        self.assertEqual({child.id for child in self.children.values()}, set(before["sessions"].values()))
        fresh = self.call("--resume", "001", parent=self.parent.id)["specialists"][4]["prompt"]
        self.assertNotEqual(fresh, self.children["05"].prompt)  # The launch brief no longer matches word for word.

    def test_duplicate_role_stops_the_rerun(self):
        self.assertEqual(self.run_flow(), 12)
        before = self.call("--lookup", parent=self.parent.id)
        self.assertEqual((before["status"], before["sessions"]["ASDG-05"]), ("ready", self.children["05"].id))
        # A second direct child with the same parent, role and worktree; the first still has the saved ID.
        self.children["05-again"] = SimpleNamespace(**{**vars(self.children["05"]), "id": "child-05-again"})
        self.assertEqual(len(self.children), 13)  # Thirteen children covering twelve roles.
        with self.assertRaisesRegex(RuntimeError, r"duplicate specialists \['ASDG-05'\]"):
            self.run_flow()
        self.assertEqual(len(self.children), 13)  # Nothing was launched.
        after = self.call("--lookup", parent=self.parent.id)
        self.assertEqual((after["status"], after["sessions"]), ("creating", before["sessions"]))  # Not marked ready.
        del self.children["02"]  # A role missing ahead of the duplicate must not be relaunched either.
        with self.assertRaisesRegex(RuntimeError, "duplicate specialists"):
            self.run_flow()
        self.assertNotIn("02", self.children)
        self.assertEqual(self.call("--lookup", parent=self.parent.id)["status"], "creating")

    def test_detached_head_stops_before_any_start(self):
        self.assertEqual(self.run_flow(), 12)
        before = self.call("--lookup", parent=self.parent.id)
        subprocess.check_call(["git", "-C", before["worktree"], "checkout", "-q", "--detach"])
        del self.children["05"]  # A missing specialist would otherwise be relaunched.
        with self.assertRaisesRegex(ValueError, "detached HEAD"):
            self.run_flow()
        self.assertNotIn("05", self.children)
        self.assertEqual(self.call("--lookup", parent=self.parent.id), before)
        with self.assertRaisesRegex(ValueError, "detached HEAD"):
            self.call("--finish", "001", parent=self.parent.id)

    def test_uncommitted_setup_files_block_creation(self):
        for rel in ("AGENTS.md", ".claude/skills/asdg-create-team-new/team.py"):
            path = self.root / rel
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text("draft\n")
            with self.assertRaisesRegex(ValueError, "committed HEAD.*" + rel.split("/")[0]):
                self.call("--create", "001", parent="p")
            path.unlink()
        self.assertIsNone(self.call("--lookup", parent="p"))  # Nothing was reserved.

    def test_unrelated_skill_edit_allows_creation(self):
        tracked = self.root / ".claude/skills/other/SKILL.md"
        tracked.parent.mkdir(parents=True)
        tracked.write_text("committed\n")
        self.git("add", ".")
        self.git("-c", "user.name=Test", "-c", "user.email=test@example.org", "commit", "-qm", "another skill")
        tracked.write_text("edited, not committed\n")
        untracked = self.root / ".claude/skills/draft/SKILL.md"
        untracked.parent.mkdir(parents=True)
        untracked.write_text("new, not committed\n")
        self.assertTrue(self.call("--create", "001", parent="p")["created"])

    def interrupted_create(self):
        real_git = implementation.git
        def interrupted(root, *args, **kwargs):
            if args[:2] == ("worktree", "add"):
                raise InterruptedError("interrupted before Git add")
            return real_git(root, *args, **kwargs)

        create = SimpleNamespace(create="001", resume=None, checkpoint=None, finish=None,
                                 lookup=False, suggest=False, parent="p", nickname="Atlas", section=None)
        with patch.object(implementation, "git", interrupted), self.assertRaises(InterruptedError):
            implementation.dispatch(create, self.root, self.root / ".git")

    def test_orphan_branch_is_attached(self):
        self.interrupted_create()
        reserved = self.git("rev-parse", "HEAD")
        self.git("-c", "user.name=Test", "-c", "user.email=test@example.org",
                 "commit", "-q", "--allow-empty", "-m", "later work")
        self.git("branch", "asdg/team/001")  # A failed attempt left only the branch, here at the wrong commit.
        with self.assertRaisesRegex(ValueError, "reserved commit"):
            self.call("--resume", "001", parent="p")
        self.git("branch", "-f", "asdg/team/001", reserved)
        retry = self.call("--resume", "001", parent="p")
        self.assertTrue(retry["created"])
        self.assertEqual(subprocess.check_output(["git", "-C", retry["worktree"], "rev-parse", "HEAD"], text=True).strip(),
                         reserved)
        self.assertNotIn("pending_commit", self.call("--lookup", parent="p"))

    def test_interrupted_git_reservation(self):
        self.interrupted_create()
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
