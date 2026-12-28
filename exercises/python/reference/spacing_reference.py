"""Reference solution for the DRC Lesson 04 Python practice: the same-layer horizontal spacing checker.

Written independently of the page's JavaScript model (site/js/domain.js): the gap is computed here as
max(0, b.x0 - a.x1, a.x0 - b.x1) and the pairs come from itertools.combinations, so the two implementations do not
share a formula. tests/crosslang.test.mjs compares them on hundreds of random layouts.

Model (docs/model-spec.md): integer rectangles {id, layer, x0, y0, x1, y1} with x0 < x1, y0 < y1; a deck of rules.
For every rule of type "space" (in deck order) the shapes on its layer (input order) are compared as unordered pairs
i < j. A pair is eligible only if its y intervals overlap strictly. Its horizontal edge-to-edge gap is reported as a
violation when gap < limit (equality is allowed). Left/right: smaller x0 first, ties keep input order.
"""
from __future__ import annotations

import math
from itertools import combinations

COORDS = ("x0", "y0", "x1", "y1")


def _is_int(v):
    return isinstance(v, int) and not isinstance(v, bool)


def validate_layout(layout):
    """Return a list of problems ({code, index?, ...}); [] means valid. Nothing is fixed silently."""
    probs = []
    shapes = layout.get("shapes") if isinstance(layout, dict) else None
    deck = layout.get("deck") if isinstance(layout, dict) else None
    if not isinstance(shapes, list):
        return [{"code": "shapes-not-list"}]
    if not isinstance(deck, list):
        return [{"code": "deck-not-list"}]
    ids = set()
    for i, s in enumerate(shapes):
        if not isinstance(s, dict):
            probs.append({"code": "not-a-shape", "index": i})
            continue
        sid = s.get("id")
        if not isinstance(sid, str) or not sid.strip():
            probs.append({"code": "id", "index": i})
        elif sid in ids:
            probs.append({"code": "dup-id", "index": i})
        else:
            ids.add(sid)
        if not isinstance(s.get("layer"), str) or not s["layer"].strip():
            probs.append({"code": "layer", "index": i})
        bad = False
        for k in COORDS:
            v = s.get(k)
            if v is None:
                probs.append({"code": "missing", "index": i, "field": k})
                bad = True
            elif isinstance(v, bool) or not isinstance(v, (int, float)) or (isinstance(v, float) and not math.isfinite(v)):
                probs.append({"code": "not-finite", "index": i, "field": k})
                bad = True
            elif isinstance(v, float):
                probs.append({"code": "not-integer", "index": i, "field": k})
                bad = True
        if bad:
            continue
        if s["x0"] == s["x1"]:
            probs.append({"code": "zero-width", "index": i})
        elif s["x0"] > s["x1"]:
            probs.append({"code": "reversed-x", "index": i})
        if s["y0"] == s["y1"]:
            probs.append({"code": "zero-height", "index": i})
        elif s["y0"] > s["y1"]:
            probs.append({"code": "reversed-y", "index": i})
    rids = set()
    for i, r in enumerate(deck):
        if not isinstance(r, dict):
            probs.append({"code": "not-a-rule", "index": i})
            continue
        rid = r.get("id")
        if not isinstance(rid, str) or not rid.strip():
            probs.append({"code": "rule-id", "index": i})
        elif rid in rids:
            probs.append({"code": "dup-rule", "index": i})
        else:
            rids.add(rid)
        if r.get("type") != "space":
            continue
        if not isinstance(r.get("layer"), str) or not r["layer"].strip():
            probs.append({"code": "rule-layer", "index": i})
        lim = r.get("limit")
        if lim is None:
            probs.append({"code": "limit-missing", "index": i})
        elif isinstance(lim, bool) or not isinstance(lim, (int, float)) or (isinstance(lim, float) and not math.isfinite(lim)):
            probs.append({"code": "limit-not-finite", "index": i})
        elif isinstance(lim, float):
            probs.append({"code": "limit-not-integer", "index": i})
        elif lim < 0:
            probs.append({"code": "limit-negative", "index": i})
    return probs


def y_overlap(a, b):
    """True when the y intervals share more than a point."""
    return max(a["y0"], b["y0"]) < min(a["y1"], b["y1"])


def horiz_gap(a, b):
    """Edge-to-edge horizontal distance of two rectangles (0 when their x intervals overlap or touch)."""
    return max(0, b["x0"] - a["x1"], a["x0"] - b["x1"])


def check_spacing(layout):
    """List of violation records, in loop order. Raises ValueError on malformed input."""
    probs = validate_layout(layout)
    if probs:
        raise ValueError(f"invalid layout: {probs[:3]}")
    out = []
    for rule in (r for r in layout["deck"] if r.get("type") == "space"):
        same = [s for s in layout["shapes"] if s["layer"] == rule["layer"]]
        for a, b in combinations(same, 2):
            if not y_overlap(a, b):
                continue
            gap = horiz_gap(a, b)
            if gap < rule["limit"]:
                left, right = (a, b) if a["x0"] <= b["x0"] else (b, a)
                out.append({"rule_id": rule["id"], "type": "space", "layer": rule["layer"],
                            "shapes": [left["id"], right["id"]], "value": gap, "limit": rule["limit"]})
    return out


def trace_spacing(layout):
    """Optional instrumentation: one row per pair operation {rule, a, b, verdict, gap}. Bounded by the pair count."""
    rows = []
    for rule in (r for r in layout["deck"] if r.get("type") == "space"):
        same = [s for s in layout["shapes"] if s["layer"] == rule["layer"]]
        for a, b in combinations(same, 2):
            if not y_overlap(a, b):
                rows.append({"rule": rule["id"], "a": a["id"], "b": b["id"], "verdict": "skip", "gap": None})
                continue
            g = horiz_gap(a, b)
            rows.append({"rule": rule["id"], "a": a["id"], "b": b["id"], "verdict": "violation" if g < rule["limit"] else "allowed", "gap": g})
    return rows
