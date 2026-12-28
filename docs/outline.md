# Outline · DRC Lesson 04 · 间距检查 / Spacing check

Audience: anyone who knows rectangles and coordinates and nothing about layout checking. Terms come before use; the
algorithm is taught before any tool or source detail.

1. **Goals** – outcomes; the problem (input, output, what is out of scope).
2. **Films** (four, zh/en, captions, chapters, transcripts, 2–3 checkpoints each with a Try-it bench):
   * Popular science "Between two wires" (story, 15 cues on the music): gaps, why too close is a problem, a rule,
     edge-to-edge, first pair, every pair, result, one above the other, diagonal, exactly equal, move B, move
     together, next. Checkpoints s06 (gap of A–B), s09 (is B–E checked?), s12 (how many violations after B → 1).
   * Concise (14 cues, narrated): input/output, three terms, pseudocode, A–B, the other pairs, execution table,
     the source example `tiny_drc`, a skipped pair, why it works, complexity, counterexamples, area overlap, summary.
     Checkpoints k05, k09, k13.
   * Advanced (12 cues): `<` vs `≤`, touching sides, y only touches, diagonal, stacked, different layers, input order,
     two rules, overlap and limit 0, two things in the source (`projects_overlap_x`, `int()`), the full cost.
     Checkpoints a02, a04, a10.
   * Lab walkthrough (8 cues, narrated, recorded from the real lab): open, step one pair, skipped pairs, move B, a
     rule change is not a repair, an invalid edit, the phone bench, online Python. Checkpoints w04, w05.
3. **Illustrated lesson** (parts 03.1–03.14): why · terms · contract · worked example · algorithm (`#algo`) · trace ·
   correctness · complexity · counterexamples · invalid input · area overlap · corner distance · source audit · limits.
4. **Slides** (13; PDF, editable PPTX, web viewer with notes).
5. **Lab** (`#lab`): 19 scenes, drag/tap/nudge, coordinates, add/remove, limit edits, step by pair or by rule, pair
   table, violation list, why-panel, undo/redo/snapshot/export, zoom, phone continuation by QR.
6. **Challenges** (`#challenges`): c1 predict, c2 compute, c3 diagnose, c4 explain, c6 modify, c7 compute, c5 repair,
   c8 transfer; two hint levels; constrained repair graded from the lab state.
7. **Quiz** (7 questions).
8. **Online Python** (`#python`): `y_overlap`, `horiz_gap`, `check_spacing` in Pyodide; 38 cases; result picture.
9. **Mistakes and limits** (8 common mistakes; what this model does not check).
10. **Sources and reproduction**.
