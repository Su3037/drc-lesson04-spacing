# QR state schema · `#state=1.…`

The phone bench link carries a snapshot of the lab in the URL fragment, so nothing is sent to a server and no personal
data is included. Code: `site/js/qrstate.js` (pack, encode, decode, validate), `site/js/qr.js` (QR drawing and the
dialog). Tests: `tests/browser.mjs` (jsQR decode of the exact URLs, fresh-context restore, damaged and oversized links).

## URL

```
https://su3037.github.io/drc-lesson04-spacing/?view=lab&lang=zh#state=1.<base64url(JSON)>
```

* Course link (QR A): `…/?view=mobile&lang=<zh|en>#films`.
* Bench link (QR B): as above. The prefix `1.` is the schema version.
* Base: the current page if it is an `https:` address that is not localhost, `.local`, a loopback, link-local or
  private LAN address; otherwise the canonical address above, and the dialog says it is a local preview. A QR code
  never points to a local address.
* Cap: the encoded state is at most **1024 characters**. If a lab state is larger, the bench link falls back to
  `…/?view=lab&lang=<lang>&scene=<scene>&fb=1` (the scene's default layout) and the dialog says so.

## Payload (JSON, version 1)

| key | type | meaning |
|---|---|---|
| `v` | `1` | schema version |
| `m` | `"drc04-spacing/1"` | model id; another value marks the link stale |
| `s` | string | scene id (unknown ids fall back to `play` with a warning) |
| `c` | `[x0, y0, x1, y1]` | view box, integers, x0 < x1, y0 < y1 |
| `r` | `[[id, layer, limit], …]` | space rules (≤ 8) |
| `h` | `[[id, layer, x0, y0, x1, y1], …]` | shapes (≤ 40) |
| `k` | integer or null | step in the trace (partial check) |
| `sel` | object or null | selected shape or pair |
| `hid` | `[layer, …]` | hidden layers |
| `d` | string | digest of the sender's result: violation count + FNV-1a hash of `rule|left|right:value` |
| `ts` | integer | sender's time (ms) of the snapshot, shown on the phone |
| `f` | `[film, cue, t]` or absent | film bookmark when sent from a paused frame |

## Receiver rules

1. Reject, with a translated message and a button to start fresh: empty, longer than the cap, no or unknown version,
   not base64url, not JSON, not an object, invalid view box, malformed shape or rule arrays, and every shape and rule
   error of `model-spec.md` (`validateShapes`, `validateDeck`). Nothing is quietly repaired.
2. Recompute the check from the shapes and rules; never trust the sender's result.
3. Compare the recomputed digest with `d`; a mismatch or a different `m` marks the snapshot **stale** (shown on the
   phone). The sender's QR dialog also marks its bench card stale as soon as the lab changes after it was drawn, with
   a refresh button.
4. Show the snapshot time; after scanning, the two devices are independent and do not sync.

Sizes measured with `encodeState`: hand example 241 characters, `tiny_drc` 320, the `big` scene 518.
