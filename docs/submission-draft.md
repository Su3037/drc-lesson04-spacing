# Submission draft (not posted)

To be posted on [yongfu-li/eda-learning#86](https://github.com/yongfu-li/eda-learning/issues/86) only when the owner
decides to submit. Nothing has been posted, and no other issue was touched.

---

**Pattern matching - Lesson 2 · Edges and polygons (module01-01-edges-polygons) · 边与多边形**

- Site: https://su3037.github.io/pattern-matching-lesson02-edges/ (Chinese first; English at `?lang=en`)
- Online Python: https://su3037.github.io/pattern-matching-lesson02-edges/#python
- Code: https://github.com/Su3037/pattern-matching-lesson02-edges
- Slides: `site/slides/edges-slides.en.pdf` / `edges-slides.zh.pdf` (editable PPTX alongside)

What it covers:

1. Lesson: input/output contract for axis-aligned rectangles (integer DBU, y up, validation with reasons), the four
   edge records per rectangle with owner and layer (H left → right, V bottom → top), a worked example (A: 4 records,
   lengths sum to the perimeter 24), pseudocode with line-by-line notes, the execution table on `tiny_patterns`
   (5 shapes, 3 layers, 20 records, 10 H / 10 V, M1 12 records, area sum 94, perimeter sum 88), correctness, O(n)
   complexity, counterexamples and limits.
2. Four films, each in Chinese and English (story with music, narrated concise, silent advanced, narrated lab
   walkthrough), with 12 in-film questions and a Try it panel; any frame can be opened in the lab and returned to.
3. Lab: select, drag and edit rectangles, change layers, hide layers, step the extraction edge by edge with the
   pseudocode highlighted, per-layer and record tables, labelled comparison views (unique segments, 4 × n, union
   perimeter), why-panel, snapshots.
4. 8 challenges, a 7-question quiz, and in-browser Python (`validate_rectangles`, `edges_of`, `all_edges`,
   `group_by_layer`, `geometry_stats`; 38 tests; returned records are drawn and compared one by one).
5. Notes on the source (`docs/source-audit.md`): the pseudocode writes ∪ but `all_edges` concatenates (a shared side
   keeps both owners: 8 records); the browser `geometryStats` only computes 4 × n, which a top-at-y0 bug also passes;
   the Python `int()` width silently truncates fractions; the module is rectangle-only despite the title (an L has
   6 edges).

Code MIT, content CC BY 4.0; examples adapted from this course (CC BY 4.0, commit 003bcd4).
