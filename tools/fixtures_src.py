"""Write fixtures/spacing-fixtures.json: every layout the lesson uses (films, lab, Try-it panel, slides, challenges,
Python practice, phone bench).

Each scene is an INPUT layout (chip view, declared layer palette, rectangles, rule deck). Violations are never stored
here: the page, films and tests recompute them with site/js/domain.js, and the hand-checked asserts below recompute
them with the independent Python reference (exercises/python/reference/spacing_reference.py).
Source context: tiny_drc.json of yongfu-li/eda-learning, courses/learn_drc/common, commit 003bcd4 (CC BY 4.0): a
24 x 16 chip with A, B, D on M1, C on M2, V on VIA, and a deck of width / space / enclosure / boolean rules. Only the
two `space` rules are checked by this lesson; the other rule types are shown as context.
Run: python3 tools/fixtures_src.py
"""
import importlib.util
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("sref", ROOT / "exercises/python/reference/spacing_reference.py")
R = importlib.util.module_from_spec(spec)
spec.loader.exec_module(R)


def T(zh, en):
    return {"zh": zh, "en": en}


def rect(i, layer, x0, y0, x1, y1):
    return {"id": i, "layer": layer, "x0": x0, "y0": y0, "x1": x1, "y1": y1}


def space(rid, layer, limit):
    return {"id": rid, "type": "space", "layer": layer, "limit": limit}


def S(title, chip, shapes, deck, layers=("M1",), **more):
    return {"title": title, "units": "DBU", "chip": dict(zip(("x0", "y0", "x1", "y1"), chip)), "layers": list(layers), "shapes": shapes, "deck": deck, **more}


SM1 = [space("S.M1", "M1", 2)]
HAND = [rect("A", "M1", 0, 0, 4, 2), rect("B", "M1", 5, 0, 8, 2), rect("C", "M1", 10, 0, 13, 2)]
TINY = [rect("A", "M1", 2, 2, 10, 6), rect("B", "M1", 11, 2, 15, 5), rect("D", "M1", 18, 2, 19, 8),
        rect("C", "M2", 4, 8, 14, 12), rect("V", "VIA", 5, 3, 7, 5)]
TINY_DECK = [
    {"id": "W.M1", "type": "width", "layer": "M1", "limit": 3},
    {"id": "W.M2", "type": "width", "layer": "M2", "limit": 3},
    {"id": "W.VIA", "type": "width", "layer": "VIA", "limit": 2},
    space("S.M1", "M1", 2),
    space("S.M2", "M2", 2),
    {"id": "E.VIA_M1", "type": "enclosure", "inner": "VIA", "outer": "M1", "limit": 1},
    {"id": "E.VIA_M2", "type": "enclosure", "inner": "VIA", "outer": "M2", "limit": 1},
    {"id": "B.VIA_M1_not_M2", "type": "boolean", "mode": "and_not", "inner": "VIA", "must": "M1", "must_not": "M2"},
]
CHIP_ROW = (-1, -2, 14, 5)
CHIP_PAIR = (-1, -2, 10, 6)

scenes = {
    "hand": S(T("手算例子：A、B、C", "Hand example: A, B, C"), CHIP_ROW, HAND, SM1),
    "tiny": S(T("源课程例子 tiny_drc", "Source example tiny_drc"), (0, 0, 24, 16), TINY, TINY_DECK, layers=("M1", "M2", "VIA"), source=True),
    "mix": S(T("一行加一个上方的形状", "A row plus a shape above it"), (-1, -2, 14, 7), HAND + [rect("E", "M1", 5, 3, 9, 5)], SM1),
    "equal": S(T("间距正好等于限值", "Gap exactly equal to the limit"), CHIP_PAIR, [rect("A", "M1", 0, 0, 4, 2), rect("B", "M1", 6, 0, 9, 2)], SM1),
    "reversed": S(T("同一例子，输入顺序反过来", "Same example, input order reversed"), CHIP_ROW, list(reversed(HAND)), SM1),
    "vertical": S(T("上下相邻（只有竖直间距）", "Stacked (vertical spacing only)"), CHIP_PAIR, [rect("A", "M1", 0, 0, 4, 2), rect("B", "M1", 1, 3, 5, 5)], SM1),
    "ytouch": S(T("y 区间只在边界相接", "y intervals only touch"), CHIP_PAIR, [rect("A", "M1", 0, 0, 4, 2), rect("B", "M1", 5, 2, 8, 4)], SM1),
    "diagonal": S(T("斜对角相邻", "Diagonal neighbours"), CHIP_PAIR, [rect("A", "M1", 0, 0, 4, 2), rect("B", "M1", 5, 3, 8, 5)], SM1),
    "xtouch": S(T("左右贴在一起（间距 0）", "Touching sides (gap 0)"), CHIP_PAIR, [rect("A", "M1", 0, 0, 4, 2), rect("B", "M1", 4, 0, 8, 2)], SM1),
    "overlap": S(T("面积重叠", "Area overlap"), CHIP_PAIR, [rect("A", "M1", 0, 0, 5, 2), rect("B", "M1", 3, 1, 8, 3)], SM1),
    "overlap0": S(T("面积重叠，限值为 0", "Area overlap, limit 0"), CHIP_PAIR, [rect("A", "M1", 0, 0, 5, 2), rect("B", "M1", 3, 1, 8, 3)], [space("S0.M1", "M1", 0)]),
    "layers": S(T("不同层上的近邻", "Near neighbours on different layers"), CHIP_PAIR, [rect("A", "M1", 0, 0, 4, 2), rect("B", "M2", 5, 0, 8, 2)],
                [space("S.M1", "M1", 2), space("S.M2", "M2", 2)], layers=("M1", "M2")),
    "single": S(T("一层只有一个形状", "One shape on the layer"), CHIP_PAIR, [rect("A", "M1", 0, 0, 4, 2), rect("B", "M2", 5, 0, 8, 2)], SM1, layers=("M1", "M2")),
    "emptyL": S(T("规则所在层没有形状", "No shapes on the rule's layer"), CHIP_PAIR, [rect("B", "M2", 5, 0, 8, 2)], SM1, layers=("M1", "M2")),
    "multi": S(T("同一层的两条规则", "Two rules on one layer"), CHIP_ROW, HAND, [space("S.M1", "M1", 2), space("S2.M1", "M1", 3)]),
    "repair": S(T("修复 A–B：只动几何", "Repair A–B: geometry only"), CHIP_ROW, HAND, SM1, repair={"fixed": ["S.M1"], "keepSize": True}),
    "transfer": S(T("新例子（迁移）", "A fresh example (transfer)"), (-1, -2, 14, 9),
                  [rect("P", "M2", 0, 0, 3, 3), rect("Q", "M2", 5, 1, 7, 4), rect("U", "M1", 8, 4, 10, 6), rect("R", "M2", 9, 0, 12, 2), rect("T", "M2", 4, 5, 8, 7)],
                  [space("S.M2", "M2", 3), space("S.M1", "M1", 2)], layers=("M1", "M2")),
    "big": S(T("更大的例子：两层、两条规则", "A larger example: two layers, two rules"), (0, 0, 30, 16),
             [rect("A", "M1", 1, 1, 6, 4), rect("B", "M1", 7, 2, 10, 5), rect("C", "M1", 12, 1, 15, 3), rect("D", "M1", 16, 2, 20, 6),
              rect("E", "M1", 3, 6, 9, 8), rect("F", "M1", 10, 7, 13, 11), rect("G", "M1", 21, 1, 25, 3), rect("H", "M1", 26, 2, 29, 9),
              rect("P", "M2", 2, 10, 8, 13), rect("Q", "M2", 9, 12, 14, 15), rect("R", "M2", 17, 9, 22, 12), rect("S", "M2", 24, 10, 28, 14)],
             [space("S.M1", "M1", 2), space("S.M2", "M2", 3)], layers=("M1", "M2")),
}
scenes["play"] = {**scenes["hand"], "title": T("实验台：手算例子", "Lab: the hand example")}

# Malformed inputs (lesson table, validation tests). Never drawn as geometry.
malformed = [
    {"name": T("宽度为 0", "zero width"), "shapes": [rect("Z", "M1", 3, 1, 3, 4)], "deck": SM1, "code": "zero-width"},
    {"name": T("左右颠倒", "reversed x"), "shapes": [rect("R", "M1", 6, 1, 4, 3)], "deck": SM1, "code": "reversed-x"},
    {"name": T("小数坐标", "fractional coordinate"), "shapes": [rect("F", "M1", 1, 1, 2.5, 3)], "deck": SM1, "code": "not-integer"},
    {"name": T("缺少层名", "missing layer"), "shapes": [{"id": "G", "x0": 0, "y0": 0, "x1": 2, "y1": 2}], "deck": SM1, "code": "layer"},
    {"name": T("ID 重复", "duplicate id"), "shapes": [rect("A", "M1", 0, 0, 4, 2), rect("A", "M1", 5, 0, 8, 2)], "deck": SM1, "code": "dup-id"},
    {"name": T("限值为负", "negative limit"), "shapes": HAND, "deck": [space("S.M1", "M1", -1)], "code": "limit-negative"},
    {"name": T("限值是小数", "fractional limit"), "shapes": HAND, "deck": [space("S.M1", "M1", 1.5)], "code": "limit-not-integer"},
]


# ---------- hand-checked expectations, recomputed with the independent Python reference ----------
def L(sc):
    return {"shapes": scenes[sc]["shapes"], "deck": scenes[sc]["deck"]}


def keys(v):
    return sorted((r["rule_id"], tuple(r["shapes"]), r["value"], r["limit"]) for r in v)


assert keys(R.check_spacing(L("hand"))) == [("S.M1", ("A", "B"), 1, 2)]
assert [(r["a"], r["b"], r["gap"], r["verdict"]) for r in R.trace_spacing(L("hand"))] == [("A", "B", 1, "violation"), ("A", "C", 6, "allowed"), ("B", "C", 2, "allowed")]
assert keys(R.check_spacing(L("tiny"))) == [("S.M1", ("A", "B"), 1, 2)]
assert [(r["a"], r["b"], r["gap"]) for r in R.trace_spacing(L("tiny"))] == [("A", "B", 1), ("A", "D", 8), ("B", "D", 3)]
assert [r["verdict"] for r in R.trace_spacing(L("mix"))] == ["violation", "allowed", "skip", "allowed", "skip", "skip"]
assert R.check_spacing(L("equal")) == []
assert keys(R.check_spacing(L("reversed"))) == keys(R.check_spacing(L("hand")))
assert R.check_spacing(L("reversed"))[0]["shapes"] == ["A", "B"]
for sc in ("vertical", "ytouch", "diagonal", "layers", "single", "emptyL", "overlap0"):
    assert R.check_spacing(L(sc)) == [], sc
assert keys(R.check_spacing(L("xtouch"))) == [("S.M1", ("A", "B"), 0, 2)]
assert keys(R.check_spacing(L("overlap"))) == [("S.M1", ("A", "B"), 0, 2)]
assert keys(R.check_spacing(L("multi"))) == [("S.M1", ("A", "B"), 1, 2), ("S2.M1", ("A", "B"), 1, 3), ("S2.M1", ("B", "C"), 2, 3)]
assert keys(R.check_spacing(L("transfer"))) == [("S.M2", ("P", "Q"), 2, 3), ("S.M2", ("Q", "R"), 2, 3)]
big = R.check_spacing(L("big"))
assert keys(big) == [("S.M1", ("A", "B"), 1, 2), ("S.M1", ("C", "D"), 1, 2), ("S.M1", ("D", "G"), 1, 2), ("S.M1", ("E", "F"), 1, 2), ("S.M1", ("G", "H"), 1, 2), ("S.M2", ("P", "Q"), 1, 3), ("S.M2", ("R", "S"), 2, 3)]
assert len(R.trace_spacing(L("big"))) == 28 + 6
for m in malformed:
    probs = R.validate_layout({"shapes": m["shapes"], "deck": m["deck"]})
    assert m["code"] in [p["code"] for p in probs], (m, probs)

data = {
    "version": 1,
    "model": "drc04-spacing/1",
    "units": "DBU, integer, +y upwards (world coordinates)",
    "source": {"repo": "yongfu-li/eda-learning", "commit": "003bcd49e3794e6cfd2680181cdbd347d673ad07", "file": "courses/learn_drc/common/tiny_drc.json", "licence": "CC BY 4.0",
               "note": "only the two space rules are checked here; width, enclosure and boolean rules are shown as context"},
    "scenes": scenes,
    "malformed": malformed,
}
out = ROOT / "fixtures" / "spacing-fixtures.json"
out.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print("wrote", out.relative_to(ROOT), len(scenes), "scenes; hand checks passed; big:", keys(big))
