"""The shared rule scenarios (08's task table, T5; 05's page 25): tests/fixtures/rule-scenarios.json runs here against
the server's Tracker and in app/data/local-rules.test.ts against the browser's local rules, so local mode and the
server never fork. Each case's tracker, given in GET /api/tracker's shape, is written into a simulated sheet; the
change or event goes through the Tracker; the read after it must equal the case's expected tracker."""
import copy
import json
from datetime import date
from pathlib import Path

import pytest
from server.tracker import (COLOR_NUMBERS, CYCLE_LABELS, MEASURES, NOT_TODAY_CELL, MemoryLinkStore, SimulatedTracker,
                            Tracker, TrackerError, simulated_id)

FIXTURE = Path(__file__).resolve().parents[2] / "tests" / "fixtures" / "rule-scenarios.json"
CASES = json.loads(FIXTURE.read_text(encoding="utf-8"))["cases"]
HEADER = ["Item ID", "Category", "Bucket", "Sub-bucket", "Status", "Action Status - Day", "Friction", "Effort Points",
          "Current Focus", "Description", "Week", "Month", "Main Link"]
EMAIL = "owner@example.test"


def tabs(tracker):
    """A tracker in the API's shape, as the sheet would hold it."""
    daily = [HEADER]
    for row in tracker["rows"]:
        daily.append([row["itemId"], row["category"], row["bucket"], row["subBucket"], COLOR_NUMBERS[row["status"]],
                      COLOR_NUMBERS[row["actionStatusDay"]], None, None, row["currentFocus"] or None])
    cycle, check_in = tracker["cycle"], tracker["cycle"]["checkIn"] or {}
    opened = tracker["openDay"] is not None
    values = [tracker["openDay"], cycle["phase"] if opened else None, cycle["revision"], cycle["changedAt"],
              cycle["openedAt"], cycle["lastClosedDay"], cycle["closedAt"], *(check_in.get(m) for m in MEASURES),
              check_in.get("note"), None]
    block = [[label, value] for label, value in zip(CYCLE_LABELS, values)]
    for item in dict.fromkeys([*tracker["reflections"], *tracker["outcomes"]]):
        kept = tracker["outcomes"].get(item)
        block.append([item, tracker["reflections"].get(item) or None, NOT_TODAY_CELL if kept else None,
                      COLOR_NUMBERS[kept["previous"]] if kept and kept["previous"] else None])
    return {"Daily": daily, "LifeBuckets": block}


def comparable(tracker):
    """The read without its read time, which is the only field the two rule sets don't share."""
    return {key: value for key, value in copy.deepcopy(tracker).items() if key not in ("readAt", "assistant")}


async def setup(case):
    google, store = SimulatedTracker(), MemoryLinkStore()
    google.control({"sheet": simulated_id("owner"), "tabs": tabs(case["tracker"])})
    await store.link("owner", simulated_id("owner"), EMAIL, "2026-12-01T00:00:00Z")
    tracker = Tracker(google, store, google.share_with, today=lambda: date.fromisoformat(case.get("today", "2026-12-12")),
                      now=lambda: case.get("now", "2026-12-12T20:00:00Z"))
    return tracker


def test_the_fixture_covers_changes_events_refusals_and_outcomes():
    assert len(CASES) >= 25 and len({case["name"] for case in CASES}) == len(CASES)
    fields = {change["field"] for case in CASES for change in case.get("changes", [])}
    assert fields == {"status", "day", "reflection", "outcome"}
    events = {case["event"]["event"] for case in CASES if "event" in case}
    assert events == {"open", "next", "back", "cancel", "review", "close"}


@pytest.mark.parametrize("case", CASES, ids=[case["name"] for case in CASES])
async def test_the_server_rules_give_each_scenarios_answer(case):
    tracker = await setup(case)
    before = comparable(await tracker.load("owner", EMAIL))
    assert before == comparable(case["tracker"]), "the fixture's tracker must read back as given"
    expect = case["expect"]
    if "changes" in case:
        answer = await tracker.changes("owner", EMAIL, case["changes"])
        assert [[r["outcome"], r["code"]] for r in answer["results"]] == \
            [[r["outcome"], r.get("code")] for r in expect["results"]]
        assert comparable(answer) == {**comparable(expect["tracker"]), "results": answer["results"]}
    else:
        event = case["event"]
        shown = case.get("shown") or {"openDay": case["tracker"]["openDay"], "phase": case["tracker"]["cycle"]["phase"],
                                      "revision": case["tracker"]["cycle"]["revision"]}
        run = tracker.cycle("owner", EMAIL, event["event"], shown, day=event.get("date"), to=event.get("to"),
                            check_in=event.get("checkIn"))
        if expect.get("code"):
            with pytest.raises(TrackerError) as refused:
                await run
            assert refused.value.code == expect["code"]
            assert comparable(await tracker.load("owner", EMAIL)) == before, "a refusal changes nothing"
        else:
            await run
    if "tracker" in expect and "event" in case:
        assert comparable(await tracker.load("owner", EMAIL)) == comparable(expect["tracker"])
