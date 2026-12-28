"""Checker for the DRC Lesson 04 Python practice (same-layer horizontal spacing).

  python3 check.py                                          # checks spacing_starter.py
  python3 check.py --module reference/spacing_reference.py  # checks the reference

Exit code 0 only when every case passes. Expected values in fixtures/cases.json were computed by the lesson's
JavaScript model (site/js/domain.js) and the small ones were checked by hand (tools/py_cases.mjs).
Violation records are compared as a set (the list order is not graded), but every record must have the right
rule, layer, pair, left/right order, gap and limit, so a right COUNT with a wrong record still fails.
"""
from __future__ import annotations

import argparse
import importlib.util
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
REC_KEYS = ("rule_id", "type", "layer", "shapes", "value", "limit")


def load(path: Path):
    spec = importlib.util.spec_from_file_location("student_spacing", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def plain(v):
    """Tuples -> lists, integral floats -> int, recursively, so results compare with the JSON expectations."""
    if isinstance(v, (list, tuple)):
        return [plain(x) for x in v]
    if isinstance(v, dict):
        return {str(k): plain(x) for k, x in v.items()}
    if isinstance(v, float) and v.is_integer():
        return int(v)
    return v


def key(r):
    return (r["rule_id"], tuple(sorted(map(str, r["shapes"]))))


def record_problem(got, exp):
    """None when the returned records equal the expected ones (as a set), else the first difference in words."""
    if not isinstance(got, list):
        return f"check_spacing must return a list, got {type(got).__name__}"
    for i, r in enumerate(got):
        if not isinstance(r, dict):
            return f"record {i} is not a dict: {r!r}"
        missing = [k for k in REC_KEYS if k not in r]
        if missing:
            return f"record {i} has no {', '.join(missing)}"
        if not isinstance(r["shapes"], list) or len(r["shapes"]) != 2:
            return f"record {i}: shapes must be [left_id, right_id]"
        if r["shapes"][0] == r["shapes"][1]:
            return f"record {i}: a shape paired with itself"
    keys = [key(r) for r in got]
    dup = sorted({k for k in keys if keys.count(k) > 1})
    if dup:
        return f"duplicate records {dup[:3]}: each pair once per rule (j starts at i + 1)"
    want = {key(e): e for e in exp}
    lost = [k for k in want if k not in keys]
    if lost:
        return f"missing violations {lost[:3]} (got {len(got)}, expected {len(exp)})"
    extra = [k for k in keys if k not in want]
    if extra:
        return f"unexpected violations {extra[:3]} (got {len(got)}, expected {len(exp)}): check the y test, < vs <= and the layer filter"
    for r in got:
        e = want[key(r)]
        for k in ("type", "layer", "value", "limit"):
            if r[k] != e[k]:
                return f"{e['rule_id']} {e['shapes']}: {k} is {r[k]!r}, expected {e[k]!r}"
        if r["shapes"] != e["shapes"]:
            return f"{e['rule_id']} {e['shapes']}: left/right order is {r['shapes']}; left is the smaller x0 (ties: input order)"
    return None


def trace_problem(got, exp):
    if not isinstance(got, list):
        return "trace_spacing must return a list"
    if len(got) != len(exp):
        return f"{len(got)} trace rows, expected {len(exp)} (one per pair operation)"
    for i, (g, e) in enumerate(zip(got, exp)):
        if not isinstance(g, dict):
            return f"row {i} is not a dict"
        for k in ("rule", "a", "b", "verdict", "gap"):
            if g.get(k) != e[k]:
                return f"row {i} ({e['rule']} {e['a']}-{e['b']}): {k} is {g.get(k)!r}, expected {e[k]!r}"
    return None


def run_case(mod, case, data=None):
    fn, exp, args = case["fn"], case.get("expect"), case.get("args", {})
    try:
        f = getattr(mod, fn, None)
        if f is None:
            if case.get("optional"):
                return True, "optional: not provided"
            return False, f"function {fn} is missing"
        if case.get("raises"):
            try:
                f(args["layout"])
            except NotImplementedError:
                raise
            except ValueError:
                return True, "ValueError raised as expected"
            except Exception as e:  # noqa: BLE001
                return False, f"expected ValueError, got {type(e).__name__}: {e}"
            return False, "expected ValueError, nothing was raised (invalid input must not be fixed silently)"
        if fn in ("y_overlap", "horiz_gap"):
            got = plain(f(dict(args["a"]), dict(args["b"])))
            if fn == "y_overlap" and not isinstance(got, bool):
                return False, f"y_overlap must return True or False, got {got!r}"
            return (got == exp, "ok" if got == exp else f"got {got!r}, expected {exp!r}")
        if fn == "check_spacing":
            bad = record_problem(plain(f(json.loads(json.dumps(args["layout"])))), exp)
            return (bad is None, bad or "ok")
        if fn == "trace_spacing":
            bad = trace_problem(plain(f(json.loads(json.dumps(args["layout"])))), exp)
            return (bad is None, bad or "ok")
        return False, f"unknown function {fn}"
    except NotImplementedError:
        return False, "not implemented yet"
    except Exception as e:  # noqa: BLE001
        return False, f"{type(e).__name__}: {e}"


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--module", default=str(HERE / "spacing_starter.py"))
    args = ap.parse_args(argv)
    mod = load(Path(args.module))
    data = json.loads((HERE / "fixtures/cases.json").read_text(encoding="utf-8"))
    ok_all = True
    for case in data["cases"]:
        ok, info = run_case(mod, case, data)
        ok_all &= ok
        tag = "PASS" if ok else ("TODO" if info == "not implemented yet" else "FAIL")
        print(f"{tag}  {case['name']}" + ("" if ok else f"  ({info})"))
    print("All tests passed." if ok_all else "Some tests did not pass.")
    return 0 if ok_all else 1


if __name__ == "__main__":
    sys.exit(main())
