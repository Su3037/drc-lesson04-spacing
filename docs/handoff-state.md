# Handoff state

Status of the project for whoever continues it. Updated at the end of each work session.

## Done (2026-12-19)

- Model (`site/js/domain.js`), fixtures (`tools/fixtures_src.py` → `fixtures/edges-fixtures.json`, hand asserts),
  board, timeline, scenes, lab, Try-it panel, 8 challenges, quiz, bilingual page text (ten sections, deep links
  `#algo #lab #challenges #python`).
- Python practice: starter `edges_starter.py`, checker, 38 cases, reference, in-browser Pyodide bundle, zip.
- Slides: 13 pages, zh + en, PDF + PPTX.
- Films: all 8 (story, concise, advanced, lab × zh, en) rendered and checked.
- Docs: assignment, source audit (executed probes in `docs/evidence/`), model spec, algorithm, outline, style lock
  (+ screenshots and tokens), mechanism continuity, design credits, reproducibility, voice, verification (+ manifest),
  presentation script, submission draft.
- All local checks pass; see `docs/verification.md`.
- Deployed with GitHub Pages (Source: GitHub Actions) at https://su3037.github.io/pattern-matching-lesson02-edges/ ;
  the `pages` workflow runs the browser and Pyodide tests against the live URL after each deploy.

## Not done / open

- The submission comment in `docs/submission-draft.md` has **not** been posted; post it only when the owner decides
  to submit.
- See "Not done / not claimed" at the end of `docs/verification.md`.

## How to resume

`docs/REPRODUCIBILITY.md` lists every command. Voice takes resume where they stopped
(`scripts/voice/render-voice.py` only renders changed lines); then `node scripts/build-films.mjs`, render the films,
`node scripts/check-media.mjs`, `node scripts/check-frames.mjs`, the tests, and
`node scripts/verification-manifest.mjs`.

## Live-site check (2026-12-21)

Against https://su3037.github.io/pattern-matching-lesson02-edges/ after the deploy of `ff5b14e`:
the `pages` workflow's deploy and live verify jobs passed; from the work environment
`node tests/browser.mjs --base <url>` 20 / 20 pass and `SITE_URL=<url> node tests/browser-python.mjs` 6 / 6 pass;
the page, films, slides (PDF, PPTX) and the Python zip are served (HTTP 206 to a range request).
