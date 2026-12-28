# Style lock · Pattern Matching Lesson 02

Baseline: **Su3037/global-routing-lesson05-z-pattern @ `c8f1d1b`** (the tree this project was started from, and the
screenshot comparison). The page shell, CSS core (`site.css`, `film.css`, `fonts.css` byte-identical), player,
checkpoint and Python components were carried over; only the lesson content, the drawing code, the lab and the Try it
panel model were replaced (see `mechanism-continuity.md`).

## Retained tokens, measured on the rendered pages (`docs/style-lock/tokens.json`, zh, 1440 / 1024 / 390 px)

| Token / component | Baseline | This lesson |
|---|---|---|
| Paper background | `rgb(244, 240, 231)` | same at all three widths |
| Dark film / lab sections | `rgb(13, 32, 37)` | same at all three widths |
| Headings | "Newsreader Han" (Newsreader + Noto Serif SC) | same |
| Body | "Noto Sans SC" | same |
| Code / numbers | "JetBrains Mono" | same |
| Ten sections in order `goals … repro` | yes | same (`tests/browser.mjs`) |
| Top bar with brand mark, subtitle and zh/EN switch; numbered module nav; hero with fact box; `03.N` lesson parts with sticky TOC; dark film block with Try it panel; dark lab; challenge cards; Python lab | yes | same components; new brand glyph (a rectangle with its four edges) |
| Films 1920×1080, dark frame, brand line, chapter title, film type, bilingual captions | yes | same scene shell (`site/js/scene.js`, `site/css/film.css`) |
| Layer colours | — (routing had none) | M1 `#7fa7d9`, M2 `#c9a0dc`, VIA `#9fc79a`, M3 `#d7c08a`: muted, within the baseline palette, always labelled with the layer name |

## Screenshot comparisons

Left: baseline (local checkout at `c8f1d1b` served with `scripts/serve.mjs`), right: this lesson; sections hero,
lesson, films (with the Try it panel), lab, Python; zh. Produced by `scripts/style-lock.mjs` +
`scripts/style-lock-compose.py`.

- [1440 px](style-lock/compare-1440.jpg)
- [1024 px](style-lock/compare-1024.jpg)
- [390 px (phone)](style-lock/compare-390.jpg)

## Justified exceptions

- **Fonts re-subset** (`scripts/subset_fonts.py`) for the new text; family names and weights unchanged.
- **Lab side panel** holds a shape editor (layer select, four coordinate fields, move/resize buttons) and a record
  table instead of the routing lesson's pin and usage controls; same card, button and table styles.
- **Film pseudocode** uses a shortened ten-line listing (same line numbers as the trace) so it fits the film panel
  without wrapping; the full listing is in lesson 03.5, the lab and slide 5.
- **Record labels** on boards use JetBrains Mono with a background stroke; when a label would not fit inside its
  owner, it drops the endpoints (`A:right · V · 2`), never the owner.
