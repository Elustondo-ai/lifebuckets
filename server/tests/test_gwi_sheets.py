"""The Sheets adapter: a member's spreadsheets under their grant, inside the root or as the recorded tracker."""
import pytest
from server.gwi import SHEET_MIME, GwiError
from server.gwi.drive import Principal
from server.gwi.simulated import SimulatedComponent

EMAIL = "member@example.test"


@pytest.fixture
async def world():
    c = SimulatedComponent()
    await c.connect("u1", "reg-1", EMAIL)
    g = c.google
    c.root = g.add_folder(EMAIL, "LifeBuckets")
    # S012-AC18: a Sheet already in the root, made by hand or another app: LifeBuckets neither created nor picked it.
    c.found = g.add_sheet(EMAIL, "Reading list", c.root, tabs={"Data": [["Book", "Read"], ["Walden", "no"]]})
    c.outside = g.add_sheet(EMAIL, "Reading list", None, tabs={"Data": [["Book", "Read"], ["Walden", "no"]]})
    c.tracker = g.add_sheet(EMAIL, "Old tracker", None, tabs={"Daily": [["Item ID"]]})
    c.drive_ = c.drive(Principal("u1", "reg-1", root_id=c.root, tracker_id=c.tracker))
    c.sheets_ = c.sheets(c.drive_)
    return c


def writes(world, sheet):
    return [w for w in world.google.sheets_world.writes if w["sheet"] == sheet]


async def test_ac18_a_sheet_in_the_root_is_found_read_and_changed_once_and_its_copy_outside_is_not(world):
    found = await world.drive_.find(name="Reading list", mime=SHEET_MIME)
    assert [f["id"] for f in found] == [world.found]
    values, = await world.sheets_.read_ranges(world.found, ["Data!A1:B2"])
    assert values[1] == ["Walden", "no"]
    await world.sheets_.write_range(world.found, "Data!B2", [["yes, by LifeBuckets"]])
    assert len(writes(world, world.found)) == 1
    assert world.google.sheets_world.files[world.found]["tabs"]["Data"][1][1] == "yes, by LifeBuckets"
    for call in (world.sheets_.read_ranges(world.outside, ["Data!A1:B2"]),
                 world.sheets_.write_range(world.outside, "Data!B2", [["marker"]])):
        with pytest.raises(GwiError) as refused:
            await call
        assert refused.value.code == "outside_root"
    assert writes(world, world.outside) == [] and world.google.sheets_world.files[world.outside]["tabs"]["Data"][1][1] == "no"
    assert not [c for c in world.google.sheets_world.calls if c["sheet"] == world.outside]


async def test_the_recorded_tracker_outside_the_root_is_read_by_its_id(world):
    assert await world.sheets_.tab_titles(world.tracker) == ["Daily"]


async def test_the_schema_version_is_developer_metadata(world):
    assert await world.sheets_.schema(world.found) is None
    await world.sheets_.set_schema(world.found, 2)
    assert await world.sheets_.schema(world.found) == 2
    await world.sheets_.set_schema(world.found, 3)
    assert await world.sheets_.schema(world.found) == 3


@pytest.mark.parametrize("request_", [{"deleteSheet": {"sheetId": 0}}, {"insertDimension": {}}, {"deleteDimension": {}}])
async def test_the_tracker_rules_never_remove_or_insert_a_tab_row_or_column(world, request_):
    with pytest.raises(GwiError) as refused:
        await world.sheets_.batch_update(world.found, [request_])
    assert refused.value.code == "operation_not_allowed" and writes(world, world.found) == []


async def test_a_doc_is_not_a_sheet(world):
    doc = world.google.add_doc(EMAIL, "Notes", world.root)
    with pytest.raises(GwiError) as refused:
        await world.sheets_.read_ranges(doc, ["A1:A1"])
    assert refused.value.code == "outside_root"
