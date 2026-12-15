"""Pablo's five binding checks, the overlap checks both ways, and the root guard on every later operation, against
the simulated two-identity Drive (06's pages 18 to 20)."""
import pytest
from server.gwi import DOC_MIME, FOLDER_MIME, SHEET_MIME, SHORTCUT_MIME, GwiError
from server.gwi.folders import EVIDENCE, FolderChecks, FolderRefused, Registry, RootGuard, parse_folder_link
from server.gwi.simulated import MemoryDocs, SimulatedProofDrive

T1, T2 = "t1@example.test", "t2@example.test"


def link(file_id):
    return f"https://drive.google.com/drive/folders/{file_id}"


@pytest.fixture
def world():
    drive = SimulatedProofDrive()
    w = type("World", (), {})()
    w.drive, w.docs = drive, MemoryDocs()
    w.registry = Registry(w.docs)
    w.checks, w.guard = FolderChecks(w.registry), RootGuard(w.registry)
    w.account, w.t1, w.t2 = drive.identity("account"), drive.identity(T1), drive.identity(T2)
    w.root = drive.add(T1, "LB013-root")
    drive.share(w.root, drive.account)
    w.doc = drive.add(T1, "Existing Doc", DOC_MIME, w.root)
    w.sheet = drive.add(T1, "Existing Sheet", SHEET_MIME, w.root)
    w.nested = drive.add(T1, "Nested", FOLDER_MIME, w.root)
    w.deep = drive.add(T1, "Deep", FOLDER_MIME, w.nested)
    w.deep_sheet = drive.add(T1, "Deep Sheet", SHEET_MIME, w.deep)
    w.private = drive.add(T1, "LB013-private")
    w.private_doc = drive.add(T1, "Private Doc", DOC_MIME, w.private)
    w.shortcut = drive.add(T1, "Shortcut out", SHORTCUT_MIME, w.root, shortcutDetails={"targetId": w.private_doc})
    w.viewer = drive.add(T1, "LB013-viewer")
    drive.share(w.viewer, drive.account, "reader")
    w.shared_to_t1 = drive.add(T2, "Shared to T1")
    drive.share(w.shared_to_t1, T1)
    drive.share(w.shared_to_t1, drive.account)
    w.t2_root = drive.add(T2, "LB013-T2-root")
    drive.share(w.t2_root, drive.account)
    return w


def test_only_drive_folder_links_are_accepted():
    assert parse_folder_link("https://drive.google.com/drive/folders/abcDEF123_-xyz") == "abcDEF123_-xyz"
    assert parse_folder_link("https://drive.google.com/drive/u/1/folders/abcDEF123_-xyz?usp=sharing") == "abcDEF123_-xyz"
    assert parse_folder_link("https://drive.google.com/open?id=abcDEF123_-xyz") == "abcDEF123_-xyz"
    for bad in ("https://docs.google.com/document/d/abcDEF123_-xyz/edit", "http://drive.google.com/drive/folders/abcDEF123_-x",
                "https://evil.test/drive/folders/abcDEF123_-xyz", "abcDEF123_-xyz", None, "https://drive.google.com/drive/folders/x"):
        assert parse_folder_link(bad) is None


async def test_the_members_own_editable_folder_binds_and_is_registered(world):
    bound = await world.checks.bind("u1", "reg-1", link(world.root), world.account, world.t1)
    assert bound["name"] == "LB013-root"
    assert bound["checks"] == {"link": "yes", "reachable": "yes", "folder": "yes", "editable": "yes", "owner": "yes",
                               "unclaimed": "yes"}
    assert await world.registry.root_of("u1") == world.root


@pytest.mark.parametrize("target,code,failed", [
    ("private", "folder_unreachable", "reachable"),
    ("doc", "not_a_folder", "folder"),
    ("viewer", "folder_not_editable", "editable"),
    ("shared_to_t1", "folder_not_owned", "owner"),
])
async def test_each_other_link_is_refused_by_its_own_check(world, target, code, failed):
    with pytest.raises(FolderRefused) as refused:
        await world.checks.bind("u1", "reg-1", link(getattr(world, target)), world.account, world.t1)
    assert refused.value.code == code and refused.value.checks[failed] == "no"
    assert await world.registry.root_of("u1") is None


async def test_a_link_that_isnt_a_folder_link_is_refused_before_any_google_call(world):
    with pytest.raises(FolderRefused) as refused:
        await world.checks.bind("u1", "reg-1", "https://docs.google.com/document/d/abc123def456/edit", world.account,
                                world.t1)
    assert refused.value.code == "folder_link_invalid" and world.drive.calls == []


@pytest.mark.parametrize("evidence", EVIDENCE)
async def test_each_withheld_piece_of_evidence_fails_closed(world, evidence):
    with pytest.raises(FolderRefused):
        await world.checks.bind("u1", "reg-1", link(world.root), world.account, world.t1, withhold=evidence)
    assert await world.registry.root_of("u1") is None


async def test_ownership_is_decided_by_permission_ids_never_by_email(world):
    class NoAbout:
        async def about(self, item=None):
            return {"user": {"emailAddress": T1}}   # an email alone is not evidence
    with pytest.raises(FolderRefused) as refused:
        await world.checks.bind("u1", "reg-1", link(world.root), world.account, NoAbout())
    assert refused.value.code == "owner_unverified"


async def test_a_folder_another_member_registered_is_refused(world):
    await world.checks.bind("u1", "reg-1", link(world.root), world.account, world.t1)
    world.drive.share(world.root, T2)   # T2 can see it, but neither owns nor may claim it
    with pytest.raises(FolderRefused) as refused:
        await world.checks.bind("u2", "reg-2", link(world.root), world.account, world.t2)
    assert refused.value.code in ("folder_not_owned", "folder_claimed")


async def test_overlap_is_refused_in_both_directions_and_a_large_tree_fails_closed(world):
    await world.checks.bind("u1", "reg-1", link(world.root), world.account, world.t1)
    inside = world.drive.add(T2, "T2 inside", FOLDER_MIME, world.root)   # an editor of T1's root made it
    with pytest.raises(FolderRefused) as nested:
        await world.checks.bind("u2", "reg-2", link(inside), world.account, world.t2)
    assert nested.value.code == "folder_nested"
    await world.registry.set_aside("u1", True)
    await world.checks.bind("u2", "reg-2", link(inside), world.account, world.t2)
    with pytest.raises(FolderRefused) as contains:
        await world.checks.bind("u1", "reg-1", link(world.root), world.account, world.t1)
    assert contains.value.code == "folder_contains_other"
    await world.registry.release("u2")
    with pytest.raises(FolderRefused) as large:
        await world.checks.bind("u1", "reg-1", link(world.root), world.account, world.t1, scan_limit=1)
    assert large.value.code == "folder_too_large"


async def test_binding_a_new_folder_replaces_the_members_earlier_root(world):
    await world.checks.bind("u1", "reg-1", link(world.root), world.account, world.t1)
    other = world.drive.add(T1, "Second root")
    world.drive.share(other, world.drive.account)
    await world.checks.bind("u1", "reg-1", link(other), world.account, world.t1)
    assert await world.registry.root_of("u1") == other and await world.registry.owner_of(world.root) is None


async def test_every_later_operation_keeps_to_the_root_and_its_tenant_map(world):
    await world.checks.bind("u1", "reg-1", link(world.root), world.account, world.t1)
    root = await world.guard.root("u1", world.account)
    known = await world.guard.discover("u1", root, world.account)
    names = {v["name"] for v in known.values()}
    assert {"Existing Doc", "Existing Sheet", "Nested", "Deep", "Deep Sheet", "Shortcut out"} <= names
    assert "Private Doc" not in names
    meta = await world.guard.inside("u1", root, world.deep_sheet, world.account, known)
    assert meta["name"] == "Deep Sheet"
    before = len(world.drive.calls)
    for outside in (world.private_doc, world.t2_root, "not-an-id"):
        with pytest.raises(GwiError) as refused:
            await world.guard.inside("u1", root, outside, world.account, known)
        assert refused.value.code == "outside_root"
    assert len(world.drive.calls) == before   # refused by the tenant map, before any Google call
    with pytest.raises(GwiError):
        await world.guard.inside("u1", root, world.shortcut, world.account, known)   # its target is outside


async def test_a_file_moved_out_of_the_root_is_refused(world):
    await world.checks.bind("u1", "reg-1", link(world.root), world.account, world.t1)
    known = await world.guard.discover("u1", world.root, world.account)
    world.drive.move_by_hand(world.doc, world.private)
    with pytest.raises(GwiError) as refused:
        await world.guard.inside("u1", world.root, world.doc, world.account, known)
    assert refused.value.code == "outside_root"


async def test_a_root_moved_under_another_members_root_is_refused_and_skipped(world):
    await world.checks.bind("u1", "reg-1", link(world.root), world.account, world.t1)
    await world.checks.bind("u2", "reg-2", link(world.t2_root), world.account, world.t2)
    t2_sheet = world.drive.add(T2, "T2 Sheet", SHEET_MIME, world.t2_root)
    world.drive.move_by_hand(world.t2_root, world.root)
    with pytest.raises(GwiError) as refused:
        await world.guard.root("u2", world.account)
    assert refused.value.code == "folder_nested"
    known = await world.guard.discover("u1", world.root, world.account)
    assert world.t2_root not in known and t2_sheet not in known


async def test_an_unshared_root_answers_folder_unshared(world):
    await world.checks.bind("u1", "reg-1", link(world.root), world.account, world.t1)
    world.drive.unshare(world.root, world.drive.account)
    with pytest.raises(GwiError) as refused:
        await world.guard.root("u1", world.account)
    assert refused.value.code == "folder_unshared"


# ---- T19 (05's pages 44 and 45; 06's page 29): a limited-access folder another person makes in the member's root ------

@pytest.mark.parametrize("shared", [False, True])
async def test_another_persons_limited_access_folder_and_its_subtree_stay_out_of_the_tenant_map(world, shared):
    await world.checks.bind("u1", "reg-1", link(world.root), world.account, world.t1)
    folder = world.drive.add(T2, "T19 folder", FOLDER_MIME, world.root, inheritedPermissionsDisabled=True)
    doc = world.drive.add(T2, "T19 Doc", DOC_MIME, folder)
    if shared:   # case b: shared directly with the account, so the account opens both, yet neither is the member's
        world.drive.share(folder, world.drive.account)
        assert (await world.account.get(folder))["inheritedPermissionsDisabled"] is True
        assert (await world.account.get(doc))["id"] == doc
    known = await world.guard.discover("u1", world.root, world.account)   # case a: no error either
    assert folder not in known and doc not in known
    assert {"Existing Doc", "Nested", "Deep Sheet"} <= {v["name"] for v in known.values()}
    with pytest.raises(GwiError) as refused:
        await world.guard.inside("u1", world.root, doc, world.account, known)
    assert refused.value.code == "outside_root"


async def test_the_members_own_limited_access_folder_stays_in_the_tenant_map(world):
    await world.checks.bind("u1", "reg-1", link(world.root), world.account, world.t1)
    folder = world.drive.add(T1, "Own limited", FOLDER_MIME, world.root, inheritedPermissionsDisabled=True)
    world.drive.share(folder, world.drive.account)
    doc = world.drive.add(T1, "Own limited Doc", DOC_MIME, folder)
    known = await world.guard.discover("u1", world.root, world.account)
    assert folder in known and doc in known


async def test_a_limited_access_folder_with_no_readable_owner_is_skipped(world, monkeypatch):
    await world.checks.bind("u1", "reg-1", link(world.root), world.account, world.t1)
    folder = world.drive.add(T1, "Unclear", FOLDER_MIME, world.root, inheritedPermissionsDisabled=True)
    world.drive.share(folder, world.drive.account)
    real = world.drive._view

    def no_owner(who, meta):
        found = real(who, meta)
        if meta["id"] == folder:
            found["owners"] = []
        return found
    monkeypatch.setattr(world.drive, "_view", no_owner)
    assert folder not in await world.guard.discover("u1", world.root, world.account)   # fails closed


def test_the_walk_asks_for_inherited_access_and_never_for_names_of_people():
    from server.proof import GoogleRest
    fields = GoogleRest.FIELDS
    assert "inheritedPermissionsDisabled" in fields and "owners(permissionId)" in fields
    for named in ("lastModifyingUser", "sharingUser", "emailAddress", "displayName", "permissions(id,role,type,"):
        assert named not in fields


# ---- After folder_unshared, a re-share reruns the five checks before access resumes (05's page 43; 07's page 54) ----

async def unshared_then(world, role="writer"):
    await world.checks.bind("u1", "reg-1", link(world.root), world.account, world.t1)
    world.drive.unshare(world.root, world.drive.account)
    with pytest.raises(GwiError) as refused:
        await world.guard.root("u1", world.account)
    assert refused.value.code == "folder_unshared"
    assert (await world.registry.record(world.root))["unshared"] is True
    world.drive.share(world.root, world.drive.account, role)


async def test_a_reshare_passes_the_five_checks_again_and_access_resumes(world):
    await unshared_then(world)
    assert await world.guard.root("u1", world.account) == world.root
    assert (await world.registry.record(world.root))["unshared"] is False
    calls = [c["item"] for c in world.drive.calls]
    assert "root recheck" in calls and "scan" in calls   # the folder, owner, capabilities and the overlap scan again


async def test_a_reshare_as_viewer_stays_closed_until_editor(world):
    await unshared_then(world, role="reader")
    with pytest.raises(GwiError) as refused:
        await world.guard.root("u1", world.account)
    assert refused.value.code == "folder_not_editable"
    assert (await world.registry.record(world.root))["unshared"] is True
    world.drive.share(world.root, world.drive.account, "writer")
    assert await world.guard.root("u1", world.account) == world.root


async def test_a_reshare_by_another_owner_or_without_a_recorded_owner_is_refused(world):
    await unshared_then(world)
    world.drive.files[world.root]["owner"] = T2   # the folder changed hands while unshared
    with pytest.raises(GwiError) as refused:
        await world.guard.root("u1", world.account)
    assert refused.value.code == "folder_not_owned"
    world.drive.files[world.root]["owner"] = T1
    record = await world.registry.record(world.root)
    await world.docs.put("proof_roots", world.root, {k: v for k, v in record.items() if k != "owner"})   # bound earlier
    with pytest.raises(GwiError) as unverified:
        await world.guard.root("u1", world.account)
    assert unverified.value.code == "owner_unverified"   # a new bind records the owner


async def test_a_reshared_root_now_containing_another_members_root_is_refused(world):
    await world.checks.bind("u2", "reg-2", link(world.t2_root), world.account, world.t2)
    await unshared_then(world)
    world.drive.move_by_hand(world.t2_root, world.nested)
    with pytest.raises(GwiError) as refused:
        await world.guard.root("u1", world.account)
    assert refused.value.code == "folder_contains_other"


async def test_the_registry_keeps_a_hash_of_the_owner_never_the_id(world):
    await world.checks.bind("u1", "reg-1", link(world.root), world.account, world.t1)
    record = await world.registry.record(world.root)
    person = world.drive.person(T1)
    assert record["owner"] and person not in str(record)
