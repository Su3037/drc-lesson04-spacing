// QR codes drawn on this device with the vendored qrcode-generator (MIT, see vendor/qrcode-generator/LICENSE).
// Two cards: A opens the mobile course, B opens the phone bench with the current lab state.
import qrcode from './vendor/qrcode-generator/qrcode.mjs';
import {escapeText as E} from './board.js';
import {shareBase, courseUrl, benchUrl} from './qrstate.js';

/** Modules of a QR code for text (byte mode, UTF-8). */
export function qrMatrix(text, ecc = 'M') {
  const q = qrcode(0, ecc);
  q.addData(unescape(encodeURIComponent(text)), 'Byte');
  q.make();
  const n = q.getModuleCount();
  const rows = [];
  for (let r = 0; r < n; r++) { const row = []; for (let c = 0; c < n; c++) row.push(q.isDark(r, c)); rows.push(row); }
  return {n, rows};
}
/** Crisp SVG (one path, 4-module quiet zone, black on white for every scanner). */
export function qrSvg(text, {ecc = 'M', size = 280, title = ''} = {}) {
  const {n, rows} = qrMatrix(text, ecc);
  const q = 4, N = n + 2 * q;
  let d = '';
  rows.forEach((row, r) => { let c = 0; while (c < n) { if (!row[c]) { c++; continue; } let e = c; while (e < n && row[e]) e++; d += `M${c + q} ${r + q}h${e - c}v1h${c - e}z`; c = e; } });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${N} ${N}" width="${size}" height="${size}" shape-rendering="crispEdges" role="img" aria-label="${E(title)}"><rect width="${N}" height="${N}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
/** PNG data URL at an integer scale (for download and for the automated decode check). */
export function qrPng(text, {ecc = 'M', scale = 8} = {}) {
  const {n, rows} = qrMatrix(text, ecc);
  const q = 4, N = (n + 2 * q) * scale;
  const cv = document.createElement('canvas'); cv.width = N; cv.height = N;
  const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, N, N); g.fillStyle = '#000';
  rows.forEach((row, r) => row.forEach((on, c) => { if (on) g.fillRect((c + q) * scale, (r + q) * scale, scale, scale); }));
  return cv.toDataURL('image/png');
}

const QT = {
  zh: {title: '在手机上继续', close: '关闭', a: 'A · 手机版课程', aSub: '打开影片和整门课的手机版。', b: 'B · 手机实验台', bSub: '带着现在的实验台状态打开：同样的形状、规则和检查步骤。手机会自己重新计算。',
    open: '打开', copy: '复制链接', share: '分享', svg: '下载 SVG', png: '下载 PNG', copied: '已复制。', copyFail: '复制失败，请手动选中链接。', local: '你现在开的是本地预览；二维码用的是公开网址，不会带出本地地址。',
    fallback: n => `状态有 ${n} 个字符，超过二维码的 1 KB 上限：链接只带场景名。完整状态请用实验台的“导出 JSON”。`, size: n => `状态 ${n} 个字符（上限 1024）`, note: '二维码在本机生成；链接里只有形状、规则和步骤，没有任何个人信息。这是一个快照：之后两边各改各的，不会同步。', made: t => `快照生成于 ${t}`, stale: '实验台已经改了：这个二维码还是旧的快照。', refresh: '用现在的状态刷新', film: (f, c) => `附带影片书签：${f} · ${c}`},
  en: {title: 'Continue on your phone', close: 'Close', a: 'A · Mobile course', aSub: 'Opens the films and the whole lesson in the mobile view.', b: 'B · Phone bench', bSub: 'Opens the lab with its current state: the same shapes, rules and check step. The phone recomputes everything itself.',
    open: 'Open', copy: 'Copy link', share: 'Share', svg: 'Download SVG', png: 'Download PNG', copied: 'Copied.', copyFail: 'Copy failed; select the link by hand.', local: 'This is a local preview; the QR codes use the public address and never carry a local one.',
    fallback: n => `The state is ${n} characters, over the 1 KB QR limit: the link carries only the scene name. Use Export JSON in the lab for the full state.`, size: n => `state ${n} characters (limit 1024)`, note: 'QR codes are made on this device; a link holds only shapes, rules and the step, no personal data. It is a snapshot: afterwards each device keeps its own edits; nothing syncs.', made: t => `Snapshot made at ${t}`, stale: 'The lab has changed since: this QR code is an old snapshot.', refresh: 'Refresh with the current state', film: (f, c) => `Includes a film bookmark: ${f} · ${c}`},
};

export function createShare({lang = 'zh', getLab = () => null}) {
  const T = QT[lang];
  const dlg = document.createElement('dialog');
  dlg.className = 'qr-dialog';
  dlg.setAttribute('aria-labelledby', 'qr-title');
  document.body.appendChild(dlg);
  const download = (href, name) => { const a = document.createElement('a'); a.href = href; a.download = name; a.click(); };
  function card(key, title, sub, url, ecc, extra = '') {
    return `<article class="qr-card" data-qr="${key}"><h3>${E(title)}</h3><p class="small">${E(sub)}</p>
      <div class="qr-img">${qrSvg(url, {ecc, title})}</div>${extra}
      <p class="qr-url"><code data-url>${E(url)}</code></p>
      <div class="lab-row"><a class="btn small" href="${E(url)}" data-open>${E(T.open)}</a><button type="button" class="btn small" data-copy>${E(T.copy)}</button>${navigator.share ? `<button type="button" class="btn small" data-share>${E(T.share)}</button>` : ''}
      <button type="button" class="btn small" data-svg>${E(T.svg)}</button><button type="button" class="btn small" data-png>${E(T.png)}</button></div><p class="small" data-msg aria-live="polite"></p></article>`;
  }
  const urls = {};
  let snapKey = null, lastOpts = {};
  function open(focus = 'bench', {film = null, state = null, sel = null} = {}) {
    lastOpts = {film, state, sel};
    const {base, local} = shareBase();
    urls.course = courseUrl(lang, base);
    const lab = getLab();
    const now = new Date();
    const src = state ?? lab?.getState() ?? null;
    const b = src ? benchUrl(src, lang, {sel: state ? sel : lab.selection().shape, base, film, ts: Math.floor(now.getTime() / 1000)}) : null;
    snapKey = lab && !state ? JSON.stringify(lab.getState()) : null;
    urls.bench = b?.url ?? null;
    const made = now.toLocaleString(lang === 'zh' ? 'zh-CN' : 'en-GB', {hour: '2-digit', minute: '2-digit', second: '2-digit', day: 'numeric', month: 'short'});
    dlg.innerHTML = `<div class="qr-head"><h2 id="qr-title">${E(T.title)}</h2><button type="button" class="btn small" data-close>${E(T.close)}</button></div>
      ${local ? `<p class="callout small">${E(T.local)}</p>` : ''}
      <div class="qr-grid">${card('course', T.a, T.aSub, urls.course, 'M')}${b ? card('bench', T.b, T.bSub, b.url, 'L', `<p class="small ${b.fallback ? 'bad' : 'muted'}">${E(b.fallback ? T.fallback(b.chars) : T.size(b.chars))} · ${E(T.made(made))}${film ? ` · ${E(T.film(film.film, film.cue))}` : ''}</p><p class="qr-stale bad small" data-stale hidden>${E(T.stale)} <button type="button" class="btn small" data-refresh>${E(T.refresh)}</button></p>`) : ''}</div>
      <p class="small muted">${E(T.note)}</p>`;
    if (!dlg.open) (dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', ''));
    dlg.querySelector(`[data-qr="${focus}"] [data-copy]`)?.focus();
    return {...urls};
  }
  dlg.addEventListener('click', async ev => {
    if (ev.target === dlg || ev.target.closest('[data-close]')) { dlg.close?.(); dlg.removeAttribute('open'); return; }
    if (ev.target.closest('[data-refresh]')) { open('bench', {film: lastOpts.film}); return; }
    const c = ev.target.closest('[data-qr]'); if (!c) return;
    const url = urls[c.dataset.qr], msg = c.querySelector('[data-msg]');
    if (ev.target.closest('[data-copy]')) { try { await navigator.clipboard.writeText(url); msg.textContent = T.copied; } catch { msg.textContent = T.copyFail; } }
    if (ev.target.closest('[data-share]')) { try { await navigator.share({url}); } catch { /* cancelled */ } }
    if (ev.target.closest('[data-svg]')) download(URL.createObjectURL(new Blob([qrSvg(url, {ecc: c.dataset.qr === 'bench' ? 'L' : 'M', size: 600})], {type: 'image/svg+xml'})), `drc04-${c.dataset.qr}-qr.svg`);
    if (ev.target.closest('[data-png]')) download(qrPng(url, {ecc: c.dataset.qr === 'bench' ? 'L' : 'M'}), `drc04-${c.dataset.qr}-qr.png`);
  });
  /** Called after every lab change: an open bench card whose snapshot no longer matches the lab is marked stale. */
  function labChanged() {
    const lab = getLab();
    if (!dlg.open || !lab || snapKey === null) return;
    const el = dlg.querySelector('[data-stale]');
    if (el) el.hidden = JSON.stringify(lab.getState()) === snapKey;
  }
  return {open, labChanged, urls: () => ({...urls}), isStale: () => Boolean(dlg.querySelector('[data-stale]') && !dlg.querySelector('[data-stale]').hidden), dialog: dlg};
}
