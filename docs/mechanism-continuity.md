# Mechanism continuity

Baseline: **Su3037/global-routing-lesson05-z-pattern @ `c8f1d1b`** (the project was started from a copy of that tree,
which itself carries the Lee-maze, CTS and buffering mechanisms forward). `site/js/checkpoints.js`,
`site/js/player.js`, `site/python-lab/python-lab.js`, `site/css/site.css`, `site/css/film.css` and
`site/css/fonts.css` are byte-identical to the baseline. `site/python-lab/python-worker.js` differs by one line
(it writes the scenes for the result picture into the Python file system).

| Mechanism | Where it lives here | Topic adaptation | Check |
|---|---|---|---|
| Paper/ink/teal page, dark film and lab sections, Newsreader + Noto Sans SC + JetBrains Mono, ten sections `01 … 10`, deep links `#algo #lab #challenges #python` | `site/index.html`, `site/css/*`, `site/js/app.js` | brand glyph (a rectangle with its four edges), lesson parts 03.1–03.14 | `tests/browser.mjs` "ten sections in order"; `docs/style-lock.md` |
| Code-drawn films: domain → board → timeline `stateAt(t)` → scene → `renderAt(t)` → Playwright + FFmpeg, frame i at i/30 | `site/js/{domain,board,timeline,scene}.js`, `site/render.html`, `scripts/render.mjs` | layout boards: layers, record labels, partial extraction, ghosts, bounding box, union outline | `scripts/check-media.mjs` (decoded frame vs `renderAt`) |
| Film clocks: reading / music / voice; captions, chapters, transcripts | `scripts/build-films.mjs`, `tools/films_src.py` | four new scripts (story 15 cues on the music, concise 14, advanced 9, lab 9) | clock validation in player and renderer |
| In-film checkpoints: pause at cue end, wrong-answer hint, Continue only after a correct answer, seek gating, persisted opt-out, solved list | `site/js/checkpoints.js` (unchanged) | 12 questions in `site/js/tryit.js`, each answer recomputed from the model | `tests/checkpoints.test.mjs`, `tests/browser.mjs` film checkpoint |
| Try it panel beside the video (below on mobile) with the real model | `site/js/tryit.js` `createTryMount` | sides, touch/apart, move, layer, polygon/box, top-at-y0 bug, scale, filter, step | browser test (panel visible with SVG) |
| Exact frame → lab takeover and return to the bookmark | `timeline.labHandoff`, `lab.load`, player "Try this frame", lab "Back to the film" | hands over the actual layout, extraction step, selected shape/record and hidden layers | `tests/browser.mjs` handoff + return (partial record count equal) |
| State-dependent explanations, undo/redo, snapshots, export | `site/js/lab.js` | why panel explains move/resize/layer/filter edits; invalid edits rejected with the reason | browser lab tests |
| Real Python (Pyodide in a Worker) with Run / Test / Stop, timeout, draft persistence; result-driven picture | `site/python-lab/*`, `scripts/build-python-lab.py`, `app.js pyViz` | five functions; the learner's returned records are drawn and diffed record by record against the model | `tests/browser-python.mjs`, `tests/test_python.py` |
| Bilingual zh/en with state kept across a language switch (lab, challenge drafts, Python draft, film position) | `app.js` store key `pm02-*` | same | browser "language switch keeps the lab state" |
| Challenges: categories, difficulty, two-level hints, show answer, studied vs independent badge, constrained multi-solution repair, transfer | `site/js/grade.js` | c7 accepts V or C to M1 with geometry locked; c8 fresh layout with a malformed candidate | `tests/grade.test.mjs` |
| Slides PDF + editable PPTX + web viewer with notes | `scripts/build-slides.mjs`, `scripts/build_pptx.py`, `site/js/slides.js` | 13 slides; figures resolved by the films' `resolveBoard` | `tests/content.test.mjs` |
