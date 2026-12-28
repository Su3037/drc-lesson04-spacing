# Outline · Pattern Matching Lesson 02 · 边与多边形 / Edges and polygons

Audience: a learner who knows rectangles and coordinates but nothing about layout checking. Terms come before use.

1. **Goals** – outcomes; the problem (input, output, out of scope).
2. **Films** (zh and en; captions, chapters, transcripts; "Try this frame"; 2–4 pause questions each)
   - 科普 story (music, ~3 min, 15 cues): layout and layers → a checker reads edges → title → four sides, H and V → one record → build → count 20 → shared side → stacked layers → area/perimeter → the L shape → move → what comes next → go to the lab.
   - 精讲 concise (narrated, 14 cues): title, input/output, one record, A's four records, pseudocode, execution table on the source example, per-layer statistics, why it is correct, complexity, shared side, layers, invalid input, polygon, summary.
   - 进阶 advanced (silent reading, 9 cues): endpoint order vs CCW, ∪ vs concatenation, 4 × n vs record comparison, `int()` truncation, declared vs observed layers, metamorphic transforms, filters, limits.
   - 实验演示 lab walkthrough (narrated, recorded from the real page, 9 cues): open, select, step one edge, step one shape, move, invalid edit, layer and filter, comparison and snapshot, Python.
3. **Lesson** 03.1 why edges · 03.2 terms · 03.3 contract · 03.4 worked example A · 03.5 algorithm and pseudocode (#algo) · 03.6 trace on the source example · 03.7 proof · 03.8 complexity · 03.9 counterexamples · 03.10 invalid input and edge cases · 03.11 metamorphic invariants · 03.12 polygons (scope) · 03.13 the source code · 03.14 limits and next.
4. **Slides** – 13 pages with notes, PDF and PPTX.
5. **Lab** – scenes, layer filter, select/drag/keyboard move and resize, bounds editor, layer change, add/remove, stepper (one edge / one shape / all) with pseudocode and trace, per-layer table, records table, labelled comparison views, why panel, undo/redo/snapshot/export.
6. **Challenges** – c1 compute A's records · c2 predict the thin D · c3 compute C · c4 diagnose top-at-y0 · c5 invariance (lab) · c6 shared-side views · c7 repair M1 = 16 (lab, two valid answers) · c8 transfer on fresh data.
7. **Quiz** – seven items, each aimed at one misconception.
8. **Python** – `validate_rectangles`, `edges_of`, `all_edges`, `group_by_layer`, `geometry_stats`; in-browser and offline; result picture compares returned records with the reference.
9. **Mistakes and limits.**
10. **Sources, licences, reproduction.**
