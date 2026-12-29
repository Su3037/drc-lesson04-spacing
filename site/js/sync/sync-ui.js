// Phone-film sync, the lesson side: the panel beside the film (host) and the bar on the phone bench (phone).
// The transport is ./sync.js; everything lesson-specific comes in through small callbacks, so the LVS lesson can
// reuse this file with its own frameState() and loadState().
//
// Messages (JSON, all small):
//   host → phone  {type:'film', film, vlang, duration, title, segments:[{id,start,title}], films:[{id,label}]}
//                 {type:'tick', film, t, playing, cue}           every second while playing, on every change
//                 {type:'board', key, state, sel, cue}            when the frame's layout changes (≤ 4 per second)
//   phone → host  {type:'hello'}                                   on connect and every 8 s (presence)
//                 {type:'cmd', op:'play'|'pause'|'seek'|'film', t?, film?}
//   either        {type:'bye'}
import {connect, newRoom, roomFromHash} from './sync.js';
import {qrSvg} from '../qr.js';

const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
const ts = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export const SYNC_TEXT = {
  zh: {
    howTitle: '先看这里：手机可以当实验台用',
    howLead: '这门课在电脑上看影片，手机在旁边动手。不用装任何东西，用手机相机扫码即可。',
    steps: [
      ['扫码', '影片右边有一个“手机实验台”二维码。用手机相机对准它，点开弹出的链接。'],
      ['选一种方式', '不勾“与影片同步”时，二维码是当前这一帧的快照：手机打开同样的版图，之后两边各改各的。勾上之后，手机会跟着影片走。'],
      ['边看边做', '同步时，影片播到哪里，手机上的实验台就换成哪一帧的版图；手机上还能暂停、播放、跳到上一节或下一节。'],
      ['自己试', '在手机上拖动、改数值，就会暂停跟随，影片不受影响。点“跟随影片”就回到影片当前的画面。'],
    ],
    howNote: '同步通过公共中转服务器传递，消息在两台设备上加密，服务器只看到密文；只传影片进度和版图，不传个人信息。同步默认关闭，随时可以关掉。如果网络拦截了中转服务器，快照二维码照样能用。顶部的“手机上看”按钮另有一个二维码，用来在手机上打开整门课。',
    sideTitle: '手机实验台', sideSub: '用手机扫码，在手机上动手。', syncLabel: '与影片同步', how: '怎样使用', copy: '复制链接', copied: '已复制', open: '打开链接',
    snap: (t, cue) => `快照：本帧 ${ts(t)}${cue ? ` · ${cue}` : ''}。之后两边各改各的。`, snapNone: '快照：这一帧没有版图，手机会打开默认例子。',
    hConnecting: '正在连接同步服务…', hWaiting: '已开启同步，等待手机扫码…', hPhones: n => `已连接 ${n} 部手机，手机跟着影片走。`, hError: '连不上同步服务（网络可能拦截了）。可以关掉同步，用快照二维码。', hBlocked: '手机要求播放，但浏览器拦截了自动播放：请在电脑上点一下播放。',
    pConnecting: '正在连接同步服务…', pWaiting: '已连上同步服务，等待电脑…（电脑上要勾选“与影片同步”）', pLive: playing => `已连接电脑 · ${playing ? '正在播放' : '已暂停'}`, pError: '连不上同步服务（网络可能拦截了）。实验台仍可单独使用。', pLeft: '已停止同步，实验台保留当前状态。',
    follow: '跟随影片', paused: '你动了实验台，已暂停跟随，影片不受影响。点“跟随影片”回到影片当前画面。', noBoard: '影片这一段没有版图，实验台保留上一帧。',
    prev: '上一节', next: '下一节', play: '播放', pause: '暂停', leave: '停止同步', rejoin: '重新连接', film: '影片', seek: '影片进度',
  },
  en: {
    howTitle: 'Start here: your phone can be the lab bench',
    howLead: 'Watch the films on a computer and work with your hands on a phone beside it. Nothing to install: scan a code with the phone camera.',
    steps: [
      ['Scan', 'Beside the film there is a “Phone bench” QR code. Point the phone camera at it and open the link it shows.'],
      ['Pick a mode', 'With “Sync with the film” off, the code is a snapshot of the frame on screen: the phone opens the same layout, then each device keeps its own edits. With it on, the phone follows the film.'],
      ['Watch and do', 'While synced, the bench on the phone switches to the layout of the frame the film is showing, and the phone can pause, play and jump to the previous or next part.'],
      ['Try it yourself', 'Drag a shape or change a value on the phone and following pauses; the film carries on. Tap “Follow the film” to return to the frame on screen.'],
    ],
    howNote: 'Sync goes through public relay servers; messages are encrypted on the two devices, so the servers see only ciphertext. Only the film position and the layout are sent, nothing personal. Sync is off until you turn it on, and you can turn it off at any time. If a network blocks the relay, the snapshot code still works. The “On your phone” button at the top has another code, for opening the whole lesson on a phone.',
    sideTitle: 'Phone bench', sideSub: 'Scan with a phone and work on the phone.', syncLabel: 'Sync with the film', how: 'How it works', copy: 'Copy link', copied: 'Copied', open: 'Open link',
    snap: (t, cue) => `Snapshot of this frame, ${ts(t)}${cue ? ` · ${cue}` : ''}. Afterwards each device keeps its own edits.`, snapNone: 'Snapshot: this frame has no layout; the phone opens the default example.',
    hConnecting: 'Connecting to the sync service…', hWaiting: 'Sync is on, waiting for a phone to scan…', hPhones: n => `${n} phone${n > 1 ? 's' : ''} connected, following the film.`, hError: 'Cannot reach the sync service (the network may block it). Turn sync off to use the snapshot code.', hBlocked: 'The phone asked to play, but the browser blocked autoplay: press play once on the computer.',
    pConnecting: 'Connecting to the sync service…', pWaiting: 'Connected to the sync service, waiting for the computer… (tick “Sync with the film” there)', pLive: playing => `Connected to the computer · ${playing ? 'playing' : 'paused'}`, pError: 'Cannot reach the sync service (the network may block it). The bench still works on its own.', pLeft: 'Sync stopped; the bench keeps its current state.',
    follow: 'Follow the film', paused: 'You changed the bench, so following is paused; the film carries on. Tap “Follow the film” to return to the frame on screen.', noBoard: 'This part of the film has no layout; the bench keeps the last one.',
    prev: 'Previous', next: 'Next', play: 'Play', pause: 'Pause', leave: 'Stop sync', rejoin: 'Reconnect', film: 'Film', seek: 'Film position',
  },
};

/** The "how to use the phone" band at the top of the course. */
export function howtoHtml(lang) {
  const T = SYNC_TEXT[lang];
  return `<div id="howto" class="howto-band"><div class="wrap"><h2>${E(T.howTitle)}</h2><p class="howto-lead">${E(T.howLead)}</p>
    <ol class="howto-steps">${T.steps.map(([h, p], i) => `<li><span class="howto-no">${i + 1}</span><b>${E(h)}</b><p>${E(p)}</p></li>`).join('')}</ol>
    <p class="howto-note small">${E(T.howNote)}</p></div></div>`;
}

const ROOM_KEY = 'sync-room', ON_KEY = 'sync-on';
const sget = k => { try { return sessionStorage.getItem(k); } catch { return null; } };
const sset = (k, v) => { try { if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch { /* private mode */ } };

/**
 * The panel beside the film.
 * player: {video, info() → {film, vlang, duration, title, segments, films} | null, current() → {t, cue} | null,
 *          load(film, vlang), onLoaded(cb)}
 * frameState() → {state, sel, key} | null  (the lab layout of the frame on screen)
 * snapshotUrl(frame) → URL of the bench with that snapshot; benchBase() → {base, local}
 */
export function createHostPanel(el, {lang, player, frameState, snapshotUrl, benchBase, prefix = 'drc04'}) {
  const T = SYNC_TEXT[lang];
  el.classList.add('phone-side');
  el.setAttribute('aria-label', T.sideTitle);
  el.innerHTML = `<h3>${E(T.sideTitle)}</h3><p class="small muted">${E(T.sideSub)}</p>
    <label class="sync-switch"><input type="checkbox" data-k="sync"> <span>${E(T.syncLabel)}</span></label>
    <div class="phone-qr" data-k="qr"></div><p class="small phone-status" data-k="status" aria-live="polite"></p>
    <p class="small phone-links"><a href="" data-k="open" target="_blank" rel="noopener">${E(T.open)}</a> · <button type="button" class="link" data-k="copy">${E(T.copy)}</button> · <a href="#howto">${E(T.how)}</a></p>`;
  const $ = k => el.querySelector(`[data-k="${k}"]`);
  const video = player.video;
  const done = new Set();
  let ch = null, room = null, url = '', lastQr = '', phones = new Map(), boardKey = null, boardTimer = 0, tickTimer = 0, beat = 0, blocked = false;
  const setQr = u => { url = u; $('open').href = u; if (u !== lastQr) { lastQr = u; $('qr').innerHTML = qrSvg(u, {ecc: 'L', size: 220, title: T.sideTitle}); } };
  const status = html => { $('status').textContent = html; };
  function refreshSnapshot() {
    if (ch) return;
    const fr = frameState(), c = player.current();
    setQr(snapshotUrl(fr, c));
    status(fr ? T.snap(c?.t ?? 0, c?.cue) : T.snapNone);
  }
  const alive = () => { const now = Date.now(); for (const [k, v] of phones) if (now - v > 20000) phones.delete(k); return phones.size; };
  function showStatus() {
    if (!ch) return refreshSnapshot();
    const s = ch.status;
    status(blocked ? T.hBlocked : s === 'open' ? (alive() ? T.hPhones(alive()) : T.hWaiting) : s === 'error' || s === 'closed' ? T.hError : T.hConnecting);
    el.dataset.sync = s; el.dataset.phones = String(alive());
  }
  const filmMsg = () => { const i = player.info(); return i ? {type: 'film', ...i} : null; };
  const tickMsg = () => { const i = player.info(), c = player.current(); return i && c ? {type: 'tick', film: i.film, t: c.t, playing: !video.paused, cue: c.cue, bk: boardKey} : null; };
  const send = m => { if (ch && m) ch.send(m); };
  function sendBoard(force = false) {
    const fr = frameState();
    const key = fr ? hash(fr.key) : 'none';
    if (!force && key === boardKey) return;
    boardKey = key;
    send({type: 'board', key, state: fr?.state ?? null, sel: fr?.sel ?? null, cue: player.current()?.cue ?? null});
  }
  // layout changes are sent at most four times a second; the clock every second while playing
  const boardSoon = () => { if (!boardTimer) boardTimer = setTimeout(() => { boardTimer = 0; sendBoard(); }, 250); };
  function onVideo(ev) {
    if (!ch) { if (ev.type !== 'timeupdate' || video.paused) refreshSnapshot(); return; }
    if (ev.type === 'play') blocked = false;
    if (ev.type !== 'timeupdate') send(tickMsg());
    boardSoon(); showStatus();
  }
  ['play', 'pause', 'seeked', 'timeupdate', 'loadedmetadata'].forEach(t => video.addEventListener(t, onVideo));
  player.onLoaded(() => { if (ch) { send(filmMsg()); send(tickMsg()); sendBoard(true); } else refreshSnapshot(); });
  async function command(m) {
    if (m.op === 'play') { try { await video.play(); blocked = false; } catch { blocked = true; showStatus(); } }
    else if (m.op === 'pause') video.pause();
    // to the first whole frame at or after t, so a part's start shows that part (30 fps films)
    else if (m.op === 'seek' && Number.isFinite(m.t)) { video.currentTime = Math.ceil(Math.max(0, Math.min(m.t, (player.info()?.duration ?? 0) - 0.05)) * 30 - 1e-6) / 30 + 0.001; }
    else if (m.op === 'film' && typeof m.film === 'string' && player.info()?.films.some(f => f.id === m.film)) { video.pause(); await player.load(m.film, player.info().vlang); }
    send(tickMsg());
  }
  function start() {
    room = sget(`${prefix}-${ROOM_KEY}`) || newRoom();
    sset(`${prefix}-${ROOM_KEY}`, room); sset(`${prefix}-${ON_KEY}`, '1');
    const {base} = benchBase();
    setQr(`${base}?view=lab&lang=${lang}#room=${room}`);
    ch = connect(room, 'host');
    ch.onStatus(() => { if (ch?.status === 'open') { send(filmMsg()); send(tickMsg()); sendBoard(true); } showStatus(); });
    ch.onMessage((m, {from}) => {
      if (!m || typeof m !== 'object') return;
      if (m.type === 'hello') { const fresh = !phones.has(from); phones.set(from, Date.now()); if (fresh || m.full) { send(filmMsg()); send(tickMsg()); sendBoard(true); } }
      else if (m.type === 'bye') phones.delete(from);
      else if (m.type === 'cmd') { phones.set(from, Date.now()); if (m.id && done.has(m.id)) return; if (m.id) { done.add(m.id); if (done.size > 200) done.delete(done.values().next().value); } command(m); }
      showStatus();
    });
    clearInterval(beat);
    beat = setInterval(() => { send(tickMsg()); showStatus(); }, 4000);
    clearInterval(tickTimer);
    tickTimer = setInterval(() => { if (!video.paused) send(tickMsg()); }, 1000);
    el.classList.add('on');
  }
  function stop() {
    if (ch) { ch.send({type: 'bye'}); ch.close(); }
    ch = null; phones.clear(); boardKey = null; clearInterval(beat); clearInterval(tickTimer);
    sset(`${prefix}-${ON_KEY}`, null);
    el.classList.remove('on'); delete el.dataset.sync; delete el.dataset.phones;
    lastQr = ''; refreshSnapshot();
  }
  $('sync').addEventListener('change', e => (e.target.checked ? start() : stop()));
  $('copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText(url); $('copy').textContent = T.copied; setTimeout(() => { $('copy').textContent = T.copy; }, 1500); } catch { /* the link is also under Open */ } });
  if (sget(`${prefix}-${ON_KEY}`) === '1') { $('sync').checked = true; start(); } else refreshSnapshot();
  return {get url() { return url; }, get room() { return room; }, get syncing() { return Boolean(ch); }, phones: () => alive(), status: () => ch?.status ?? 'off', start: () => { $('sync').checked = true; start(); }, stop: () => { $('sync').checked = false; stop(); }};
}

/**
 * The sync bar on the phone bench. Returns null when the page was not opened from a sync link.
 * loadState(state, sel) puts a layout in the bench; labRoot is watched for the learner's own edits.
 */
export function createPhoneSync(el, {lang, loadState, labRoot, room = roomFromHash()}) {
  if (!room) return null;
  const T = SYNC_TEXT[lang];
  el.classList.add('sync-bar');
  el.innerHTML = `<div class="sync-top"><span class="sync-dot" data-k="dot"></span><span class="sync-st" data-k="st" aria-live="polite">${E(T.pConnecting)}</span></div>
    <div class="sync-film"><select data-k="films" aria-label="${E(T.film)}"></select><span class="sync-cue" data-k="cue"></span></div>
    <div class="sync-seek"><input type="range" data-k="seek" min="0" max="1" step="0.1" value="0" aria-label="${E(T.seek)}"><span class="sync-time" data-k="time">0:00</span></div>
    <div class="sync-ctrl"><button type="button" class="btn" data-op="prev">‹ ${E(T.prev)}</button><button type="button" class="btn primary" data-op="toggle">▶ ${E(T.play)}</button><button type="button" class="btn" data-op="next">${E(T.next)} ›</button></div>
    <div class="sync-row"><label class="sync-switch"><input type="checkbox" data-k="follow" checked> <span>${E(T.follow)}</span></label><button type="button" class="btn small" data-op="leave">${E(T.leave)}</button></div>
    <p class="small sync-note" data-k="note" aria-live="polite"></p>`;
  const $ = k => el.querySelector(`[data-k="${k}"]`);
  let asked = 0, ch = null, film = null, tick = null, tickAt = 0, hostAt = 0, board = null, applying = false, seeking = false, hello = 0, raf = 0, left = false;
  const following = () => $('follow').checked;
  const note = s => { $('note').textContent = s || ''; };
  const now = () => (tick ? (tick.playing ? Math.min(tick.t + (Date.now() - tickAt) / 1000, film?.duration ?? Infinity) : tick.t) : 0);
  function apply() {
    if (!board || !following()) return;
    if (!board.state) { note(T.noBoard); return; }
    applying = true;
    try { loadState(board.state, board.sel); } finally { applying = false; }
    note('');
  }
  function paint() {
    const hostOk = Date.now() - hostAt < 12000;
    const s = left ? 'left' : !ch ? 'connecting' : ch.status === 'open' ? (hostOk ? 'live' : 'waiting') : ch.status === 'error' || ch.status === 'closed' ? 'error' : 'connecting';
    el.dataset.state = s;
    $('st').textContent = s === 'live' ? T.pLive(Boolean(tick?.playing)) : s === 'waiting' ? T.pWaiting : s === 'error' ? T.pError : s === 'left' ? T.pLeft : T.pConnecting;
    const t = now();
    if (!seeking) $('seek').value = String(t);
    $('time').textContent = `${ts(t)} / ${ts(film?.duration ?? 0)}`;
    const seg = film ? [...film.segments].reverse().find(x => x.start <= t + 0.01) : null;
    $('cue').textContent = seg?.title ?? '';
    el.querySelector('[data-op="toggle"]').innerHTML = tick?.playing ? `${E(T.pause)}` : `▶ ${E(T.play)}`;
    el.querySelectorAll('.sync-ctrl button, [data-k="seek"], [data-k="films"]').forEach(b => { b.disabled = s !== 'live'; });
    el.querySelector('[data-op="leave"]').textContent = left ? T.rejoin : T.leave;
  }
  const loop = () => { paint(); raf = tick?.playing ? requestAnimationFrame(loop) : 0; };
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
  function onMessage(m) {
    if (!m || typeof m !== 'object') return;
    hostAt = Date.now();
    if (m.type === 'film' && Array.isArray(m.segments)) {
      film = m;
      $('films').innerHTML = (m.films ?? []).map(f => `<option value="${E(f.id)}"${f.id === m.film ? ' selected' : ''}>${E(f.label)}</option>`).join('');
      $('seek').max = String(m.duration ?? 1);
    } else if (m.type === 'tick' && Number.isFinite(m.t)) {
      tick = m; tickAt = Date.now();
      // messages can be lost on public brokers: a heartbeat naming another layout asks for it again
      if (m.bk && m.bk !== board?.key && Date.now() - asked > 1500) { asked = Date.now(); ch?.send({type: 'hello', full: true}); }
      if (!film || film.film !== m.film) { if (Date.now() - asked > 1500) { asked = Date.now(); ch?.send({type: 'hello', full: true}); } }
    }
    else if (m.type === 'board') { board = m; apply(); }
    else if (m.type === 'bye') hostAt = 0;
    paint(); kick();
  }
  function join() {
    left = false;
    ch = connect(room, 'phone');
    ch.onStatus(s => { if (s === 'open') ch.send({type: 'hello', full: true}); paint(); });
    ch.onMessage(onMessage);
    clearInterval(hello);
    hello = setInterval(() => { ch?.send({type: 'hello'}); paint(); }, 8000);
    const early = setInterval(() => { if (!ch || film) clearInterval(early); else if (ch.status === 'open') ch.send({type: 'hello', full: true}); }, 2000);
    paint();
  }
  function leave() { if (ch) { ch.send({type: 'bye'}); ch.close(); } ch = null; left = true; clearInterval(hello); tick = tick && {...tick, playing: false}; paint(); }
  // public brokers deliver at QoS 0: each command goes out twice with an id, and the host runs each id once
  const cmd = m => { if (!ch) return; const id = Math.random().toString(36).slice(2, 10), msg = {type: 'cmd', id, ...m}; ch.send(msg); setTimeout(() => ch?.send(msg), 300); };
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-op]'); if (!b) return;
    const op = b.dataset.op, t = now();
    if (op === 'leave') { if (left) join(); else leave(); return; }
    if (!film) return;
    if (op === 'toggle') { cmd({op: tick?.playing ? 'pause' : 'play'}); if (!following()) { $('follow').checked = true; apply(); } }
    const segs = film.segments;
    const i = segs.findLastIndex ? segs.findLastIndex(x => x.start <= t + 0.01) : segs.length - 1 - [...segs].reverse().findIndex(x => x.start <= t + 0.01);
    if (op === 'prev') { const j = t - (segs[i]?.start ?? 0) > 2 ? i : Math.max(0, i - 1); cmd({op: 'seek', t: segs[j].start}); }
    if (op === 'next' && i + 1 < segs.length) cmd({op: 'seek', t: segs[i + 1].start});
    if (op === 'prev' || op === 'next') { $('follow').checked = true; note(''); }
  });
  $('seek').addEventListener('input', () => { seeking = true; $('time').textContent = `${ts(Number($('seek').value))} / ${ts(film?.duration ?? 0)}`; });
  $('seek').addEventListener('change', () => { seeking = false; cmd({op: 'seek', t: Number($('seek').value)}); $('follow').checked = true; });
  $('films').addEventListener('change', e => { cmd({op: 'film', film: e.target.value}); $('follow').checked = true; });
  $('follow').addEventListener('change', () => { if (following()) { apply(); ch?.send({type: 'hello', full: true}); } else note(T.paused); });
  // the learner's own touch on the bench pauses following (the film is not affected)
  const own = () => { if (!applying && following() && ch) { $('follow').checked = false; note(T.paused); } };
  ['pointerdown', 'keydown', 'input'].forEach(ev => labRoot.addEventListener(ev, own, true));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && ch) ch.send({type: 'hello', full: true}); });
  addEventListener('pagehide', () => { ch?.send({type: 'bye'}); });
  join();
  return {room, get status() { return el.dataset.state; }, following, film: () => film, tick: () => tick && {...tick, now: now()}, leave, join};
}
