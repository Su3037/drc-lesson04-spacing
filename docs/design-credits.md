# Design credits

This lesson inherits its mechanisms from the author's previous lessons (see `mechanism-continuity.md`); the ideas
those lessons adopted from other open EDA lessons are credited here as in the baselines. Ideas only; no file, asset
or character from another repository is copied. The one MIT source (GateUltra/vlsi-course-director) is acknowledged
in `NOTICE.md`.

| Idea (origin) | Learning problem it solves here | What was built | Check |
|---|---|---|---|
| Predict → measure → diagnose → repair, constraint-based multi-solution grading (xingguangyaoyu) | Learners count 4 × n and stop | c2 predict, c4 diagnose a bug with the right count, c7 repair with two valid answers, c5 invariance | `tests/grade.test.mjs` |
| Take over a paused frame, then return (GateUltra) | Watching is passive | "Try this frame" hands over layout, step, selection and filter | `tests/browser.mjs` |
| One domain, one board, random-access rendering (GateUltra, VLSI course director, MIT) | Film, lab and slide numbers must agree | every figure from `board.js` + `domain.js` | `scripts/check-media.mjs` |
| Source-semantics audit; browser Python (FanqinZeng) | The source's pseudocode, browser and Python disagree | `docs/source-audit.md`, the live audit table, Pyodide practice | `tests/legacy.test.mjs`, `tests/browser-python.mjs` |
| Visible stages and separate counterexamples (thy031) | Extraction is invisible if only the total is shown | edge-by-edge stepper, dashed unprocessed shapes, shared/coincident/L counterexamples | domain + browser tests |
| Short numbered parts and hand goldens (Capeur) | Long pages lose beginners | fourteen numbered parts; hand-checked fixtures in `tools/fixtures_src.py` | `tests/domain.test.mjs` |
| Polygon/edge vocabulary from KLayout's documentation and the Magic VLSI tile model (reference reading only) | Naming edges, layers and DRC context consistently | terminology only | — |
