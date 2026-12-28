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
- **Adapted material.** The module structure, the rectangle edge-record idea (`edges_of`, `all_edges`,
  `geometry_stats`) and the `tiny_patterns` example (24 × 16 chip; A, B, D on M1, C on M2, V on VIA) come from the
  open course
  [yongfu-li/eda-learning](https://github.com/yongfu-li/eda-learning/tree/003bcd49e3794e6cfd2680181cdbd347d673ad07/courses/learn_pattern_matching/module01-01-edges-polygons)
  by Yongfu Li and contributors, licensed under CC BY 4.0, pinned at commit `003bcd4`. Changes made here: an explicit
  input/output contract with validation (no silent `int()` truncation), record ids and lengths, the canonical endpoint
  order stated as such (not a CCW walk), concatenation instead of the pseudocode's ∪, records actually built and
  counted (not 4 × n), observed vs declared layers, labelled comparison views (unique segments, union perimeter),
  the L-polygon scope counterexample, new fixtures and all new text, films, slides and code. No file is copied; see
  `docs/source-audit.md`.
