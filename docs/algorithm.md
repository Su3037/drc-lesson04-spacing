# Algorithm · same-layer horizontal spacing by pair enumeration

## Contract
Input: integer rectangles with unique ids and layers, and a deck of `space` rules with non-negative integer limits
(`model-spec.md`). Output: one record `{rule_id, type, layer, shapes:[left,right], value, limit}` for every pair on the
rule's layer whose y intervals overlap strictly and whose horizontal edge-to-edge gap is below the limit.

## Pseudocode (as on the page, `site/js/pseudo.js`)

```
1  validate shapes and rules (errors are reported, never fixed)
2  V ← []
3  for each space rule r in deck order:
4      S ← shapes on r.layer, in input order
5      for each pair i < j (a = S[i], b = S[j]):
6          if not (a.y0 < b.y1 and b.y0 < a.y1): skip
7          gap ← b.x0 − a.x1 if a.x1 ≤ b.x0; a.x0 − b.x1 if b.x1 ≤ a.x0; else 0
8          if gap < r.limit: append {r.id, r.layer, [left, right], gap, r.limit}
9  return V
```

## Worked example (hand)

A(0,0,4,2), B(5,0,8,2), C(10,0,13,2) on M1; S.M1 limit 2. Pairs in order:

| pair | y overlap? | branch | gap | verdict |
|---|---|---|---|---|
| A–B | [0,2] vs [0,2] yes | A left | 5 − 4 = 1 | 1 < 2 → violation |
| A–C | yes | A left | 10 − 4 = 6 | allowed |
| B–C | yes | B left | 10 − 8 = 2 | 2 < 2 false → allowed |

Result: one record `{S.M1, space, M1, [A, B], 1, 2}`. Moving B right by 1 fixes A–B (gap 2) but breaks B–C (gap 1):
a repair must recheck every pair the moved shape takes part in. Moving A left by 1 fixes it with no new violation.

## Correctness

* **Completeness.** Every unordered pair of distinct shapes on the rule's layer is visited exactly once: the loops
  over `i < j` enumerate the 2-subsets of `S`. Every pair that the model calls a violation is therefore considered.
* **Soundness.** A record is appended only after the pair passes line 6 (strict y overlap) and line 8 (`gap < limit`),
  so every record satisfies the definition.
* **Gap.** If the y intervals overlap and `a.x1 ≤ b.x0`, the nearest horizontal distance between the two rectangles
  is `b.x0 − a.x1` (a's right edge faces b's left edge); symmetrically for b on the left; otherwise the x intervals
  overlap and the horizontal distance is 0. The three branches are exhaustive and the gap is never negative.
* **Determinism.** Rule order, input order and the left/right tie rule fix the output order; grading uses set
  comparison, so the result does not depend on how a learner orders the list.

## Termination and complexity

The loops are finite (rules × pairs), with no recursion or iteration to a fixed point. For a rule whose layer has `k`
shapes: k(k−1)/2 pair tests, O(1) each; total O(Σ_r k_r²) time, O(k) extra space plus O(m) for m records. The
output can itself be Θ(k²) (k shapes all within the limit of each other), so no method can beat that in the worst
case for this output. Sweep-line or bucketing methods only speed up typical layouts, and are a limit of this lesson.

## Counterexamples taught

`equal` (gap = limit, allowed), `reversed` (input order B, A: record still [A, B]), `vertical` and `ytouch`
(skipped), `diagonal` (corner distance < limit, still skipped by this model), `xtouch` (gap 0 → violation),
`overlap` (area overlap, gap 0 → violation for limit > 0), `overlap0` (limit 0 → no record; overlap needs its own
diagnostic), `layers` (different layer, not paired), `multi` (two rules on one layer → two records), `emptyL` (rule
whose layer has no shapes → empty result, valid).
