# Phone sync: the phone as a lab bench that follows the film

Beside the film there is a **Phone bench** panel with a QR code and a **Sync with the film** switch (off by default).

- **Off:** the QR code is a snapshot of the frame on screen (`?view=lab&lang=…#state=1.…`, see `qr-state-schema.md`).
  The phone opens the same layout; afterwards each device keeps its own edits.
- **On:** the QR code becomes a room link, `?view=lab&lang=…#room=<id>.<key>`. The phone bench then
  - shows the film, the part and the time, and switches the lab to the layout of the frame the film is showing;
  - can play, pause, seek, jump to the previous or next part, and change film on the computer;
  - pauses following as soon as the learner touches the bench (the film is not affected); **Follow the film** returns
    to the frame on screen.

The course opens with a "Start here" band (`#howto`, above section 01) that explains both modes in four steps.

## Channel

GitHub Pages is static, so the two devices meet on **public MQTT-over-WebSocket brokers** (no account):
`wss://broker.hivemq.com:8884/mqtt`, `wss://broker.emqx.io:8084/mqtt`, `wss://test.mosquitto.org:8081/mqtt`.
Every message goes to every reachable broker and is de-duplicated, so one broker being down, or the two devices
reaching different brokers, does not matter.

- The room id (128 random bits) names the topic `vibe-eda-lessons/sync/v1/<id>`.
- The key (another 128 random bits) is only in the URL fragment, which browsers never send to a server. Every
  message is AES-GCM encrypted with it (random 96-bit IV, the topic as additional data), so a broker, or anyone who
  subscribes to the topic, sees only ciphertext. A message that fails to decrypt is dropped, so a wrong key can
  neither read nor inject.
- Only the film position, play state, part titles and the frame's layout are sent. No personal data, no cookies.
- A link can never choose the broker. Tests set `window.DRC_SYNC_BROKERS` or `window.DRC_SYNC_TRANSPORT = 'broadcast'`
  in an init script.
- No uptime guarantee comes with free public brokers. When none answers, both sides say so, and the snapshot code
  still works. Replacing the brokers with an own relay (for example a Cloudflare Worker) only changes `sync.js`.

## Code (shared with the LVS lesson)

| File | What it does |
|---|---|
| `site/js/sync/mqtt-ws.js` | Minimal MQTT 3.1.1 over WebSocket: CONNECT, SUBSCRIBE, PUBLISH at QoS 0, pings, reconnect with back-off |
| `site/js/sync/sync.js` | `connect(room, role)` → `{send(obj), onMessage(cb), onStatus(cb), close()}`; `newRoom()`, `roomFromHash()`; encryption, de-duplication, role filter (a host never hears another host) |
| `site/js/sync/sync-ui.js` | The panel beside the film (`createHostPanel`), the bar on the phone bench (`createPhoneSync`), the how-to band (`howtoHtml`), zh/en text |

Status values: `connecting`, `open`, `closed`, `error`. Messages:

```
host → phone  {type:'film', film, vlang, duration, title, segments:[{id,start,title}], films:[{id,label}]}
              {type:'tick', film, t, playing, cue}        every second while playing, and on every change
              {type:'board', key, state, sel, cue}        when the frame's layout changes (at most 4 per second)
phone → host  {type:'hello'}                              on connect, every 2 s until the first state, then every 8 s
              {type:'cmd', id, op:'play'|'pause'|'seek'|'film', t?, film?}
either        {type:'bye'}
```

The lesson plugs in through callbacks: `frameState()` (the layout of the frame on screen), `snapshotUrl()`,
and on the phone `loadState(state, sel)`.

## Tests

- `node --test tests/sync.test.mjs`: room format, two brokers with exactly-once delivery, wrong key, one broker down,
  no broker (local test broker `tests/helpers/mini-broker.mjs`).
- `node tests/browser-sync.mjs`: a computer page and a phone page (390 px, touch) on the local test broker: how-to
  band, snapshot QR, room QR (jsQR decode), phone connects, computer seek → phone time and layout, phone next /
  previous / play / pause / film menu, editing pauses following and Follow restores it, wrong key never connects,
  sync off.
- The `pages` workflow runs `node tests/browser-sync.mjs --base <live URL>` after each deploy, which uses the real
  public brokers.
- Not tested: a real phone camera and a real phone on a mobile network.

Public brokers deliver at QoS 0, so a message can be lost. The protocol copes: each phone command is sent twice
with an id and the host runs each id once; the host's heartbeat tick carries a hash of the current layout (`bk`),
and the phone asks for a full resend (`hello` with `full: true`) when it differs, when Follow is turned back on, or
until the first state arrives.
