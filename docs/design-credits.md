# Design credits

This lesson inherits its mechanisms from the author's previous lessons (`mechanism-continuity.md`); the ideas those
lessons adopted from other open EDA lessons are credited here as in the baselines. Ideas only; no file, asset or
character from another repository is copied. The one MIT source (GateUltra/vlsi-course-director) is acknowledged in
`NOTICE.md`.

| Idea (origin) | Learning problem it solves here | What was built | Check |
|---|---|---|---|
| Predict → measure → diagnose → repair; constrained multi-solution grading (xingguangyaoyu) | Learners fix one violation and create another | c1 predict, c2/c7 compute, c3 diagnose a `≤` bug, c5 repair with translation only (any valid repair passes), c6 modify | `tests/grade.test.mjs` |
| Take over a paused frame, then return (GateUltra) | Watching is passive | "Try this frame" hands over layout, step and selected pair; "Back to the film" returns to the bookmark | `tests/browser.mjs` |
| One domain, one board, random-access rendering (GateUltra, MIT) | Film, lab, slide and phone numbers must agree | every figure from `board.js` + `domain.js` | `scripts/check-media.mjs` |
| Source-semantics audit; real browser Python (FanqinZeng) | The source's helper name, Python and JS disagree | `docs/source-audit.md`, the audit part 03.13, Pyodide practice | `tests/browser-python.mjs`, `tests/test_python.py` |
| Visible stages and separate counterexamples (thy031) | A pair loop is invisible if only the total is shown | pair-by-pair stepper, pair table with branches, nine counterexample scenes | domain + browser tests |
| Short numbered parts and hand goldens (Capeur) | Long pages lose beginners | fourteen numbered parts; hand-checked fixtures in `tools/fixtures_src.py` | `tests/domain.test.mjs` |
| Spacing-rule vocabulary from KLayout's DRC documentation (reference reading only) | Naming space rules and edge-to-edge distance consistently | terminology only | — |
