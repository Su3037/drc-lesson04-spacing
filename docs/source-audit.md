# Source audit · module01-05-spacing-checker

Source repository `yongfu-li/eda-learning`, pinned commit `003bcd49e3794e6cfd2680181cdbd347d673ad07` (checked
2026-12-28). Files read: `platform/assets/catalog.json` (`learn_drc` / `04` / `spacing-checker`), the module's
`README.md`, `EXAMPLES.md`, `slides.md`, `quiz.json`, `outline.yaml`, `assets/STEPS.md`;
`courses/learn_drc/common/solvers.py`, `drcutil.py` and `tiny_drc.json`; `platform/assets/drc-core.js`
(`checkSpacing`) and the browser lesson wrapper; the course licence (CC BY 4.0). Executed probes of the inspected
Python functions are kept in `docs/evidence/` (`probe-spacing.py`, `source-probes.json`, `hand-fixtures.json`):
nine boundary fixtures, each also permuted and translated, plus `tiny_drc` (one record, A–B, gap 1, limit 2).

## What the source does, and what this lesson does

| Topic | Source behaviour | This lesson |
|---|---|---|
| Pairing | For each `space` rule, shapes on its layer, each unordered pair once (`i < j`) | Same. The pair table in the lab lists every pair and its branch (`skip y`, measured allowed, violation) |
| Eligibility | Helper named `projects_overlap_x`, but its expression tests the **y** intervals: `a.y0 < b.y1 and b.y0 < a.y1` (strict) | Same predicate, taught by what it tests ("y intervals overlap strictly"); the misleading name is mentioned once in the audit part (03.13) and not reused |
| Gap | `b.x0 - a.x1` if A is left, `a.x0 - b.x1` if B is left, else 0 | Same three branches; never centre distance, never negative |
| Verdict | `gap < limit` → record; equality allowed | Same; `equal` counterexample and checkpoint `le` in the advanced film |
| Record | `{rule_id, type:'space', layer, shapes:[left, right], value, limit}`, left = smaller x0, ties in input order | Same fields and order; grading compares records as a set by `(rule_id, sorted shapes)` so an accidental array order is not the concept |
| Python vs JS | Python applies `int()` to the gap; JS does not | Integer-grid input is part of the contract; fractional coordinates are rejected with a reason. The truncation is shown only as `legacyPythonGap` in the audit part |
| Validation | None (inverted or zero-size rectangles pass through) | IDs, layers, integers, `x0 < x1`, `y0 < y1`, rule type/layer/limit validated; invalid input is an error, never a quiet fix |
| Overlap | Area overlap gives gap 0; reported when `limit > 0`; with `limit 0` nothing is reported | Stated explicitly (`overlap`, `overlap0` scenes, checkpoint `zero`); a separate overlap diagnostic is drawn apart from spacing records and never counted as a spacing violation |
| Coverage | Horizontal gap only | Vertical-only, y-touching and diagonal neighbours are skipped by this model; shown as counterexamples, with the Euclidean corner distance as a labelled comparison view |
| Example | `tiny_drc.json`: S.M1 limit 2 → one record A–B gap 1 | Reproduced (`tiny` scene); A–D 8 and B–D 3 shown as measured-and-allowed pairs |

## Contract chosen here

See `model-spec.md`. The JavaScript model (`site/js/domain.js`) and the Python reference
(`exercises/python/reference/spacing_reference.py`) were written separately and are compared on seeded layouts by
`tests/crosslang.test.mjs`.

## Limits of this audit

Probes executed only the inspected functions with small fixtures; they do not certify the source platform. No source
media was reused. Source material is CC BY 4.0 and credited in `LICENSE-CONTENT.md` and `THIRD_PARTY_NOTICES.md`.
