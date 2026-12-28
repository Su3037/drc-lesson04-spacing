# Pattern Matching Lesson 02 · 边与多边形 · Edges and polygons

**Live site:** <https://su3037.github.io/pattern-matching-lesson02-edges/> · English: <https://su3037.github.io/pattern-matching-lesson02-edges/?lang=en> · Algorithm: <https://su3037.github.io/pattern-matching-lesson02-edges/#algo> · Lab: <https://su3037.github.io/pattern-matching-lesson02-edges/#lab> · Challenges: <https://su3037.github.io/pattern-matching-lesson02-edges/#challenges> · Python: <https://su3037.github.io/pattern-matching-lesson02-edges/#python>

A self-contained teaching module for **rectangle edge extraction and geometry statistics**, the first step of
layout pattern matching: module `module01-01-edges-polygons` (Pattern Matching lesson 02) of the open course
[yongfu-li/eda-learning](https://github.com/yongfu-li/eda-learning), rebuilt as a standalone lesson in the author's
course house style. Width, spacing and enclosure checks compare edges, not blocks; this lesson shows exactly how each
rectangle becomes four edge records with an owner and a layer, and what the counts do and do not mean.

一个关于**矩形边记录与几何统计**的完整教学模块（图形匹配第 2 课），沿用作者课程的统一风格。同一套 JS 模型和同一个 SVG 绘图代码，同时画出网页讲义、实验台、四部影片的每一帧和课件的每一张图。

## What is in it · 内容

| Part | Where |
|---|---|
| Lesson page (Chinese first, full English edition), ten numbered sections: goals, films, lesson, slides, lab, challenges, quiz, Python, mistakes, sources | `site/index.html`, text in `site/js/content.js` |
| Four code-drawn films, each in zh and en: 科普 (cut to the author's music), 精讲 (narrated), 进阶 (silent reading film), 实验演示 (narrated walkthrough of the real page); captions, chapters, transcripts; 12 in-film questions with a Try it panel; "Try this frame in the lab" and "Back to the film" | `site/media/`, `site/js/player.js`, `site/js/tryit.js` |
| Lab: scenes, layer filter, select / drag / keyboard move and resize, bounds editor with validation, layer change, add / remove, stepper (one edge, one shape, all) with highlighted pseudocode and trace, per-layer table, record table, labelled comparison views (unique segments, 4 × n, union perimeter), why-panel, undo/redo/snapshot/export | `site/js/lab.js` |
| 8 graded challenges (compute, predict, diagnose a bug with the right count, invariance, shared-side views, multi-solution repair, transfer) and a 7-question quiz | `site/js/grade.js` |
| Slides: 13 pages, PDF + editable PPTX with notes, zh and en | `site/slides/` |
| Online Python (self-hosted Pyodide): `validate_rectangles`, `edges_of`, `all_edges`, `group_by_layer`, `geometry_stats`; 38 cases; the records your code returns are drawn and compared record by record | `exercises/python/`, `site/python-lab/` |

The rule taught: each valid rectangle gives bottom `(x0,y0)→(x1,y0)`, top `(x0,y1)→(x1,y1)` (H, left → right), left
`(x0,y0)→(x0,y1)`, right `(x1,y0)→(x1,y1)` (V, bottom → top), with owner id and layer, in input order, **never merged**.
Two squares sharing a side give 8 records; identical coordinates on M1 and M2 give 8. Totals are counted from the
records: the source example has 5 shapes, 3 layers, 20 records, 10 H / 10 V, area sum 94, perimeter sum 88. Zero
width, reversed bounds, fractions, missing fields and duplicate ids are errors. The source's browser code only computes
4 × n and its Python truncates with `int()` (`docs/source-audit.md`); a rectangle-only lesson does not handle general
polygons (an L has 6 edges).

## Quick start

```bash
npm ci
npm test                              # unit tests: JS + Python (pytest)
node scripts/serve.mjs 8800           # http://localhost:8800/pattern-matching-lesson02-edges/
node tests/browser.mjs                # end-to-end page tests
node tests/browser-python.mjs         # real in-browser Python
```

Full rebuild (data, clocks, captions, slides, Python bundle) and film rendering: `docs/REPRODUCIBILITY.md`.

## Architecture

`domain.js` (validate, extract with trace, statistics, comparison views) → `board.js` (one SVG drawing) →
`timeline.js` + `scene.js` (film state at time t) → `render.html` (`renderAt(t)`, frame i at t = i / 30) →
`scripts/render.mjs` (Playwright + FFmpeg). The lab, the lesson figures and the slide figures call the same `Board()`;
the films hand the exact frame state to the lab through `labHandoff`.

## Documentation

`docs/assignment.md` · `docs/source-audit.md` · `docs/model-spec.md` · `docs/algorithm.md` · `docs/outline.md` ·
`docs/style-lock.md` · `docs/mechanism-continuity.md` · `docs/design-credits.md` · `docs/REPRODUCIBILITY.md` ·
`docs/verification.md` · `docs/handoff-state.md` · `docs/submission-draft.md` · `docs/presentation-zh.md` · `docs/voice-casting.md`

## Licence and credits

Code: MIT (`LICENSE`). Lesson content (text, captions, films, slides, figures): CC BY 4.0 (`LICENSE-CONTENT.md`).
Adapted from yongfu-li/eda-learning by Yongfu Li and contributors (CC BY 4.0, commit `003bcd4`) with the modifications
listed in `docs/source-audit.md`. Fonts SIL OFL 1.1; Pyodide MPL-2.0; narration Qwen3-TTS and VoxCPM2 (Apache-2.0).
The story film's music, "We Never (Remix)" by Hi Noise / 秋成, is used with permission, credited, not covered by CC BY
and not in the repository. Third-party details: `THIRD_PARTY_NOTICES.md`, `NOTICE.md`.
