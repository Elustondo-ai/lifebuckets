"""The Docs adapter, for S012-AC18: a Doc in the root that LifeBuckets neither made nor picked is found, read and
changed once; the same Doc outside the root is neither found, read nor changed."""
import pytest
from server.gwi import DOC_MIME, GwiError
from server.gwi.drive import Principal
from server.gwi.simulated import SimulatedComponent

EMAIL = "member@example.test"
KNOWN = "Bucket A1: read before bed."


@pytest.fixture
async def world():
    c = SimulatedComponent()
    await c.connect("u1", "reg-1", EMAIL)
    g = c.google
    c.root = g.add_folder(EMAIL, "LifeBuckets")
    notes = g.add_folder(EMAIL, "Notes", c.root)
    c.doc = g.add_doc(EMAIL, "ChatGPT notes", notes, text=KNOWN)   # made by another app, never tagged
    c.outside = g.add_doc(EMAIL, "ChatGPT notes", g.add_folder(EMAIL, "Elsewhere"), text=KNOWN)
    c.drive_ = c.drive(Principal("u1", "reg-1", root_id=c.root))
    c.docs_ = c.documents(c.drive_)
    return c


async def test_ac18_the_doc_in_the_root_is_found_read_and_changed_once(world):
    found = await world.drive_.find(name="ChatGPT notes", mime=DOC_MIME)
    assert [f["id"] for f in found] == [world.doc] and "lifebuckets" not in found[0]["appProperties"]
    assert KNOWN in await world.docs_.read(world.doc)
    await world.docs_.append(world.doc, "\nLifeBuckets was here.")
    assert world.google.texts[world.doc] == KNOWN + "\nLifeBuckets was here."
    assert world.google.files[world.doc]["revisions"] == 1


async def test_ac18_the_same_doc_outside_the_root_is_not_found_read_or_changed(world):
    assert world.outside not in [f["id"] for f in await world.drive_.find(name="ChatGPT notes")]
    for call in (world.docs_.read(world.outside), world.docs_.append(world.outside, "marker")):
        with pytest.raises(GwiError) as refused:
            await call
        assert refused.value.code == "outside_root"
    assert world.google.texts[world.outside] == KNOWN and "revisions" not in world.google.files[world.outside]
    assert not [c for c in world.google.calls if c["op"].startswith("docs.") and c["file"] == world.outside]


async def test_only_reading_and_appending_exist(world):
    assert {name for name in dir(world.docs_) if not name.startswith("_")} == {"api", "append", "drive", "read"}
    with pytest.raises(ValueError):
        await world.docs_.append(world.doc, "")
    with pytest.raises(ValueError):
        await world.docs_.append(world.doc, "x" * 1001)
    sheet = world.google.add_sheet(EMAIL, "Not a doc", world.root)
    with pytest.raises(GwiError):
        await world.docs_.read(sheet)
