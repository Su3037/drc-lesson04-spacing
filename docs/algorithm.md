# Algorithm · rectangle edge extraction and geometry statistics

## Contract
Input: a list of axis-aligned rectangles `{id, layer, x0, y0, x1, y1}` in integer DBU, +y up (`model-spec.md`).
Output: four attributed edge records per rectangle (bottom, top, left, right; H left → right, V bottom → top),
per-shape groups, per-layer groups and statistics counted from the records.

## Worked example A
A on M1 from (2, 2) to (10, 6): w = 8, h = 4, area 32, perimeter 24.

| record | orient | endpoints | length |
|---|---|---|---|
| A:bottom | H | (2, 2) → (10, 2) | 8 |
| A:top | H | (2, 6) → (10, 6) | 8 |
| A:left | V | (2, 2) → (2, 6) | 4 |
| A:right | V | (10, 2) → (10, 6) | 4 |

8 + 8 + 4 + 4 = 24 = perimeter.

## Pseudocode (line numbers = `trace[].line`, `site/js/pseudo.js`)
```
 1  validate: unique nonempty ids, nonempty layers, integer DBU, x0 < x1, y0 < y1
 2  edges ← []; by_layer ← {}; by_shape ← {}
 3  for each rectangle s (in input order):
 4      w ← x1 − x0; h ← y1 − y0; area ← w · h
 5      emit bottom: H, (x0, y0) → (x1, y0), length w
 6      emit top:    H, (x0, y1) → (x1, y1), length w
 7      emit left:   V, (x0, y0) → (x0, y1), length h
 8      emit right:  V, (x1, y0) → (x1, y1), length h
 9      by_shape[s.id] ← these 4; by_layer[s.layer] += 1 shape, 4 edges (2 H, 2 V)
10  derive totals and metrics from the records; return edges, groups, stats
```

## Trace on the source example (tiny_patterns, 5 shapes)

| shape | layer | w × h | added | running total |
|---|---|---|---|---|
| A | M1 | 8 × 4 | 4 | 4 |
| B | M1 | 4 × 3 | 4 | 8 |
| D | M1 | 1 × 6 | 4 | 12 |
| C | M2 | 10 × 4 | 4 | 16 |
| V | VIA | 2 × 2 | 4 | 20 |

Result: 5 shapes, 3 observed layers, 20 records, 10 H / 10 V; M1 3 shapes / 12 records, M2 1 / 4, VIA 1 / 4;
area sum 94, perimeter sum 88. The chip 24 × 16 = 384 is another quantity.

## Correctness
* Each emitted record lies on exactly one side of its rectangle, and the four cover the boundary, meeting only at
  the corners (direct from lines 5–8).
* Validation (line 1) guarantees w > 0 and h > 0, so no record has zero length and each rectangle has exactly two H
  and two V records with canonical endpoint order.
* Records are only appended and carry owner and layer, so nothing is merged or lost: the total is 4n as a
  consequence, and per-layer counts equal the records whose `layer` matches.
* Termination: one pass over a finite list.

## Complexity
Validation O(n) expected (a set for ids); extraction O(n) time and O(n) output (4n records); grouping O(n) with hash
maps; sorting k layer names O(k log k). The union-perimeter comparison view is O(covered area) and is not part of
the algorithm. Pairwise comparisons (spacing, enclosure) are later lessons.

## Counterexamples taught
Shared side (8 records, dedup 7, union outline 12, per-sum 16); coincident M1/M2 (8, overlap ≠ connection);
twins with different ids (8 records, 4 segments); 4 × n vs a top-at-y0 bug; `int()` truncation; declared vs observed
layers; the L polygon (6 edges, area 18 vs box 30); hidden layers (visible 8 vs total 20).

## Metamorphic properties (tests/crosslang.test.mjs)
Translation keeps lengths, areas and counts and moves every endpoint; integer scale k multiplies lengths by k and
areas by k²; rotation by 90° swaps H and V and maps bottom → right; reordering shapes keeps the record set and groups.
