# DRC Lesson 04 · 间距检查 · Spacing check

**Live site:** <https://su3037.github.io/drc-lesson04-spacing/> · English: <https://su3037.github.io/drc-lesson04-spacing/?lang=en> · Phone: <https://su3037.github.io/drc-lesson04-spacing/?view=mobile&lang=zh#films> · Algorithm: <https://su3037.github.io/drc-lesson04-spacing/#algo> · Lab: <https://su3037.github.io/drc-lesson04-spacing/#lab> · Challenges: <https://su3037.github.io/drc-lesson04-spacing/#challenges> · Python: <https://su3037.github.io/drc-lesson04-spacing/#python>

An open, bilingual lesson on the **same-layer horizontal spacing check**, module `module01-05-spacing-checker`
(DRC lesson 04) of the open course [yongfu-li/eda-learning](https://github.com/yongfu-li/eda-learning), rebuilt as a
standalone lesson. Two wires on one layer must not come closer than a limit; this lesson shows exactly which pairs a
reference checker compares, how it measures the gap, when it reports a violation, and what it does not see.

一个关于**同层水平间距检查**的开放教学模块（DRC 第 4 课），中英双语。同一套 JS 模型和同一个 SVG 绘图代码，同时画出讲义、实验台、四部影片的每一帧、课件的每一张图和手机实验台。

## The rule taught

For each `space` rule, every unordered pair of shapes on its layer is compared once (`i < j`). A pair is eligible only
if its y intervals overlap **strictly** (`a.y0 < b.y1 && b.y0 < a.y1`). Its edge-to-edge horizontal gap is
`b.x0 − a.x1` (A left), `a.x0 − b.x1` (B left) or 0 (x overlap). A violation iff `gap < limit`; equality is allowed.
Records: `{rule_id, type: 'space', layer, shapes: [left, right], value, limit}`. Hand example A(0,0,4,2), B(5,0,8,2),
C(10,0,13,2), S.M1 limit 2 → only A–B (gap 1). An empty result means **no violations in this reference model**, not
that a layout can be manufactured.

## What is in it · 内容

| Part | Where |
|---|---|
| Lesson page (Chinese first, full English edition), ten sections: goals, films, lesson, slides, lab, challenges, quiz, Python, mistakes, sources | `site/index.html`, text in `site/js/content.js` |
| Four code-drawn films in zh and en: popular science (cut to the author's music), concise (narrated), advanced (reading film), lab walkthrough (narrated, recorded from the real page); captions, chapters, transcripts; 11 in-film questions with Try-it benches; "Try this frame in the lab", "Back to the film", "Continue this frame on a phone" | `site/media/`, `site/js/player.js`, `site/js/tryit.js` |
| Lab: 19 scenes, tap/drag/nudge, coordinate editor with validation, add/remove, limit edits, step by pair or by rule with highlighted pseudocode, pair table, violation list, why-panel, undo/redo/snapshot/export, zoom | `site/js/lab.js` |
| Phone: Auto / Mobile / Desktop view switch, touch-first lab, QR codes for the mobile course and for a phone bench carrying the exact lab state | `site/js/qr.js`, `site/js/qrstate.js`, `site/css/mobile.css`, `docs/mobile-design.md` |
| Phone sync: a QR code beside the film opens the bench on a phone; with “Sync with the film” on, the phone follows the film and controls it (play, pause, seek, parts, films); a “Start here” band at the top explains it | `site/js/sync/`, `docs/phone-sync.md` |
| 8 graded challenges (predict, compute, diagnose a `≤` bug, explain, modify, repair with geometry only, transfer) and a 7-question quiz | `site/js/grade.js` |
| Slides: 13 pages, PDF + editable PPTX with notes, zh and en | `site/slides/` |
| Online Python (self-hosted Pyodide): `y_overlap`, `horiz_gap`, `check_spacing`; 38 cases; the records your code returns are drawn and compared with the model | `exercises/python/`, `site/python-lab/` |

## Quick start

```bash
npm ci
npm test                              # unit tests: JS + Python (pytest)
node scripts/serve.mjs 8800           # http://localhost:8800/drc-lesson04-spacing/
node tests/browser.mjs                # end-to-end page, QR and phone tests
node tests/browser-sync.mjs           # phone ↔ film sync with two browsers (local test broker)
node tests/browser-python.mjs         # real in-browser Python
```

Full rebuild (data, clocks, captions, slides, Python bundle) and film rendering: `docs/REPRODUCIBILITY.md`.

## Architecture

`domain.js` (validate, check with trace, diagnostics) → `board.js` (one SVG drawing) → `timeline.js` + `scene.js`
(film state at time t) → `render.html` (`renderAt(t)`, frame i at t = i / 30) → `scripts/render.mjs` (Playwright +
FFmpeg). The lab, lesson figures, slide figures and the phone bench call the same `Board()`.

## Documentation

`docs/assignment.md` · `docs/source-audit.md` · `docs/model-spec.md` · `docs/algorithm.md` · `docs/outline.md` ·
`docs/style-lock.md` · `docs/mechanism-continuity.md` · `docs/design-credits.md` · `docs/mobile-design.md` ·
`docs/qr-state-schema.md` · `docs/phone-sync.md` · `docs/mobile-verification.md` · `docs/porting-notes.md` · `docs/REPRODUCIBILITY.md` ·
`docs/verification.md` · `docs/handoff-state.md` · `docs/submission-draft.md` · `docs/presentation-zh.md` ·
`docs/voice-casting.md`

## Licence and credits

Code: MIT (`LICENSE`). Lesson content (text, captions, films, slides, figures): CC BY 4.0 (`LICENSE-CONTENT.md`).
Adapted from yongfu-li/eda-learning by Yongfu Li and contributors (CC BY 4.0, commit `003bcd4`) with the changes
listed in `docs/source-audit.md`. Fonts SIL OFL 1.1; Pyodide MPL-2.0; QR encoder qrcode-generator (MIT); narration
Qwen3-TTS and VoxCPM2 (Apache-2.0). The popular-science film's music, "We Never (Remix)" by Hi Noise / 秋成, is used
with permission, credited, not covered by CC BY and not in the repository. Details: `THIRD_PARTY_NOTICES.md`,
`NOTICE.md`.
