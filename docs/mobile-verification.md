# Mobile verification

What was checked for the phone view, the phone bench and the QR continuation, and how. PASS means an automated
check ran and passed (`tests/browser.mjs`, raw report in `build/browser-report.json`); NOT TESTED means it could not
be checked from the cloud environment.

| Check | Method | Result |
|---|---|---|
| Course link (QR A) opens the mobile composition at 360, 390, 430 px | Playwright, `isMobile`, touch, DPR 2; `.m` class; `scrollWidth ≤ innerWidth` | PASS |
| No horizontal page overflow at 390 px (Auto view) and on the desktop widths 1024, 1440 | Playwright | PASS |
| QR A decodes to exactly `https://su3037.github.io/drc-lesson04-spacing/?view=mobile&lang=zh#films` | the dialog's SVG rasterised in the page, decoded with jsQR 1.4.0, compared with the shown URL | PASS |
| QR B decodes to exactly the shown bench URL, public base, `#state=1.` | same | PASS |
| No QR ever encodes localhost, loopback or LAN addresses | assertion on the decoded text; `shareableBase` rules; local preview falls back to the public address with a notice | PASS |
| Bench link opened in a fresh context (no storage) restores shapes and rules and recomputes the same violations (B–C after "B right 1") | Playwright, new context per width | PASS (360, 390, 430) |
| Touch targets on the bench ≥ 40 px (nudge buttons) | bounding box | PASS |
| Damaged state (`#state=1.bm90LWpzb24`) is refused with a message | Playwright | PASS |
| Oversized state (> 1024 characters) is refused as "too long" | Playwright | PASS |
| Bench card marked stale after the lab changes | `shareApi.isStale()` | PASS |
| State size: hand 241, `tiny_drc` 320, `big` 518 characters (cap 1024); larger states fall back to a scene link | `encodeState` in Node | PASS |
| Opening a new `#state=` link in an already open tab revalidates it (reload on `hashchange`) | code review; covered by the damaged-state test path | PASS (indirect) |
| Scanning the printed/on-screen QR codes with a real phone camera (iOS / Android) | needs a physical device | **NOT TESTED** |
| Phone sync with two browsers (computer 1440 px + phone 390 px touch): room QR decodes, phone follows and controls the film, editing pauses following, wrong key never connects | `tests/browser-sync.mjs` (local test broker; after deploy, against the live site and the public brokers) | **PASS** 11 / 11 |
| Phone sync between a real phone on a mobile network and a real computer | needs a physical device | **NOT TESTED** |
| Real-device touch dragging, safe-area insets, Share sheet | needs a physical device | **NOT TESTED** |
| Live deployment (QR targets resolve over the internet) | `tests/browser.mjs --base https://su3037.github.io/drc-lesson04-spacing/` after deployment | see `verification.md` |
