# Model specification · reference spacing model

Implemented twice, separately: `site/js/domain.js` (page, lab, films, slides, phone bench, grading) and
`exercises/python/reference/spacing_reference.py` (Python reference). `tests/crosslang.test.mjs` compares their
violation records and accept/reject decisions on 400 seeded layouts, including invalid ones.

## Input

```
layout = {units: "DBU", chip?: {x0, y0, x1, y1}, layers?: [declared names],
          shapes: [{id, layer, x0, y0, x1, y1}],
          deck:   [{id, type, layer?, limit?}]}
```

* World coordinates, +y up, **integer** database units (the integer grid is the contract; the source's Python
  truncates gaps with `int()` and its JavaScript does not, so fractional input is rejected instead of guessed).
* Shape `id` unique and non-empty, `layer` non-empty, `x0 < x1`, `y0 < y1`; ids and layers use `[A-Za-z0-9_.-]`,
  at most 16 characters; at most 40 shapes, 8 space rules, |coordinate| ≤ 100000 (keeps pasted and scanned
  layouts small).
* A `space` rule needs a non-empty `layer` and a non-negative integer `limit`. Rules of another type (width,
  enclosure, …) are listed as context with a warning and never checked.
* `chip` is only the drawing area (shapes outside it get an `outside-view` warning, never moved or clipped).

Rejected, never fixed. Shapes: `shapes-not-list`, `too-many-shapes`, `not-a-shape`, `id`, `id-chars`, `dup-id`,
`layer`, `layer-chars`, `missing`, `not-finite`, `not-integer`, `too-large`, `zero-width`, `reversed-x`,
`zero-height`, `reversed-y`. Deck: `deck-not-list`, `too-many-rules`, `not-a-rule`, `rule-id`, `rule-id-chars`,
`dup-rule`, `rule-type`, `rule-layer`, `limit-missing`, `limit-not-finite`, `limit-not-integer`, `limit-negative`.
The page, the phone bench and the Python checker translate the codes.

## Algorithm (normative)

For every `space` rule `r` in deck order: `S` = shapes with `layer == r.layer` in input order; for every pair
`i < j` (`a = S[i]`, `b = S[j]`):

1. **Eligible** iff `a.y0 < b.y1 && b.y0 < a.y1` (strict; touching y intervals are skipped).
2. **Gap**: `b.x0 − a.x1` if `a.x1 ≤ b.x0`; `a.x0 − b.x1` if `b.x1 ≤ a.x0`; otherwise `0`.
3. **Violation** iff `gap < r.limit` (equality allowed).

## Output

```
record  = {rule_id, type: "space", layer, shapes: [left, right], value: gap, limit}
pair op = {rule, layer, limit, i, j, a, b, yOverlap, branch, gap, verdict: "skip" | "allowed" | "violation"}
```

`left` is the shape with the smaller `x0`; ties keep input order. Records are emitted in loop order (rule, i, j).
Graders compare records as a set keyed by `(rule_id, sorted shapes)` and report order mistakes separately. An empty
list is a valid result: it means **no violations in this reference model**, never that a layout is safe to
manufacture.

## Trace

`check(layout)` also returns steps carrying the pseudocode line (`site/js/pseudo.js`): validate (1), init (2), rule
(3–4), pair (5), skip (6), gap (7), verdict (8), done (9), each with running counts. Films, the lab stepper and the
Try-it panel read `partialAt(result, k)`, so a partial frame is a true prefix of the run.

## Labelled comparison views (not the lesson's output)

`overlapDiagnostics` (area overlap on one layer, drawn apart from spacing records), `euclidGap` (corner distance,
for the diagonal counterexample), `vertGap` (vertical gap, for the vertical counterexample), `legacyPythonGap`
(`int()` truncation, audit only). `WRONG.*` in `grade.js` are deliberately wrong checkers used as counterexamples.

## Fixtures

`tools/fixtures_src.py` → `fixtures/spacing-fixtures.json` (copied to `site/data/fixtures.json`): 19 scenes (hand,
tiny, mix, equal, reversed, vertical, ytouch, diagonal, xtouch, overlap, overlap0, layers, single, emptyL, multi,
repair, transfer, big, play) with hand-checked expected records, and 7 malformed inputs with expected error codes.
Hand goldens: `hand` → only A–B (gap 1 < 2); `tiny` → A–B gap 1 (A–D 8 and B–D 3 measured and allowed).
