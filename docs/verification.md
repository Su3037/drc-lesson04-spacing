# Verification · 验证记录

Every result below was produced by running the command shown, in the cloud work environment on 2026-12-19
(Node 22.23.5, Playwright 1.63.0 / Chromium headless shell, FFmpeg 6.1.1, Python 3.13.18; voice in a Python 3.12
venv with PyTorch 2.16 on CPU). Nothing was skipped unless it says so. Raw reports go to `build/*.json` (not
committed). The machine-readable summary, with the SHA-256, frame count and duration of every published film,
slide file and download, is **`docs/verification-manifest.json`** (`node scripts/verification-manifest.mjs`).

## Summary

| Command | Result |
|---|---|
| `node --test tests/*.test.mjs` | **36 / 36** pass |
| `python3 -m pytest -q tests/` | **10 / 10** pass |
| `node tests/browser.mjs` (local server under `/pattern-matching-lesson02-edges/`) | **20 / 20** pass |
| `node tests/browser-python.mjs` | **6 / 6** pass |
| `node scripts/check-media.mjs` | **151 / 151** pass |
| `node scripts/check-frames.mjs` | **94 frames, 0 issues** |
| Live site (`--base https://su3037.github.io/pattern-matching-lesson02-edges/`) | browser **20 / 20**, Python **6 / 6**; details in `docs/handoff-state.md` |
| `sh scripts/clean-rebuild.sh` | **OK**: fresh clone rebuilds data, captions, transcripts, slide manifest and zip identical to the commit; unit tests pass there; advanced.zh 40–44 s re-rendered vs the committed film PSNR 55.9 dB |
| `python3 scripts/voice/asr_check.py` | character error rate zh 11.5 %, en 3.2 % (automatic screen, see below) |

## Feature → file → test

| Feature | Where it lives | Checked by |
|---|---|---|
| Edge record model: 4 records per rectangle, owner id, layer, side, H/V, canonical endpoints (H left→right, V bottom→top), length | `site/js/domain.js` `extract`, `edgesOf` | `tests/domain.test.mjs` worked example A, canonical endpoints, edgesOf = extract |
| Statistics: shapes, layers, records, H/V, per-layer counts, width/height/area/perimeter sums | `domain.js` `statsFrom` | `domain.test.mjs` tiny_patterns 5 / 3 / 20, sums 94 / 88 |
| Validation: zero width/height, reversed corners, non-integers, duplicate ids, rejected with a reason, never fixed | `domain.js` `validateShapes`, `validateLayout` | `domain.test.mjs` invalid inputs; `crosslang.test.mjs` invalid codes match Python; browser "zero-width edit rejected" |
| Shared sides and coincident layers keep both owners; dedup (7) and union perimeter (12) shown only as contrast | `domain.js` `uniqueSegments`, `unionPerimeter` | `domain.test.mjs` shared side, coincident M1/M2; browser "shared side keeps both owners" |
| Polygon limit: L shape has 6 edges, area 18 vs bounding box 30 | `domain.js` `polygonEdges`, `polygonArea`; slide "next" | `domain.test.mjs` polygon counterexample |
| Step-by-step trace with pseudocode lines and partial states | `domain.js` `extract` (trace), `partialAt`, `stepAfterShape`; `site/js/pseudo.js`, `site/js/board.js` | `domain.test.mjs` trace; browser "stepping shows a partial extraction" |
| JS model = Python reference | `exercises/python/reference/edges_reference.py` | `crosslang.test.mjs` 300 seeded layouts + metamorphic (translate, scale, rotate 90, shape order) |
| Source course reproduced (stats, `edges_of(A)`, 4 × n browser count, `int()` width) | `docs/evidence/source-probes.json` | `legacy.test.mjs` |
| Lab: move, resize, layer change, hide layer, undo, step, comparison table, snapshot | `site/js/lab.js` | `tests/browser.mjs` lab rows |
| 8 challenges graded from model / lab state | `site/js/grade.js` | `grade.test.mjs` c1–c8; browser c7, c1 |
| Film checkpoints (2–4 per film) and "Try this frame" handoff | `site/js/checkpoints.js`, `site/js/tryit.js`, `site/js/player.js`, `timeline.js` `labHandoff` | `checkpoints.test.mjs`; browser checkpoint and handoff rows |
| Bilingual parity, ten sections, deep links `#algo #lab #challenges #python`, quiz, numbers in prose | `site/js/app.js`, `site/js/content.js`, `scene.js` | `content.test.mjs` |
| Python practice: starter, checker (38 cases), reference, in-browser Pyodide, zip | `exercises/python/`, `site/python-lab/`, `site/downloads/edges-python.zip` | `tests/test_python.py` (reference passes, starter TODO, bundle sync, 6 wrong variants fail, goldens); `browser-python.mjs` |
| Responsive layout 1440 / 1024 / 390, no overflow | `site/css/site.css` (unchanged from the house style) | browser load rows; `docs/style-lock/compare-*.jpg` |
| Films: frame = `renderAt(t)`, clocks, audio, captions, chapters | `site/render.html`, `scripts/render.mjs`, `scripts/build-films.mjs` | `check-media.mjs`, `check-frames.mjs` |
| Slides zh / en, 13 pages, notes, page numbers | `tools/slides_src.py`, `scripts/build-slides.mjs`, `scripts/build_pptx.py` | `content.test.mjs` slides; `check-media.mjs` PDF pages |

## Films

| Film | Kind | zh | en | Audio |
|---|---|---|---|---|
| 科普 story | music | 3:09.8 (5695 frames) | 3:09.8 (5695) | "We Never (Remix)", Hi Noise / 秋成 (private file, not committed) |
| 精讲 concise | voice | 5:40.7 (10221) | 5:01.1 (9033) | Qwen3-TTS serena / VoxCPM2 over the ducked original score |
| 进阶 advanced | reading | 2:36.0 (4679) | 2:36.0 (4679) | original score |
| 实验演示 lab | voice | 1:36.0 (2879) | 1:32.5 (2774) | same voices, with screenshots of the real page (`scripts/record-walk.mjs`) |

`check-media.mjs` checks, per film: codec, frame count = round(clock × 30), duration, full decode, the render record
(source hashes, clock hash, kind), an audible soundtrack, every voice take in the mix, caption and chapter VTT files,
and decoded frames against a fresh `renderAt(t)` (PSNR ≥ 32 dB). It also checks the slide PDFs for page numbers.

## Narration screen (Whisper)

`scripts/voice/asr_check.py` transcribes all 90 takes with Whisper small and scores them against the spoken text
after folding Whisper's Traditional characters to Simplified. zh 11.5 %, en 3.2 % character error rate. The
remaining zh differences are almost all homophones (矩形 → 举行, 边 → 编, 计数 → 技术, 层 → 曾), which show the word
was pronounced as intended. The en differences are numbers written as digits. Recogniser limits: single letters in
zh sentences ("n", "V", "VIA") and "Python" in one zh lab take. No take was re-synthesised because of this screen.
This is not a listening test by a person.

## Issues found and fixed during verification

- The film title rendered as `[object Object]` because of a duplicate text key; renamed to `headline`.
- Record labels crowded on A, on the shared side and on the stacked layers. A is drawn larger in the default scene,
  labels sit inside the rectangle when they fit, and colliding labels are pushed away from their edge.
- The film pseudocode wrapped; films use a shortened 10-line listing that keeps the same line numbers' meaning.
- The English complexity table overflowed its slide; the table shows the four rows the slide talks about.
- The lab walkthrough clicked the via V instead of A (V sits inside A). The recorder now clicks a point of A that
  V does not cover.
- Missing CJK glyphs in the subset fonts (new words in this lesson). Fonts were re-subset from the pinned npm
  packages; slides, walk screenshots and all films were rebuilt afterwards.
- Frame check: axis numbers were drawn at 16 px (house minimum 16.5 px), and the "y ↑ (world)" note overlapped the
  partial-extraction header. Axis text is now at least 17 px and the note moves to the right when a header is shown.
  Slides, walk screenshots and all 8 films were rebuilt after this fix.
- Two Chinese voiced films were re-rendered after the final non-draft clock build.

## Not done / not claimed

- Byte-identical MP4 output across machines.
- A human listening review of the narration.
- Rebuilding the story soundtrack from the repository alone, because the track is not committed.
- Screen-reader testing with real assistive technology.
- A learner study.
