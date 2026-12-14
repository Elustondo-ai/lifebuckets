"""Create, then place (Pablo's Q12; 06's page 22, C6) against the simulated two-identity Drive."""
import pytest
from server.gwi import DOC_MIME, FOLDER_MIME, SHEET_MIME
from server.gwi.placement import PLACEMENTS, CreateThenPlace, placement_key
from server.gwi.simulated import MemoryDocs, SimulatedProofDrive

T1 = "t1@example.test"


@pytest.fixture
def world():
    drive = SimulatedProofDrive(drive_file_parents="app")   # C1 failed: the grant can't create in T1's folder
    w = type("World", (), {})()
    w.drive, w.docs = drive, MemoryDocs()
    w.account, w.t1 = drive.identity("account"), drive.identity(T1)
    w.root = drive.add(T1, "LB013-root")
    drive.share(w.root, drive.account)
    w.place = CreateThenPlace(w.docs, drive.account, clock=lambda: 1000.0)
    w.perm = drive.person(T1)
    w.checked = []

    async def verify(file_id):
        w.checked.append(file_id)
        return drive.files[file_id]["parents"] == [w.root]
    w.verify = verify
    return w


async def run(w, label="Placed Doc", mime=DOC_MIME, **kw):
    return await w.place.run("u1", label, label, mime, w.root, w.t1, w.account, w.perm, w.verify, **kw)


async def test_a_new_file_is_placed_owned_by_the_member_with_no_direct_share_left(world):
    done = await run(world)
    assert done["status"] == "placed" and done["inTarget"] and done["ownedByMember"]
    assert done["directShareLeft"] is False and done["movedBy"] == "account"
    file_id = world.docs.data[PLACEMENTS][placement_key("u1", "Placed Doc")]["fileId"]
    meta = world.drive.files[file_id]
    assert meta["parents"] == [world.root] and meta["owner"] == T1 and world.drive.account not in meta["shares"]
    assert world.checked == [file_id]
    assert file_id not in str(done)   # the answer names no ID


async def test_a_run_cut_off_after_the_create_is_finished_by_the_next_run_with_no_second_file(world):
    cut = await run(world, cut_after_create=True)
    assert cut["status"] == "cut"
    made = [f for f in world.drive.files.values() if f["name"] == "Placed Doc"]
    assert len(made) == 1 and made[0]["parents"] == [world.drive.root(T1)]
    done = await run(world)
    assert done["status"] == "placed" and done["resumed"] is True
    assert len([f for f in world.drive.files.values() if f["name"] == "Placed Doc"]) == 1
    again = await run(world)
    assert again["status"] == "placed" and again["state"] == "done"


async def test_a_tracked_file_that_vanished_is_reported_and_forgotten(world):
    await run(world, cut_after_create=True)
    file_id = world.docs.data[PLACEMENTS][placement_key("u1", "Placed Doc")]["fileId"]
    del world.drive.files[file_id]
    gone = await run(world)
    assert gone["status"] == "orphan_missing"
    assert placement_key("u1", "Placed Doc") not in world.docs.data[PLACEMENTS]


async def test_when_both_identities_are_refused_the_move_the_share_is_still_removed(world):
    world.drive.unshare(world.root, world.drive.account)   # the account can't reach the target
    failed = await run(world, label="Stuck Sheet", mime=SHEET_MIME)
    assert failed["status"] == "move_failed" and failed["unshared"] is True
    record = world.docs.data[PLACEMENTS][placement_key("u1", "Stuck Sheet")]
    meta = world.drive.files[record["fileId"]]
    assert meta["parents"] == [world.drive.root(T1)] and world.drive.account not in meta["shares"]


async def test_the_members_grant_moves_it_when_the_account_is_refused(world):
    target = world.drive.add(T1, "App folder", FOLDER_MIME, world.drive.root(T1), app=T1)
    world.drive.share(target, world.drive.account, "reader")   # the account may read but not add

    async def verify(file_id):
        return world.drive.files[file_id]["parents"] == [target]
    done = await world.place.run("u1", "Doc", "Doc", DOC_MIME, target, world.t1, world.account, world.perm, verify)
    assert done["status"] == "placed" and done["movedBy"] == "member"


async def test_success_is_reported_only_once_the_root_check_accepts_the_file(world):
    async def never(file_id):
        return False
    refused = await world.place.run("u1", "Doc", "Doc", DOC_MIME, world.root, world.t1, world.account, world.perm,
                                    never)
    assert refused["status"] == "verify_failed"
    assert world.docs.data[PLACEMENTS][placement_key("u1", "Doc")]["state"] == "moved"
