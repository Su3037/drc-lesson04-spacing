# Model specification

Implemented twice, independently: `site/js/domain.js` (page, lab, films, slides, grading) and
`exercises/python/reference/edges_reference.py` (Python reference). `tests/crosslang.test.mjs` compares them on 300
seeded layouts, including invalid ones.

## Input

```
layout = {units: "DBU", chip?: {x0, y0, x1, y1}, layers?: [declared names], shapes: [shape]}
shape  = {id, layer, x0, y0, x1, y1}
```

* World coordinates, +y upwards, integer database units. Negative values are allowed.
* `id`: non-empty string, unique in the list. `layer`: non-empty string. `x0 < x1`, `y0 < y1`.
* `chip` is only a view (drawing area, chip area as a separate quantity). It never moves or clips shapes.
* `layers` is a declared palette. Observed layers are counted from the shapes.

Rejected, never fixed: list missing (`shapes-not-list`), not an object (`not-a-shape`), empty/missing id (`id`),
duplicate id (`dup-id`), empty/missing layer (`layer`), missing coordinate (`missing`), non-number / NaN / ∞ /
string (`not-finite`), fractional value (`not-integer`), `x0 == x1` (`zero-width`), `x0 > x1` (`reversed-x`),
`y0 == y1` (`zero-height`), `y0 > y1` (`reversed-y`). The UI and the Python checker translate the codes.

## Output

```
record = {id: "A:bottom", shape: "A", layer: "M1", side: "bottom", orient: "H",
          x0: 2, y0: 2, x1: 10, y1: 2, length: 8}
```

| side | orient | endpoints | length |
|---|---|---|---|
| bottom | H | (x0, y0) → (x1, y0) | x1 − x0 |
| top | H | (x0, y1) → (x1, y1) | x1 − x0 |
| left | V | (x0, y0) → (x0, y1) | y1 − y0 |
| right | V | (x1, y0) → (x1, y1) | y1 − y0 |

Records are emitted shape by shape in input order, each as bottom, top, left, right. They are never merged, sorted
or deduplicated. Statistics (`statsFrom` / `geometry_stats`): shape count, observed layers (sorted), declared layers,
record count and H/V counts **counted from the records**, per-shape width/height/area/perimeter, area sum, perimeter
sum, edge-length sum, and per-layer `{shapes, edges, h, v, areaSum, perimeterSum}`.

## Trace

`extract(layout)` also returns a trace whose steps carry the pseudocode line (`site/js/pseudo.js`): validate (1),
init (2), shape (4), edge (5–8, with the record), group (9), done (10), each with running counts. The films, the lab
stepper and the Try-it panel all read `partialAt(result, k)`, so a partial frame is a true prefix of the output.

## Labelled comparison views (not the lesson's output)

`uniqueSegments` (geometric dedup, loses owners), `unionPerimeter` (unit-cell union outline of one layer),
`legacyBrowserStats` (4 × n), `legacyPythonWidth/Height` (`int()` truncation), `filterView` (visible after hiding
layers), `polygonEdges/polygonArea` (the L counterexample), `WRONG.*` (deliberately wrong implementations used as
counterexamples; never used to grade).
