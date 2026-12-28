# Style lock · DRC Lesson 04

Baseline: **Su3037/pattern-matching-lesson02-edges @ `3bfacca`** (the tree this project was started from, and the
screenshot comparison). The page shell, CSS core (`site.css` and `fonts.css` unchanged; `film.css` unchanged with a block of spacing-specific rules appended), player,
checkpoint and Python components were carried over; the lesson content, drawing code, lab and Try-it benches were
replaced, and the phone view, phone bench and QR dialog were added in `mobile.css` (see `mechanism-continuity.md`,
`mobile-design.md`).

## Retained tokens, measured on the rendered pages (`docs/style-lock/tokens.json`, zh, 1440 / 1024 / 390 px)

| Token / component | Baseline | This lesson |
|---|---|---|
| Paper background | `rgb(244, 240, 231)` | same at all three widths |
| Dark film / lab sections | `rgb(13, 32, 37)` | same at all three widths |
| Headings | "Newsreader Han" (Newsreader + Noto Serif SC) | same |
| Body | "Noto Sans SC" | same |
| Code / numbers | "JetBrains Mono" | same |
| Ten sections in order `goals … repro` | yes | same (`tests/browser.mjs`) |
| Top bar with brand mark, subtitle and zh/EN switch; numbered module nav; hero with fact box; `03.N` lesson parts with sticky TOC; dark film block with Try it panel; dark lab; challenge cards; Python lab | yes | same components; same components plus the Auto / Mobile / Desktop switch and the phone entry button |
| Films 1920×1080, dark frame, brand line, chapter title, film type, bilingual captions | yes | same scene shell (`site/js/scene.js`, `site/css/film.css`) |
| Layer colours | same as baseline | M1 `#7fa7d9`, M2 `#c9a0dc`, VIA `#9fc79a`, M3 `#d7c08a`: muted, within the baseline palette, always labelled with the layer name |

## Screenshot comparisons

Left: baseline (local checkout at `3bfacca` served with `scripts/serve.mjs`), right: this lesson; sections hero,
lesson, films (with the Try-it bench), lab, Python; zh. At 390 px this lesson uses the mobile composition
(single column, touch-sized controls); the baseline shows its narrow desktop layout. Produced by `scripts/style-lock.mjs` +
`scripts/style-lock-compose.py`.

- [1440 px](style-lock/compare-1440.jpg)
- [1024 px](style-lock/compare-1024.jpg)
- [390 px (phone)](style-lock/compare-390.jpg)

## Justified exceptions

- **Fonts re-subset** (`scripts/subset_fonts.py`) for the new text; family names and weights unchanged.
- **Lab side panel** holds a shape editor (layer, coordinates, nudges), a rule editor (limit), the pair table and the
  violation list; same card, button and table styles.
- **Phone composition** (`mobile.css`): single column, sticky top bar, hidden section nav and lesson TOC, 44 px
  touch targets; the desktop layout is unchanged.
- **Film additions** (`film.css` appended block): term cards, the rule card, record lines and verdict colours, in the
  baseline palette (rose = violation, teal = allowed, gold = current pair).
- **Board labels** sit inside a shape when they fit, otherwise above it, and are moved beside an inner shape (a via
  inside metal) so they never overlap it.
