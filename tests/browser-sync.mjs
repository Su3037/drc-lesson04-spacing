// Phone ↔ film sync, end to end with two browsers (a 1440 px computer and a 390 px phone).
//   node tests/browser-sync.mjs                    local site + local test broker (tests/helpers/mini-broker.mjs)
//   node tests/browser-sync.mjs --base <url>       a deployed site + the real public brokers
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdirSync, writeFileSync} from 'node:fs';
import {startServer} from '../scripts/serve.mjs';
import {startBroker} from './helpers/mini-broker.mjs';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const jsQR = require('jsqr');

const CANON = 'https://su3037.github.io/drc-lesson04-spacing/';
const bi = process.argv.indexOf('--base');
const live = bi > 0;
const srv = live ? {url: process.argv[bi + 1], close: async () => {}} : await startServer({prefix: '/drc-lesson04-spacing/'});
const broker = live ? null : await startBroker();
const browser = await chromium.launch({args: ['--autoplay-policy=no-user-gesture-required']});
const results = [];
const check = async (name, fn) => { try { await fn(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, e.message]); } };
const init = `window.DRC_SHARE_BASE = ${JSON.stringify(CANON)};${broker ? ` window.DRC_SYNC_BROKERS = [${JSON.stringify(broker.url)}];` : ''}`;
const ready = p => p.waitForFunction(() => window.appReady || window.appError, null, {timeout: 60000});
async function readQr(page, sel) {
  const px = await page.evaluate(async sel => {
    const xml = new XMLSerializer().serializeToString(document.querySelector(sel));
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml); await img.decode();
    const c = document.createElement('canvas'); c.width = c.height = 600; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, 600, 600); g.drawImage(img, 0, 0, 600, 600);
    return Array.from(g.getImageData(0, 0, 600, 600).data);
  }, sel);
  return jsQR(Uint8ClampedArray.from(px), 600, 600)?.data ?? null;
}
const pcState = p => p.evaluate(() => { const g = window.labApi.getState(); return JSON.stringify([g.shapes, g.deck, g.step]); });

try {
  const pc = await browser.newContext({viewport: {width: 1440, height: 900}}); await pc.addInitScript(init);
  const ph = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true}); await ph.addInitScript(init);
  const host = await pc.newPage(), errors = [];
  host.on('pageerror', e => errors.push(`host: ${e}`));
  await host.goto(`${srv.url}?lang=zh#films`); await ready(host);

  await check('how-to band: at the top of the course, before section 01, four steps (zh and en)', async () => {
    assert.deepEqual(await host.evaluate(() => { const h = document.querySelector('#howto'); return [Boolean(h), h.compareDocumentPosition(document.querySelector('#goals')) & 4, h.querySelectorAll('.howto-steps li').length]; }), [true, 4, 4]);
    const en = await pc.newPage(); await en.goto(`${srv.url}?lang=en`); await ready(en);
    assert.match(await en.textContent('#howto'), /Sync with the film/);
    await en.close();
  });

  await check('beside the film: sync off by default, the QR is a snapshot of the frame on the public address', async () => {
    assert.equal(await host.evaluate(() => window.phoneHost.syncing), false);
    await host.evaluate(() => { window.filmPlayer.video.currentTime = 50; });
    await host.waitForTimeout(600);
    const url = await readQr(host, '.phone-side .phone-qr svg');
    assert.ok(url?.startsWith(`${CANON}?view=lab&lang=zh#state=1.`), url);
    assert.equal(url, await host.getAttribute('.phone-side [data-k="open"]', 'href'));
  });

  let room = null;
  await check('sync on: the QR switches to a room link (public address, 45-character room), status reaches the service', async () => {
    await host.check('.phone-side [data-k="sync"]');
    const url = await readQr(host, '.phone-side .phone-qr svg');
    const m = /^https:\/\/su3037\.github\.io\/drc-lesson04-spacing\/\?view=lab&lang=zh#room=([A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{22})$/.exec(url ?? '');
    assert.ok(m, url); room = m[1];
    await host.waitForFunction(() => window.phoneHost.status() === 'open', null, {timeout: 20000});
    assert.match(await host.textContent('.phone-side [data-k="status"]'), /等待手机/);
  });

  const phone = await ph.newPage();
  phone.on('pageerror', e => errors.push(`phone: ${e}`));
  await check('phone opens the room link: connected to the computer, the computer counts one phone', async () => {
    await phone.goto(`${srv.url}?view=lab&lang=zh#room=${room}`); await ready(phone);
    await phone.waitForFunction(() => window.phoneSync.status === 'live', null, {timeout: 20000});
    await host.waitForFunction(() => window.phoneHost.phones() === 1, null, {timeout: 10000});
    assert.match(await host.textContent('.phone-side [data-k="status"]'), /已连接 1 部手机/);
  });

  // seek the computer to the first frame at or after t0 that has a layout
  const seekToBoard = async t0 => { for (let t = t0; t < t0 + 120; t += 2) { await host.evaluate(t => new Promise(r => { const v = window.filmPlayer.video; v.addEventListener('seeked', r, {once: true}); v.currentTime = t; }), t); if (await host.evaluate(() => window.__frameKey())) return t; } throw new Error('no layout found'); };
  const frameOnHost = () => host.evaluate(() => { const c = window.filmPlayer.current(); return {t: c.t, cue: c.state.cueId}; });
  await check('the computer seeks: the phone shows the same time and cue, and the bench shows that frame\'s layout', async () => {
    await seekToBoard(95);
    const {t} = await frameOnHost();
    await phone.waitForFunction(t => Math.abs((window.phoneSync.tick()?.t ?? -1) - t) < 0.05, t, {timeout: 10000});
    const want = await host.evaluate(() => window.__frameKey());
    await phone.waitForFunction(w => { const g = window.labApi.getState(); return JSON.stringify([g.shapes, g.deck, g.step]) === w; }, want, {timeout: 10000});
  });

  await check('the phone controls the film: next part, previous part, play and pause', async () => {
    const segs = await host.evaluate(() => window.filmPlayer.info().segments.map(s => s.start));
    const t0 = (await frameOnHost()).t, i = segs.findLastIndex(s => s <= t0 + 0.01);
    await phone.click('[data-op="next"]');
    await host.waitForFunction(s => Math.abs(window.filmPlayer.video.currentTime - s) < 0.05, segs[i + 1], {timeout: 10000});
    const ids = await host.evaluate(() => window.filmPlayer.info().segments.map(s => s.id));
    assert.equal(await host.evaluate(() => window.filmPlayer.current().state.cueId), ids[i + 1], 'next lands inside the next part, not on the last frame of this one');
    await phone.waitForTimeout(300);
    await phone.click('[data-op="prev"]');
    await host.waitForFunction(s => Math.abs(window.filmPlayer.video.currentTime - s) < 0.05, segs[i], {timeout: 10000});
    await host.evaluate(() => window.filmPlayer.checkpoints?.setEnabled?.(false));
    await phone.click('[data-op="toggle"]');
    await host.waitForFunction(() => !window.filmPlayer.video.paused, null, {timeout: 10000});
    await phone.waitForFunction(() => window.phoneSync.tick()?.playing === true, null, {timeout: 10000});
    await phone.click('[data-op="toggle"]');
    await host.waitForFunction(() => window.filmPlayer.video.paused, null, {timeout: 10000});
  });

  await check('editing on the phone pauses following (the film is unaffected); Follow returns to the film\'s frame', async () => {
    await phone.evaluate(() => { window.labApi.selectShape('B'); });
    await phone.locator('#lab [data-k="board"], #lab svg').first().dispatchEvent('pointerdown');
    assert.equal(await phone.evaluate(() => window.phoneSync.following()), false);
    assert.match(await phone.textContent('.sync-note'), /暂停跟随/);
    await phone.evaluate(() => window.labApi.moveShape('B', 3, 0));
    const mine = await pcState(phone);
    await host.evaluate(() => { window.filmPlayer.video.currentTime = 30; });
    await phone.waitForFunction(() => Math.abs((window.phoneSync.tick()?.t ?? 0) - 30) < 0.1, null, {timeout: 10000});
    await phone.waitForTimeout(600);
    assert.equal(await pcState(phone), mine, 'the bench keeps the learner\'s edit');
    await phone.check('[data-k="follow"]');
    const want = await host.evaluate(() => window.__frameKey());
    await phone.waitForFunction(w => { const g = window.labApi.getState(); return JSON.stringify([g.shapes, g.deck, g.step]) === w; }, want, {timeout: 10000});
  });

  await check('the phone switches films from its film menu', async () => {
    await phone.selectOption('[data-k="films"]', 'advanced');
    await host.waitForFunction(() => window.filmPlayer.info().film === 'advanced', null, {timeout: 10000});
    await phone.waitForFunction(() => window.phoneSync.film()?.film === 'advanced', null, {timeout: 10000});
  });

  await check('a link with the right room but a wrong key never connects to the computer', async () => {
    const spy = await ph.newPage();
    const bad = `${room.split('.')[0]}.${'A'.repeat(22)}`;
    await spy.goto(`${srv.url}?view=lab&lang=en#room=${bad}`); await ready(spy);
    await spy.waitForTimeout(3000);
    assert.notEqual(await spy.evaluate(() => window.phoneSync.status), 'live');
    assert.equal(await host.evaluate(() => window.phoneHost.phones()), 1);
    await spy.close();
  });

  await check('sync off on the computer: the phone falls back to waiting, the QR is a snapshot again', async () => {
    await seekToBoard(40);
    await host.uncheck('.phone-side [data-k="sync"]');
    await phone.waitForFunction(() => window.phoneSync.status === 'waiting', null, {timeout: 20000});
    assert.match(await readQr(host, '.phone-side .phone-qr svg') ?? '', /#state=1\./);
  });

  await check('no errors on either page', async () => { assert.deepEqual(errors, []); });
  await pc.close(); await ph.close();
} finally { await browser.close(); await srv.close(); await broker?.close(); }
for (const r of results) console.log(r.join('  '));
mkdirSync('build', {recursive: true});
writeFileSync('build/browser-sync-report.json', JSON.stringify({base: srv.url, brokers: live ? 'public' : 'local test broker', when: new Date().toISOString(), results: results.map(([status, name, detail]) => ({status, name, detail}))}, null, 1));
if (results.some(r => r[0] === 'FAIL')) process.exit(1);
