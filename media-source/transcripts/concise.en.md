# Concise · The same-layer spacing checker

Narration transcript (matches the voice-over). Times match site/data/films/concise.clock.en.json.

## The problem

### Opening `k01` (00:00:00.000)

- This lesson: same-layer horizontal spacing. Given rectangles and spacing rules, find every pair that is too close.
- It is the most basic rule in layout checking: two pieces of metal on one layer that are too close may join when the chip is made.

### Input and output `k02` (00:00:19.667)

- Input: rectangles, each with a unique id, a layer and integer coordinates, plus a rule deck whose space rules name a layer and a limit.
- Output: a list of violation records, each naming the rule, the layer, the two shapes, the gap and the limit.
- Reversed bounds, fractions, duplicate ids, a negative limit: all are errors, never silently fixed.

### Three terms `k03` (00:00:45.644)

- y overlap: the two y intervals overlap strictly, that is a.y0 < b.y1 and b.y0 < a.y1. Only touching does not count.
- Gap: the horizontal edge-to-edge distance, from the right side of the left shape to the left side of the right shape.
- Violation: the gap is strictly less than the limit. Equal to the limit is allowed.

## The algorithm

### Pseudocode `k04` (00:01:08.400)

- First validate the input and start an empty list of violations.
- For each space rule, take the shapes on its layer, and compare each pair with i less than j exactly once.
- If y does not overlap, skip; otherwise compute the gap, and if it is below the limit append a record. Finally return the list.

## A complete example

### First pair: A–B `k05` (00:01:30.489)

- The hand example: three shapes on M1. A runs from 0 to 4, B from 5 to 8, C from 10 to 13, all with y from 0 to 2. Rule S.M1, limit 2.
- A and B: 0 < 2 and 0 < 2, so y overlaps. A is on the left, so the gap is 5 − 4 = 1.
- 1 is less than 2: a violation. Record S.M1, M1, A and B, gap 1, limit 2.

### The other two pairs `k06` (00:01:52.244)

- A and C: y overlaps, the gap is 10 − 4 = 6, not below 2, allowed.
- B and C: the gap is 10 − 8 = 2, exactly the limit. 2 < 2 is false, so it is allowed.

### The execution table `k07` (00:02:05.200)

- Three shapes give C(3, 2) = 3 pairs, and all of them are compared.
- The result is a single violation: A–B, gap 1, limit 2.

### The source example `k08` (00:02:15.267)

- The source example: A, B and D on M1, and only C on M2.
- S.M1, limit 2: A–B has gap 1, A–D gap 8, B–D gap 3. Only A–B violates.
- M2 has a single shape, so there is no pair at all, and that rule returns nothing.

### A skipped pair `k09` (00:02:34.467)

- Add E above B, with y from 3 to 5. Its y interval overlaps none of A, B and C.
- Those three pairs are skipped: not a gap of zero, and not a pass. This rule does not measure them at all.

## Why it works

### Why it works `k10` (00:02:50.867)

- Under each rule, every unordered pair is enumerated exactly once: none missed, none repeated.
- The three branches give exactly the distance between the two x intervals, and zero when they overlap or touch.
- So the strict comparison outputs exactly the violating pairs under this model.

### Complexity `k11` (00:03:12.867)

- R rules and N shapes: filtering per rule is O(R·N), and the number of pair checks is the sum of n choose 2 over the rules.
- Together that is O(R·N + Σ n_r²). V output records need O(V) space, and a full pair-by-pair trace needs O(P) more.
- There is no sweep line and no spatial index here: that is the price of comparing every pair.

## Counterexamples and limits

### Counterexamples `k12` (00:03:37.733)

- A gap equal to the limit: allowed. y intervals that only touch: skipped.
- Close diagonal neighbours, or one shape above another: this model skips them too. Neighbours on different layers: not compared.
- So the conclusion can only be "no violations in this reference model", never "the chip is safe to make".

### Area overlap `k13` (00:04:01.267)

- When two shapes overlap in area, their x intervals overlap and the gap is 0. With a limit of 2 it is reported.
- But a rule with limit 0 does not report it, because 0 < 0 is false. Overlap needs its own diagnostic, kept apart from the spacing results.

## Summary

### Summary `k14` (00:04:18.000)

- Pick the layer by the rule and compare each pair once; measure only when y overlaps strictly, edge to edge, horizontally.
- Only strictly below the limit is a violation; an empty list is a valid result, not a promise of safety.
- Step through the pairs in the lab, then write your own checker in Python.
