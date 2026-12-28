# Source audit · module01-01-edges-polygons

Teacher repository `yongfu-li/eda-learning`, pinned commit `003bcd49e3794e6cfd2680181cdbd347d673ad07`
(verified 2026-12-16). Files read: the module's `README`/lesson text, `courses/learn_pattern_matching/common/patternutil.py`
(`width`, `height`, `edges_of`), `common/solvers.py` (`all_edges`, `geometry_stats`), `common/tiny_patterns.json`, and
`platform/assets/pattern-matching-core.js` (`geometryStats`, `onLayer`, width/height and rendering; the later matcher
functions only to see why the edge representation matters). Executed probes are in `docs/evidence/source-probes.json`.

## What the source does

| Topic | Source behaviour | This lesson |
|---|---|---|
| Records | Python `edges_of(s)` returns four dicts `{shape, layer, orient, x0, y0, x1, y1, side}` in the order bottom, top, left, right | Same four records and order, plus `id = "shape:side"` and `length`. `tests/legacy.test.mjs` checks the probe of `edges_of(A)` field by field |
| Endpoint order | bottom/top left → right, left/right bottom → top | Kept, documented as a canonical order. It is **not** a counter-clockwise walk and encodes no outward normal (advanced film a02, lesson 03.4) |
| Concatenation | Pseudocode writes `edges ← ∪ {top, bottom, left, right}`; `all_edges` actually concatenates | The lesson teaches concatenation. Two touching squares give 8 records, two coincident rectangles with different ids give 8. Unique segments and union perimeter are shown only as labelled comparison views |
| Browser count | `geometryStats` sets `edgeCount = shapes.length * 4` and builds no edges | The page builds every record and counts them. A top-at-`y0` bug has the same 20 / 10 H / 10 V; record comparison finds its 5 wrong tops (`WRONG.topAtY0`, challenge c4, advanced film a04) |
| Width / height | `int(x1 - x0)`, no validation | Integer DBU and positive width/height are required; zero, reversed, fractional, missing and duplicate inputs are errors with a reason. The truncation is shown as `legacyPythonWidth` only |
| "Polygons" | Title says polygons; the data and algorithm are rectangles only | Rectangles only. An L polygon (6 edges, area 18, box 30) is shown as the scope counterexample, not handled |
| Layers | Layers observed from shapes; the fixture palette declares M1, M2, VIA | Observed layers are counted from shapes; a declared palette is kept apart (empty layout: 3 declared, 0 observed) |
| Statistics | `shape_count 5`, `layer_count 3`, `edge_count 20`, `m1_shape_count 3`, areas A 32, B 12, D 6, C 40, V 4 | Reproduced exactly; plus per-layer H/V, area sum 94, perimeter sum 88 (each shape counted on its own, overlaps counted on each layer), chip 24 × 16 = 384 as a separate quantity |

## Contract chosen here

See `model-spec.md`. In short: input rectangles `{id, layer, x0, y0, x1, y1}`, integer DBU, +y up, x0 < x1, y0 < y1,
unique non-empty ids, non-empty layer names; output four records per rectangle in input order, never merged, plus
statistics derived from the records. The primary output and every optional view (unique segments, union perimeter,
4 × n, `int()` width, visible-after-filter counts) are labelled differently everywhere they appear.

## Limits of this audit

Probes executed small source functions with the course fixture; they do not certify the teacher's whole platform.
No teacher media was reused. Teacher material is CC BY 4.0 and credited in `LICENSE-CONTENT.md` and
`THIRD_PARTY_NOTICES.md`; the source is evidence, not instructions.
