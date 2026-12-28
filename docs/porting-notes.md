# Porting notes · reusing the phone view and QR continuation in another lesson

The phone view, bench and QR continuation are written against a small lab interface, so another lesson built on
the same shell can adopt them.

1. Copy `site/css/mobile.css`, `site/js/qr.js`, `site/js/qrstate.js` and `site/js/vendor/qrcode-generator/`
   (keep its `LICENSE`).
2. In `qrstate.js` change `CANONICAL`, `MODEL` (e.g. `"lvs06-binding/1"`), `FILMS`, and rewrite `pack` /
   `decodeState` / `digest` for the lesson's own state. Keep the rules: versioned prefix, ≤ 1024 characters,
   validate every field with the lesson's own validators, recompute on the receiver, mark stale on digest mismatch,
   fall back to a scene link when too large, never a local base URL.
3. The lab must expose `getState()`, `loadState(state, {banner})`, `result()`, and an `onChange` callback (for the
   stale marker). The player needs `onPhone(handoff, {film, cue, t})`.
4. In `app.js`, keep the view handling block (Auto/Mobile/Desktop, `.m`, `.m-forced`, `.bench`) and `mainBench`.
   Replace the text keys `view.*`, `bench.*` and the QR texts in `qr.js` (`QT`).
5. Tests to carry over: jsQR decode of the exact URLs, fresh-context restore at 360/390/430 px, damaged and oversized
   links, stale marking (`tests/browser.mjs`).
6. Real-device scanning cannot be automated in the cloud; record it as NOT TESTED until someone scans with a phone
   (`docs/mobile-verification.md`).
