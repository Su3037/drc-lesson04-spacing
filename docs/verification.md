# Verification · 验证记录

Every result below was produced by running the command shown, in the cloud work environment on 2026-12-28
(Node 22.24, Playwright 1.63.0 / Chromium headless shell, FFmpeg 6.1.1, Python 3.13; voice in a Python 3.12 venv
with PyTorch on CPU). Nothing was skipped unless it says so. Raw reports go to `build/*.json` (not committed). The
machine-readable summary with SHA-256, frame counts and durations of every film, slide file and download is
**`docs/verification-manifest.json`** (`node scripts/verification-manifest.mjs`).

## Release matrix

| Check | Command / method | Result |
|---|---|---|
| Unit tests: model, grading, checkpoints, content parity, JS/Python cross-check (400 layouts), source probes, sync channel | `node --test tests/*.test.mjs` | **PASS** 33 / 33 |
| Python track: reference passes, starter is TODO, 10 wrong solutions rejected, bundle in sync, goldens | `python3 -m pytest -q tests/` | **PASS** 14 / 14 |
| Page, lab, challenges c5/c6, QR decode (jsQR) of the exact URLs, phone bench at 360/390/430, damaged and oversized links, stale marking, film checkpoint, frame → lab → film, language switch | `node tests/browser.mjs` | **PASS** 31 / 31 |
| Real in-browser Python (Pyodide): starter TODO, `≤` bug fails with the extra record drawn, reference 38/38, traceback, timeout recovery, draft persistence | `node tests/browser-python.mjs` | **PASS** 6 / 6 |
| Phone ↔ film sync, two browsers (local test broker): how-to band, snapshot and room QR codes, follow, control, pause-on-edit, wrong key, sync off | `node tests/browser-sync.mjs` | **PASS** 11 / 11 locally, and **PASS** 11 / 11 against the live site with the real public brokers (pages workflow runs 52506794801, 52508116189 and 52508676425, 2026-12-29; one earlier run lost a layout message on a public broker, fixed by the heartbeat re-request in sync-ui.js) |
| Encoded films: ffprobe, decode, audio, captions, chapters, decoded frame vs `renderAt(t)` (PSNR), rendered from current sources; slide PDFs | `node scripts/check-media.mjs` | **PASS** 151 / 151 |
| Text size, overlaps and overflow in one frame per cue, all 8 films | `node scripts/check-frames.mjs` | **PASS** 98 frames, 0 issues |
| Narration intelligibility (automatic screen, Whisper-small round trip) | `python3 scripts/voice/asr_check.py` (+ `--rescore`) | en CER **0.9 %**; zh CER **10.5 %**, mostly homophones of 间距/限值 (间距 → 兼具) in the recogniser, not in the takes |
| Unit tests in the deploy workflow and the `verify` job against the live URL | GitHub Actions `pages` workflow | **PASS** (first deploy 2026-12-28; see `handoff-state.md`) |
| Mobile matrix | `docs/mobile-verification.md` | PASS except real-device items |
| Scanning the QR codes with a real phone camera; real-device touch | needs a physical device | **NOT TESTED** |

## Films

| Film | zh | en | Clock |
|---|---|---|---|
| Popular science (story) | 189.8 s | 189.8 s | music (the author's permitted private track; not in the repository) |
| Concise | 342.9 s | 314.6 s | voice (Serena / cloned en) |
| Advanced | 186.0 s | 186.0 s | reading |
| Lab walkthrough | 99.7 s | 85.5 s | voice; screenshots of the real page (`scripts/record-walk.mjs`) |

1920 × 1080, 30 fps, H.264 + AAC, bilingual captions (zh films carry an English line under the Chinese caption),
chapters and transcripts. Eleven in-film checkpoints (story 3, concise 3, advanced 3, lab 2).

## Issues found and fixed during verification

- Board labels: the `V` label collided with `A · M1` (via inside metal); a measurement label sat on the narrow
  rectangle D in `tiny_drc`; the overlap scene's gap label sat on B; the centre-distance label overlapped the gap
  label; axis numbers were 16 px. All fixed in `site/js/board.js`, all films and slides re-rendered.
- A scene id (`= hand`) and two English strings appeared in Chinese film panels; replaced with localized text.
- Lab walkthrough crops cut through text and the sticky header; the QR dialog was cropped. Crops now align with the
  lab's column gutter or show the whole container, never slice the header.
- English top bar wrapped "GitHub" onto a second line at 1440 px; links no longer wrap and the subtitle gives way.
- QR state decoder accepted up to 4 KB; now refuses anything above the 1 KB cap ("too long").
- A new `#state=` link opened in an already open tab was not re-validated; the page now reloads on such a hash change.
- Film checkpoint test seeked to the wrong side of the checkpoint; fixed in the test, behaviour unchanged.

## Not done / not claimed

- No real-phone scan or touch test (NOT TESTED above).
- No learner study, score or third-party review is claimed.
- The narration is synthesised; the ASR screen is not a listening test.
- MP4 files are not byte-identical across machines; decoded frames match `renderAt` in this environment.
