# Mobile design

The same page serves desktop and phone; nothing is a separate site. Code: `site/js/app.js` (view handling, phone
bench), `site/css/mobile.css`, `site/js/lab.js` (board size, touch), `site/js/qr.js` / `qrstate.js` (continuation).

## View control

A three-way switch in the top bar: **Auto · Mobile · Desktop** (自动 · 手机 · 电脑).

* `?view=mobile|desktop|auto` in the URL wins and is remembered; otherwise the stored choice; otherwise Auto.
* Auto uses the mobile composition at ≤ 760 px wide.
* Mobile on a wide screen shows the page as a 430 px column (`.m-forced`), so a desktop visitor can preview it.
* Desktop on a phone sets the viewport to 1180 px, so the full desktop layout is reachable by zooming.
* `?view=lab` opens the **phone bench** (below), not the whole course.

## Mobile composition (`:root.m`)

Single-column grids; sticky top bar with brand, phone entry and switches; the section nav and the lesson's side
table of contents are hidden (the sections stay in order and keep their anchors); 44 px minimum touch targets;
safe-area padding; films full width with the Try-it bench below the video; tables scroll inside their own box, never
the page (checked: `scrollWidth ≤ innerWidth` at 360, 390, 430 px).

## Touch-first lab

Order on a phone: board, legend, nudge pad, step buttons, step log, side panel, pseudocode, trace. The board is
560 × 470 on phones (900 × 600 on desktop) with compact labels. Tap selects a shape or a pair row; drag moves a
shape by whole DBU; when zoomed, dragging empty space pans (`touch-action: none` only on shapes and on a zoomed board,
so the page still scrolls). Every edit is also available as buttons and number inputs.

## Phone bench (`?view=lab`)

A lean page for the scanned link: top bar with "← Full course" and language; a note with the snapshot time and,
when relevant, stale or warning messages; the lab with the restored state; a reset button. It does not load the
films or Python (fast on a phone connection). A film bookmark in the state gives a link back to that moment of the
film in the mobile course. The bench state is saved locally; a new `#state=` link always replaces it.

## Continuation

"Continue on a phone" in the top bar, in the lab, and on a paused film frame opens a dialog with two QR codes:
A — the mobile course; B — the bench with this exact state (`qr-state-schema.md`). Each card has Open, Copy link,
Share (when the browser supports it) and SVG/PNG download. QR codes are drawn in the browser with the vendored
qrcode-generator (MIT); nothing is sent anywhere.
