"""The Python practice: the reference passes every case; the untouched starter passes none of the computing cases;
cases are in sync with the browser bundle; typical wrong implementations fail with a message that names the problem."""
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PY = ROOT / "exercises/python"
REF = (PY / "reference/spacing_reference.py").read_text()
CASES = json.loads((PY / "fixtures/cases.json").read_text())["cases"]


def run(*args):
    return subprocess.run([sys.executable, "check.py", *args], cwd=PY, capture_output=True, text=True, timeout=60)


def test_reference_passes():
    r = run("--module", "reference/spacing_reference.py")
    assert r.returncode == 0, r.stdout + r.stderr
    assert "All tests passed." in r.stdout


def test_starter_is_todo():
    r = run()
    assert r.returncode == 1
    computing = [c for c in CASES if not c.get("raises") and not c.get("optional")]
    assert r.stdout.count("TODO") == len(computing), r.stdout
    assert "FAIL" not in r.stdout


def test_browser_bundle_matches_sources():
    ex = json.loads((ROOT / "site/python-lab/exercise.json").read_text())
    assert ex["filename"] == "spacing_starter.py"
    assert ex["starter"] == (PY / "spacing_starter.py").read_text()
    assert ex["reference"] == REF
    assert ex["grader"] == (PY / "check.py").read_text()
    assert ex["fixtures"] == json.loads((PY / "fixtures/cases.json").read_text())
    fx = json.loads((ROOT / "fixtures/spacing-fixtures.json").read_text())
    assert set(ex["viz"]) == {"hand", "tiny", "mix", "transfer"}
    for k, v in ex["viz"].items():
        assert v["shapes"] == fx["scenes"][k]["shapes"] and v["deck"] == fx["scenes"][k]["deck"]


def _fails(tmp_path, src, needle):
    assert src != REF, "the mutation did not apply"
    f = tmp_path / "wrong.py"
    f.write_text(src)
    r = run("--module", str(f))
    assert r.returncode == 1, r.stdout
    assert needle in r.stdout, r.stdout


def test_less_equal_fails(tmp_path):
    _fails(tmp_path, REF.replace('if gap < rule["limit"]:', 'if gap <= rule["limit"]:'), "FAIL  check_spacing · Gap exactly equal to the limit  (unexpected violations")


def test_touching_y_fails(tmp_path):
    _fails(tmp_path, REF.replace('return max(a["y0"], b["y0"]) < min(a["y1"], b["y1"])', 'return max(a["y0"], b["y0"]) <= min(a["y1"], b["y1"])'), "FAIL  y_overlap · y intervals only touch")


def test_no_y_test_fails(tmp_path):
    _fails(tmp_path, REF.replace('            if not y_overlap(a, b):\n                continue\n', '', 1), "FAIL  check_spacing · Stacked (vertical spacing only)")


def test_centre_distance_fails(tmp_path):
    _fails(tmp_path, REF.replace('return max(0, b["x0"] - a["x1"], a["x0"] - b["x1"])', 'return abs((a["x0"] + a["x1"]) / 2 - (b["x0"] + b["x1"]) / 2)'), "FAIL  horiz_gap")


def test_signed_gap_fails(tmp_path):
    _fails(tmp_path, REF.replace('return max(0, b["x0"] - a["x1"], a["x0"] - b["x1"])', 'return b["x0"] - a["x1"]'), "FAIL  horiz_gap · Hand example: A, B, C B–A")


def test_both_orders_fails(tmp_path):
    src = REF.replace("from itertools import combinations", "from itertools import combinations, permutations").replace("for a, b in combinations(same, 2):\n            if not y_overlap(a, b):\n                continue\n            gap", "for a, b in permutations(same, 2):\n            if not y_overlap(a, b):\n                continue\n            gap", 1)
    _fails(tmp_path, src, "duplicate records")


def test_no_layer_filter_fails(tmp_path):
    _fails(tmp_path, REF.replace('same = [s for s in layout["shapes"] if s["layer"] == rule["layer"]]', 'same = list(layout["shapes"])', 1), "FAIL  check_spacing · Near neighbours on different layers")


def test_no_validation_fails(tmp_path):
    _fails(tmp_path, REF.replace("    if probs:\n        raise ValueError", "    if False:\n        raise ValueError"), "FAIL  check_spacing rejects fractional coordinate")


def test_left_right_order_fails(tmp_path):
    _fails(tmp_path, REF.replace('left, right = (a, b) if a["x0"] <= b["x0"] else (b, a)', 'left, right = a, b'), "left/right order")


def test_wrong_trace_fails(tmp_path):
    _fails(tmp_path, REF.replace('"verdict": "skip", "gap": None', '"verdict": "skip", "gap": 0'), "FAIL  trace_spacing")


def test_hand_goldens():
    by = {c["name"]: c["expect"] for c in CASES}
    assert by["check_spacing · Hand example: A, B, C"] == [{"rule_id": "S.M1", "type": "space", "layer": "M1", "shapes": ["A", "B"], "value": 1, "limit": 2}]
    tiny = next(v for k, v in by.items() if k.startswith("check_spacing · Source example"))
    assert [(v["shapes"], v["value"]) for v in tiny] == [(["A", "B"], 1)]
    assert by["check_spacing · Gap exactly equal to the limit"] == []
    assert by["check_spacing · Area overlap, limit 0"] == []
