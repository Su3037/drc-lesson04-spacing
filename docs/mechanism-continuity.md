# Mechanism continuity

Baseline: **Su3037/pattern-matching-lesson02-edges @ `3bfacca`** (the project was started from a copy of that tree,
which carries the mechanisms of the author's earlier lessons). `site/js/checkpoints.js`,
`site/python-lab/python-lab.js`, `site/css/site.css` and `site/css/fonts.css` are unchanged from the baseline;
`site/css/film.css` only gained an appended block of spacing-specific rules; `site/js/player.js` gained one button ("Continue this frame on a phone"). Everything topic-specific
was rewritten. New in this lesson: the phone view, the phone bench and the QR continuation (`site/js/qr.js`,
`site/js/qrstate.js`, `site/css/mobile.css`).

| Mechanism | Where it lives here | Topic adaptation | Check |
|---|---|---|---|
| Paper/ink/teal page, dark film and lab sections, ten sections `01 … 10`, deep links `#algo #lab #challenges #python` | `site/index.html`, `site/css/*`, `site/js/app.js` | lesson parts 03.1–03.14 on spacing | `tests/browser.mjs` "ten sections in order"; `docs/style-lock.md` |
| Code-drawn films: domain → board → timeline → scene → `renderAt(t)` → Playwright + FFmpeg, frame i at i/30 | `site/js/{domain,board,timeline,scene}.js`, `site/render.html`, `scripts/render.mjs` | spacing boards: gap rulers, y bands, limit ruler, pair table, skipped pairs, overlap diagnostic | `scripts/check-media.mjs`, `scripts/check-frames.mjs` |
| Film clocks (reading / music / voice), captions, chapters, transcripts | `scripts/build-films.mjs`, `tools/films_src.py` | four new scripts (story 15, concise 14, advanced 12, lab 8 cues) | clock validation in player and renderer |
| In-film checkpoints with wrong-answer hints, Continue only after a correct answer, seek gating, opt-out | `site/js/checkpoints.js` (unchanged) | 11 questions in `site/js/tryit.js`, answers recomputed from the model | `tests/checkpoints.test.mjs`, browser film checkpoint |
| Try-it bench beside the video | `site/js/tryit.js` | pair picker, nudge, limit, `≤` bug toggle | `tests/checkpoints.test.mjs` |
| Exact frame → lab takeover and return | `timeline.labHandoff`, `lab.load`, player | hands over layout, deck, step, selected pair, hidden layers | browser handoff test |
| Frame / lab → phone (new) | `qr.js`, `qrstate.js`, player "Continue on a phone", lab "Continue on a phone" | versioned `#state=1.` snapshot with digest; bench recomputes independently | `tests/browser.mjs` QR decode + phone bench; `docs/qr-state-schema.md` |
| State explanations, undo/redo, snapshots, export | `site/js/lab.js` | why-panel names gone/added/changed pairs; rule changes labelled as rule changes, not repairs | browser lab tests |
| Real Python (Pyodide in a Worker), Run/Test/Stop, timeout, drafts, result picture | `site/python-lab/*`, `scripts/build-python-lab.py`, `app.js pyViz` | `check_spacing` records drawn and diffed against the model | `tests/browser-python.mjs`, `tests/test_python.py` |
| Bilingual zh/en, state kept across a switch | `app.js` store key `drc04-*` | same | browser "language switch keeps the lab state" |
| Challenges with categories, difficulty, two hint levels, constrained multi-solution repair | `site/js/grade.js` | c5 repair (move only, recheck B–C), c6 make two violations, c8 transfer with a malformed candidate | `tests/grade.test.mjs`, browser c5/c6 |
| Slides PDF + PPTX + web viewer | `scripts/build-slides.mjs`, `scripts/build_pptx.py`, `site/js/slides.js` | 13 slides, figures from the same board | `tests/content.test.mjs` |
