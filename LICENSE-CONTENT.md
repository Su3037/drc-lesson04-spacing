# Content licence

Code (`site/js`, `scripts`, `tools`, `tests`, `exercises/python/*.py`) is under the MIT licence in `LICENSE`.

The lesson content written for this project (captions and transcripts, page text, slides, challenge and quiz
text, the rendered films, figures) is licensed under
[Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/),
© 2026 Su3037.

Exceptions and attribution:

- Fonts in `site/fonts/` are under the SIL Open Font License 1.1 (texts beside them).
- The music in `site/media/story.{zh,en}.mp4` is “We Never (Remix)（若如初见）” by Hi Noise / 秋成, used with the
  author's permission. It is credited, is not covered by CC BY 4.0, and the recording is not in this repository.
- The narration in `media-source/voice/` and in the narrated films is synthesised with Qwen3-TTS (zh) and VoxCPM2
  (en), both Apache-2.0; the narration text is this project's CC BY 4.0 content.
- **Adapted material.** The module structure, the spacing-check algorithm (pair enumeration per `space` rule,
  strict y overlap, edge-to-edge gap, `gap < limit`, the record fields) and the `tiny_drc` example come from the open
  course
  [yongfu-li/eda-learning](https://github.com/yongfu-li/eda-learning/tree/003bcd49e3794e6cfd2680181cdbd347d673ad07/courses/learn_drc/module01-05-spacing-checker)
  by Yongfu Li and contributors, licensed under CC BY 4.0, pinned at commit `003bcd4`. Changes made here: an explicit
  integer-grid input contract with validation (no silent `int()` truncation), the eligibility test named by what it
  checks (y intervals) instead of `projects_overlap_x`, a stated left/right ordering and set-based grading, the
  overlap and zero-limit limitation stated and kept apart from spacing results, counterexample scenes, new fixtures
  and all new text, films, slides, exercises and code. No file is copied; see `docs/source-audit.md`.
- The QR encoder in `site/js/vendor/qrcode-generator/` is MIT (licence beside it).
