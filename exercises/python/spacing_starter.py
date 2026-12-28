"""DRC Lesson 04 · Python practice: a same-layer horizontal spacing checker.

Fill in every TODO, then run:  python3 check.py

Model (the same as the lesson page):
  * a layout is {"shapes": [...], "deck": [...]}
  * a shape is {"id", "layer", "x0", "y0", "x1", "y1"}: integer DBU, x0 < x1 and y0 < y1
  * a space rule is {"id", "type": "space", "layer", "limit"}: a nonnegative integer limit
  * for each space rule (deck order), compare every unordered pair i < j of the shapes on its layer (input order)
  * a pair is measured only if its y intervals overlap STRICTLY: a.y0 < b.y1 and b.y0 < a.y1
  * gap = b.x0 - a.x1 if a is wholly left, a.x0 - b.x1 if b is wholly left, else 0
  * violation iff gap < limit (equal is allowed)
  * record: {"rule_id", "type": "space", "layer", "shapes": [left_id, right_id], "value": gap, "limit"}
    left = smaller x0; if x0 is equal, the shape that comes first in the input
Other rule types (width, enclosure, ...) are context only: ignore them.
"""
from __future__ import annotations


def y_overlap(a, b):
    """True when the y intervals of rectangles a and b overlap strictly (touching is NOT overlap)."""
    # TODO: one line
    raise NotImplementedError


def horiz_gap(a, b):
    """Horizontal edge-to-edge gap of a and b: never negative, 0 when the x intervals overlap or touch."""
    # TODO: three cases (a on the left, b on the left, x intervals overlap)
    raise NotImplementedError


def validate(layout):
    """Raise ValueError when the layout is malformed. Already written for you; read it."""
    shapes, deck = layout.get("shapes"), layout.get("deck")
    if not isinstance(shapes, list) or not isinstance(deck, list):
        raise ValueError("shapes and deck must be lists")
    seen = set()
    for s in shapes:
        if not isinstance(s, dict) or not isinstance(s.get("id"), str) or not s["id"] or s["id"] in seen:
            raise ValueError(f"bad or duplicate id: {s!r}")
        seen.add(s["id"])
        if not isinstance(s.get("layer"), str) or not s["layer"]:
            raise ValueError(f"{s['id']}: no layer")
        for k in ("x0", "y0", "x1", "y1"):
            if not isinstance(s.get(k), int) or isinstance(s.get(k), bool):
                raise ValueError(f"{s['id']}: {k} must be an integer DBU")
        if not (s["x0"] < s["x1"] and s["y0"] < s["y1"]):
            raise ValueError(f"{s['id']}: needs x0 < x1 and y0 < y1")
    for r in deck:
        if isinstance(r, dict) and r.get("type") == "space":
            lim = r.get("limit")
            if not isinstance(lim, int) or isinstance(lim, bool) or lim < 0:
                raise ValueError(f"{r.get('id')}: limit must be a nonnegative integer")


def check_spacing(layout):
    """Return the list of violation records (see the module docstring). Raise ValueError on malformed input."""
    validate(layout)
    out = []
    # TODO: for each space rule, take the shapes on its layer, compare each pair i < j once,
    #       skip pairs without strict y overlap, append a record when gap < limit.
    raise NotImplementedError
    return out


# Optional: uncomment and fill in to have your per-pair trace checked too.
# def trace_spacing(layout):
#     """One row per pair operation: {"rule", "a", "b", "verdict": "skip" | "allowed" | "violation", "gap": int | None}."""
#     ...


if __name__ == "__main__":
    hand = {"shapes": [
        {"id": "A", "layer": "M1", "x0": 0, "y0": 0, "x1": 4, "y1": 2},
        {"id": "B", "layer": "M1", "x0": 5, "y0": 0, "x1": 8, "y1": 2},
        {"id": "C", "layer": "M1", "x0": 10, "y0": 0, "x1": 13, "y1": 2}],
        "deck": [{"id": "S.M1", "type": "space", "layer": "M1", "limit": 2}]}
    print(check_spacing(hand))
