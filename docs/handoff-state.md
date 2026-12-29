# Handoff state

Status of the project for whoever continues it. Updated at the end of each work session.

## Done (2026-12-28)

- Model (`site/js/domain.js`) and separate Python reference; 19 scenes and 7 malformed inputs with hand goldens
  (`tools/fixtures_src.py`); board, timeline, scenes; lab; Try-it benches; 8 challenges; quiz; bilingual page text
  (ten sections, deep links `#algo #lab #challenges #python`).
- Phone: Auto / Mobile / Desktop switch, touch-first lab, phone bench (`?view=lab`), QR continuation with a versioned
  1 KB state (`docs/qr-state-schema.md`), vendored qrcode-generator (MIT), jsQR decode tests.
- Python practice: `spacing_starter.py`, checker, 38 cases, reference, Pyodide bundle, zip.
- Slides: 13 pages, zh + en, PDF + PPTX + web viewer.
- Films: all 8 (story, concise, advanced, lab × zh, en) rendered and checked (`docs/verification.md`).
- Docs: assignment, source audit (+ `docs/evidence/`), model spec, algorithm, outline, style lock (+ screenshots),
  mechanism continuity, design credits, mobile design, QR schema, mobile verification, porting notes,
  reproducibility, voice, verification (+ manifest), presentation (zh), submission draft.
- Published: repository https://github.com/Su3037/drc-lesson04-spacing (branch `main`; the same commits are on
  `claude/project-thread-7muqho`), site https://su3037.github.io/drc-lesson04-spacing/ via GitHub Pages (Source:
  GitHub Actions). The `pages` workflow's `verify` job runs the browser and Pyodide tests against the live URL.

## Added 2026-12-29

- Phone sync (`docs/phone-sync.md`): QR beside the film, Sync on/off, phone follows and controls the film over
  encrypted public MQTT brokers; “Start here” band at the top of the course. Code in `site/js/sync/` is shared with
  the LVS lesson.

## Open

- The repository's default branch is `claude/project-thread-7muqho` (it was the first branch pushed to the empty
  repository). The `github-pages` environment only accepts deployments from the default branch, so a push to `main`
  does not deploy until the owner sets the default branch to `main` (Settings → General). Until then, deploy with
  the `pages` workflow dispatched on the default branch.
- Real-phone QR scanning and touch testing: NOT TESTED.
- Nothing was posted to issue #95; `submission-draft.md` is ready if the owner decides to submit.
