"""The Drive adapter's root boundary, its closed list of operations, and the server-side folder browser."""
import pytest
from server.gwi import FOLDER_MIME, SHEET_MIME, GwiError
from server.gwi.drive import OPERATIONS, MemberDrive, Principal
from server.gwi.simulated import SimulatedComponent

EMAIL = "member@example.test"


@pytest.fixture
async def world():
    c = SimulatedComponent()
    await c.connect("u1", "reg-1", EMAIL)
    g = c.google
    c.root = g.add_folder(EMAIL, "LifeBuckets")
    c.inner = g.add_folder(EMAIL, "Buckets", c.root)
    c.history = g.add_folder(EMAIL, "History", c.root)
    c.doc = g.add_doc(EMAIL, "A1 README", c.inner, text="Read before bed.")
    c.sheet = g.add_sheet(EMAIL, "Plan", c.root, tabs={"Data": [["k", "v"]]})
    c.outside = g.add_folder(EMAIL, "Taxes")
    c.outside_doc = g.add_doc(EMAIL, "A1 README", c.outside, text="Read before bed.")
    c.tracker = g.add_sheet(EMAIL, "Old tracker", None, tabs={"Daily": [["Item ID"]]})
    c.in_to_in = g.add_shortcut(EMAIL, "README link", c.doc, c.root)
    c.in_to_out = g.add_shortcut(EMAIL, "Taxes link", c.outside_doc, c.root)
    c.shared = g.add_shared_drive_folder(EMAIL, "Team")
    c.member = c.drive(Principal("u1", "reg-1", root_id=c.root, tracker_id=c.tracker, history_id=c.history))
    return c


async def refused(call, code="outside_root"):
    with pytest.raises(GwiError) as error:
        await call
    assert error.value.code == code


def flagged(world):
    return [e for e in world.docs.data.get("audit", {}).values() if e["flagged"]]


async def test_a_file_inside_the_root_is_reached_and_one_outside_is_refused_and_flagged(world):
    assert (await world.member.get(world.doc))["name"] == "A1 README"
    await refused(world.member.get(world.outside_doc))
    entries = flagged(world)
    assert [(e["kind"], e["fileId"], e["outcome"]) for e in entries] == [("drive.get", world.outside_doc, "outside_root")]
    assert set(entries[0]) == {"regId", "kind", "fileId", "outcome", "at", "flagged"}


async def test_listings_go_by_parent_and_find_walks_the_root_only(world):
    names = {f["name"] for f in await world.member.children(world.root)}
    assert names == {"Buckets", "History", "Plan", "README link", "Taxes link"}
    await refused(world.member.children(world.outside))
    found = await world.member.find(name="A1 README")
    assert [f["id"] for f in found] == [world.doc]
    listed = {c["file"] for c in world.google.calls if c["op"] == "drive.list"}
    assert world.outside not in listed and f"root:{EMAIL}" not in listed


async def test_a_shortcut_is_followed_only_when_it_and_its_target_are_inside(world):
    assert (await world.member.get(world.in_to_in))["id"] == world.in_to_in
    await refused(world.member.get(world.in_to_out))


async def test_create_and_copy_need_a_destination_inside_and_tag_what_they_make(world):
    made = await world.member.create("LifeBuckets", SHEET_MIME, world.root, {"role": "tracker"})
    assert made["appProperties"] == {"lifebuckets": "reg-1", "role": "tracker"} and made["parents"] == [world.root]
    copy = await world.member.copy(world.sheet, "2026-12-12 — LifeBuckets — 2026-12-12T20-00-00Z", world.history, {"close": "c1"})
    assert copy["parents"] == [world.history] and copy["appProperties"]["close"] == "c1"
    before = len(world.google.files)
    await refused(world.member.create("Leak", FOLDER_MIME, world.outside, {}))
    await refused(world.member.copy(world.sheet, "Leak", world.outside, {}))
    await refused(world.member.copy(world.outside_doc, "Leak", world.history, {}))
    assert len(world.google.files) == before


async def test_the_recorded_tracker_is_the_one_file_allowed_outside_the_root(world):
    assert (await world.member.get(world.tracker))["id"] == world.tracker
    other = world.google.add_sheet(EMAIL, "Another sheet", None)
    await refused(world.member.get(other))
    stranger = MemberDrive(world.google, world.credentials, world.audit, Principal("u1", "reg-1", root_id=world.root))
    await refused(stranger.get(world.tracker))


@pytest.mark.parametrize("op", ["drive.delete", "drive.trash", "drive.emptyTrash", "drive.permissions.create",
                                "drive.transferOwnership", "drive.revisions.list", "drive.search", "drive.move"])
async def test_operations_outside_the_closed_list_are_refused_and_have_no_code_path(world, op):
    assert op not in OPERATIONS
    await refused(world.member.perform(op, world.doc), "operation_not_allowed")
    for name in ("delete", "trash", "empty_trash", "share", "permissions", "search"):
        assert not hasattr(world.member, name) and not hasattr(world.google, name)
    assert flagged(world)[-1]["outcome"] == "operation_not_allowed"


async def test_a_shared_drive_a_trashed_file_and_a_chain_deeper_than_twenty_fail_closed(world):
    await refused(world.member.get(world.shared))
    trashed = world.google.add_doc(EMAIL, "Old", world.root)
    world.google.files[trashed]["trashed"] = True
    await refused(world.member.get(trashed))
    parent = world.root
    for level in range(22):
        parent = world.google.add_folder(EMAIL, f"Level {level}", parent)
    deep = world.google.add_doc(EMAIL, "Deep", parent)
    fresh = world.drive(Principal("u1", "reg-1", root_id=world.root))
    await refused(fresh.get(deep))


async def test_only_lifebuckets_own_files_can_be_renamed(world):
    made = await world.member.copy(world.sheet, "copy", world.history, {"close": "c1"})
    renamed = await world.member.set_properties(made["id"], {"verified": "false"}, name="(not verified) copy")
    assert renamed["name"] == "(not verified) copy" and renamed["appProperties"]["verified"] == "false"
    await refused(world.member.set_properties(world.doc, {}, name="Renamed"), "operation_not_allowed")
    assert world.google.files[world.doc]["name"] == "A1 README"


async def test_with_no_root_yet_every_file_is_outside(world):
    unset = world.drive(Principal("u1", "reg-1"))
    await refused(unset.get(world.doc))
    await refused(unset.find(name="A1 README"))


async def test_the_folder_browser_lists_my_drive_folders_by_name_only(world):
    browser = world.browser()
    top = await browser.folders("u1", "reg-1")
    assert [f["name"] for f in top] == ["LifeBuckets", "Taxes"] and all(set(f) == {"id", "name"} for f in top)
    inside = await browser.folders("u1", "reg-1", world.root)
    assert [f["name"] for f in inside] == ["Buckets", "History"]
    await refused(browser.folders("u1", "reg-1", world.shared))
    await refused(browser.folders("u1", "reg-1", world.doc))


async def test_another_accounts_files_are_never_reached(world):
    theirs = world.google.add_folder("other@example.test", "Theirs")
    await refused(world.member.get(theirs))
    with pytest.raises(GwiError):
        await world.browser().folders("u2", "reg-2")


# ---- SPRINT-013's routing (05's page 41; S013-AC05): two identities, the walk as the account ------------------------

class Recorded:
    """The simulated Google API, recording which token each call carried."""
    def __init__(self, inner):
        self.inner, self.calls = inner, []

    def __getattr__(self, name):
        method = getattr(self.inner, name)

        async def call(token, *args, **kwargs):
            self.calls.append((name, token))
            return await method(token, *args, **kwargs)
        return call


ACCOUNT_TOKEN = "sim-account-token"


@pytest.fixture
async def routed(world):
    from server.gwi.docs import MemberDocs
    from server.gwi.sheets import MemberSheets
    world.google.access_tokens[ACCOUNT_TOKEN] = {"email": EMAIL, "scopes": {"https://www.googleapis.com/auth/drive"}}
    world.api = Recorded(world.google)

    async def account():
        return ACCOUNT_TOKEN
    principal = Principal("u1", "reg-1", root_id=world.root, history_id=world.history)
    world.routed = MemberDrive(world.api, world.credentials, world.audit, principal, account=account)
    world.routed_sheets, world.routed_docs = MemberSheets(world.api, world.routed), MemberDocs(world.api, world.routed)
    world.member_token = await world.credentials.access_token("u1")
    return world


def tokens(world, *names):
    return {token for name, token in world.api.calls if not names or name in names}


async def test_walks_metadata_and_listing_run_as_the_account(routed):
    await routed.routed.get(routed.doc)
    await routed.routed.children(routed.root)
    await routed.routed.find(name="Plan")
    assert tokens(routed) == {ACCOUNT_TOKEN}


@pytest.mark.parametrize("mime", [FOLDER_MIME, SHEET_MIME, "application/vnd.google-apps.document"])
async def test_creates_and_copies_use_only_the_members_grant_folders_included(routed, mime):
    made = await routed.routed.create("New", mime, routed.root, {})
    assert tokens(routed, "create") == {routed.member_token}
    copied = await routed.routed.copy(routed.sheet, "Copy", routed.root, {})
    assert tokens(routed, "copy") == {routed.member_token}
    assert ACCOUNT_TOKEN not in tokens(routed, "create", "copy")   # the account's client makes nothing
    assert tokens(routed, "get") == {ACCOUNT_TOKEN}   # every boundary walk before the grant acts is the account's
    assert made["id"] and copied["id"]


async def test_the_tracker_lifebuckets_made_uses_the_grant_and_other_sheets_the_account(routed):
    tracker = await routed.routed.create("LifeBuckets tracker", SHEET_MIME, routed.root, {})
    routed.api.calls.clear()
    await routed.routed_sheets.read_ranges(tracker["id"], ["Sheet1!A1:B2"])
    assert tokens(routed, "read_ranges") == {routed.member_token}
    await routed.routed_sheets.read_ranges(routed.sheet, ["Data!A1:B2"])   # a Sheet the member made, not LifeBuckets
    assert ACCOUNT_TOKEN in tokens(routed, "read_ranges")
    await routed.routed_sheets.write_range(routed.sheet, "Data!A2:B2", [["x", "y"]])
    writes = [token for name, token in routed.api.calls if name == "write_range"]
    assert writes == [ACCOUNT_TOKEN]   # an existing file in the root is changed as the account


async def test_an_existing_doc_is_read_and_appended_as_the_account(routed):
    assert await routed.routed_docs.read(routed.doc) == "Read before bed."
    await routed.routed_docs.append(routed.doc, "One more line.")
    assert tokens(routed, "text", "append") == {ACCOUNT_TOKEN}


async def test_each_audit_record_names_the_identity_and_the_legacy_flow_is_all_member(routed):
    await routed.routed.get(routed.doc)
    await routed.routed.create("Made", SHEET_MIME, routed.root, {})
    entries = sorted((e["kind"], e.get("identity")) for e in routed.docs.data["audit"].values() if e["outcome"] == "ok")
    assert ("drive.get", "account") in entries and ("drive.create", "member") in entries
    routed.docs.data["audit"].clear()
    await routed.member.get(routed.doc)   # SPRINT-012's flow: no account, the member's grant
    assert [e.get("identity") for e in routed.docs.data["audit"].values()] == ["member"]
