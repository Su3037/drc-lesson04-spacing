# Advanced · Edge cases, rules and cost

Caption transcript of the silent film. Times match site/data/films/advanced.clock.en.json.

## The comparison

### Advanced: edge cases `a01` (00:00:00.000)

- The concise film gave the algorithm. This one asks: which claims does one small example overturn?
- Each section answers with two or three rectangles you can check by hand.

### < or ≤ `a02` (00:00:13.222)

- A ends at 4 and B starts at 6: gap 2, limit 2.
- With <: allowed. Written as ≤ by mistake, one extra record appears.
- A limit is the spacing you must have at least; meeting it exactly is enough.

### Touching sides `a03` (00:00:28.867)

- A's right side and B's left side are both at x = 4: gap 0, below 2, a violation.
- This is the branch where the x intervals touch: the gap counts as 0, never negative.

## What the model skips

### y only touches `a04` (00:00:40.933)

- A's y is [0, 2] and B's is [2, 4]: they meet only at y = 2.
- The strict test 0 < 4 and 2 < 2: the second fails, so the pair is skipped.
- Written with ≤, this pair would be measured at gap 1 and reported.

### Diagonal `a05` (00:00:57.467)

- B is up and to the right of A: 1 apart in x and 1 in y.
- The 2-D distance is about 1.41, below 2, yet this model skips it.
- Real rule checking measures corner to corner; this model does not.

### Stacked `a06` (00:01:13.089)

- B sits 1 above A: a vertical gap of 1.
- y does not overlap, so the horizontal rule skips it. Vertical spacing is a rule in the other direction.
- So all you can say is "no violations in this model".

## Rules and order

### Different layers `a07` (00:01:29.156)

- A on M1 and B on M2, 1 apart.
- S.M1 looks at M1 only and S.M2 at M2 only: each layer has one shape, so there is no pair.

### Input order `a08` (00:01:40.256)

- Reverse the input order: C, B, A.
- The comparison order changes; the set of violations does not: still A–B.
- The record says [A, B]: smaller x0 first. Grading compares sets.

### Two rules `a09` (00:01:56.011)

- Add a second rule on M1, S2.M1 with limit 3.
- S.M1 reports A–B; S2.M1 reports A–B and B–C: 3 records in all.
- The same pair is recorded once under each rule; nothing is merged.

## Source and cost

### Overlap and a zero limit `a10` (00:02:10.656)

- A and B overlap in area: gap 0. With limit 0, 0 < 0 is false: nothing reported.
- Overlap needs a separate diagnostic, hatched on the board and kept out of the spacing records.

### Two things in the source `a11` (00:02:23.389)

- The source Python helper is called projects_overlap_x, but it compares y.
- It also applies int() to the gap: 2.6 becomes 2. The JavaScript version does not.
- So this lesson requires integer coordinates: both implementations agree and nothing is truncated.

### The full cost `a12` (00:02:45.033)

- A larger example: 12 shapes, 2 rules, 34 pair checks, 7 violations.
- The core is Σ n_r(n_r − 1)/2 pair checks; filtering adds O(R·N).
- Validation, sorting the output, keeping a trace and drawing are extra costs.
