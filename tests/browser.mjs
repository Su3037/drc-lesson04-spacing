// End-to-end browser checks on the built site (served under the Pages subpath).
//   node tests/browser.mjs
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdirSync, writeFileSync} from 'node:fs';
import {startServer} from '../scripts/serve.mjs';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const jsQR = require('jsqr');
let qrBench = null;

const bi = process.argv.indexOf('--base');
const srv = bi > 0 ? {url: process.argv[bi + 1], close: async () => {}} : await startServer({prefix: '/drc-lesson04-spacing/'});
const browser = await chromium.launch();
const results = [];
const check = async (name, fn) => { try { await fn(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, e.message]); } };
try {
  for (const [lang, width] of [['zh', 1440], ['en', 1024], ['zh', 390]]) {
    const page = await browser.newPage({viewport: {width, height: 900}});
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('response', r => { if (r.status() >= 400 && !/\.mp4$/.test(r.url())) errors.push(`HTTP ${r.status()} ${r.url()}`); });
    await page.goto(`${srv.url}?lang=${lang}`);
    await page.waitForFunction(() => window.appReady || window.appError, null, {timeout: 60000});
    await check(`${lang}@${width}: loads with no errors`, async () => { assert.equal(await page.evaluate(() => window.appError ?? null), null); assert.deepEqual(errors, []); });
    await check(`${lang}@${width}: ten sections in order`, async () => {
      assert.deepEqual(await page.$$eval('main > section', s => s.map(x => x.id)), ['goals', 'films', 'lesson', 'slides', 'lab', 'challenges', 'quiz', 'python', 'mistakes', 'repro']);
    });
    await check(`${lang}@${width}: no horizontal page overflow`, async () => {
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    });
    if (width !== 1440) { await page.close(); continue; }
    await check('lab: hand example has one violation, A–B gap 1 < 2', async () => {
      const r = await page.evaluate(() => window.labApi.result());
      assert.ok(r.ok); assert.equal(r.violations.length, 1);
      const v = r.violations[0];
      assert.deepEqual([v.rule_id, v.shapes, v.value, v.limit], ['S.M1', ['A', 'B'], 1, 2]);
      assert.equal(await page.$$eval('#lab [data-k="pairs"] tr[data-pair]', x => x.length), 3);
    });
    await check('lab: B right 1 trades A–B for B–C and explains why; undo restores', async () => {
      await page.evaluate(() => window.labApi.moveShape('B', 1, 0));
      const r = await page.evaluate(() => window.labApi.result());
      assert.deepEqual(r.violations.map(v => v.shapes.join('–')), ['B–C']);
      assert.match(await page.textContent('#lab [data-k="why"]'), /A–B/);
      await page.click('#lab [data-a="undo"]');
      assert.deepEqual(await page.evaluate(() => window.labApi.result().violations.map(v => v.shapes.join('–'))), ['A–B']);
    });
    await check('lab: changing the limit is reported as a rule change', async () => {
      await page.fill('#lab [data-limit="S.M1"]', '1');
      await page.click('#lab [data-setlimit="S.M1"]');
      assert.equal(await page.evaluate(() => window.labApi.result().violations.length), 0);
      assert.match(await page.textContent('#lab [data-k="why"]'), /规则|rule/);
      await page.evaluate(() => window.labApi.loadScene('play'));
    });
    await check('lab: a zero-width edit is rejected and the layout kept', async () => {
      const ok = await page.evaluate(() => window.labApi.setBounds('B', {x1: 5}));
      assert.equal(ok, false);
      assert.equal(await page.evaluate(() => window.labApi.result().violations.length), 1);
      assert.ok((await page.textContent('#lab [data-k="status"]')).length > 3);
    });
    await check('lab: shape above B is skipped (no y overlap); tiny_drc gives A–B 1, A–D 8, B–D 3', async () => {
      await page.evaluate(() => window.labApi.loadScene('mix'));
      let r = await page.evaluate(() => window.labApi.result());
      assert.ok(r.pairs.some(p => (p.a === 'E' || p.b === 'E') && p.overlap === false) || r.pairs.every(p => p.a !== 'E' && p.b !== 'E' ? true : p.gap == null));
      await page.evaluate(() => window.labApi.loadScene('tiny'));
      r = await page.evaluate(() => window.labApi.result());
      const g = Object.fromEntries(r.pairs.filter(p => p.gap != null).map(p => [`${p.a}${p.b}`, p.gap]));
      assert.equal(g.AB, 1); assert.equal(g.AD, 8); assert.equal(g.BD, 3);
    });
    await check('lab: stepping shows a partial check and highlights a pseudocode line', async () => {
      await page.evaluate(() => { window.labApi.loadScene('play'); window.labApi.restart(); window.labApi.stepPair(); });
      const r = await page.evaluate(() => window.labApi.result());
      assert.equal(r.partial, true);
      assert.ok(await page.$('#lab .lab-code .hl'));
      await page.evaluate(() => window.labApi.finish());
      assert.equal(await page.evaluate(() => window.labApi.result().partial), false);
    });
    await check('challenge c6: move only C to get exactly two violations', async () => {
      await page.click('#c6 [data-a="start"]');
      await page.evaluate(() => { window.labApi.moveShape('C', -1, 0); window.labApi.finish(); });
      await page.click('#c6 button[type="submit"]');
      assert.match(await page.textContent('#c6 [data-k="result"]'), /通过|Passed/);
    });
    await check('challenge c5: B right 1 alone fails; A left 1 passes', async () => {
      await page.click('#c5 [data-a="start"]');
      await page.evaluate(() => { window.labApi.moveShape('B', 1, 0); window.labApi.finish(); });
      await page.click('#c5 button[type="submit"]');
      assert.match(await page.textContent('#c5 [data-k="result"]'), /✗/);
      await page.click('#c5 [data-a="start"]');
      await page.evaluate(() => { window.labApi.moveShape('A', -1, 0); window.labApi.finish(); });
      await page.click('#c5 button[type="submit"]');
      assert.match(await page.textContent('#c5 [data-k="result"]'), /通过|Passed/);
    });
    await check('QR: both codes decode (jsQR) to the exact public URLs; bench link carries a valid state', async () => {
      await page.evaluate(() => { window.labApi.loadScene('play'); window.labApi.moveShape('B', 1, 0); });
      await page.click('.topbar [data-a="phone"], .phone-entry');
      await page.waitForSelector('.qr-dialog[open]');
      for (const key of ['course', 'bench']) {
        const {px, w, h, url} = await page.evaluate(async key => {
          const card = document.querySelector(`.qr-dialog [data-qr="${key}"]`);
          const svg = card.querySelector('.qr-img svg');
          const xml = new XMLSerializer().serializeToString(svg);
          const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
          await img.decode();
          const c = document.createElement('canvas'); c.width = 600; c.height = 600;
          const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 600, 600); g.drawImage(img, 0, 0, 600, 600);
          return {px: Array.from(g.getImageData(0, 0, 600, 600).data), w: 600, h: 600, url: card.querySelector('[data-url]').textContent};
        }, key);
        const code = jsQR(Uint8ClampedArray.from(px), w, h);
        assert.ok(code, `${key}: QR decodes`);
        assert.equal(code.data, url, `${key}: decoded text equals the shown URL`);
        assert.match(code.data, /^https:\/\/su3037\.github\.io\/drc-lesson04-spacing\//);
        assert.doesNotMatch(code.data, /localhost|127\.0\.0\.1|192\.168\./);
        if (key === 'course') assert.match(code.data, /view=mobile/);
        else { assert.match(code.data, /view=lab/); assert.match(code.data, /#state=1\./); qrBench = code.data; }
      }
      await page.evaluate(() => document.querySelector('.qr-dialog').close());
    });
    await check('QR: the bench card is marked stale after the lab changes', async () => {
      await page.click('.topbar [data-a="phone"], .phone-entry');
      await page.waitForSelector('.qr-dialog[open]');
      await page.evaluate(() => window.labApi.moveShape('C', 1, 0));
      assert.equal(await page.evaluate(() => window.shareApi.isStale()), true);
      await page.evaluate(() => document.querySelector('.qr-dialog').close());
    });
    await check('film checkpoint: stops at the question, resumes only after a correct answer', async () => {
      const st = await page.evaluate(async () => {
        localStorage.removeItem('drc04-ckpt');
        const P = window.filmPlayer; P.checkpoints.reset(); P.checkpoints.setEnabled(true); await P.load('concise', 'zh');
        const clock = await fetch('data/films/concise.clock.zh.json').then(r => r.json());
        const seg = clock.segments.find(s => s.id === 'k06');
        await new Promise(r => { P.video.addEventListener('seeked', r, {once: true}); P.video.currentTime = seg.start + 1; setTimeout(r, 3000); });
        await new Promise(r => setTimeout(r, 800));
        return {active: P.checkpoints.active?.id, paused: P.video.paused};
      });
      assert.deepEqual(st, {active: 'ab', paused: true});
      assert.ok(await page.isVisible('.ckpt-card'));
      const ans = await page.evaluate(() => window.filmPlayer.checkpoints.points().find(p => p.id === 'ab').answer);
      await page.click(`.ckpt [data-opt="${ans === 0 ? 1 : 0}"]`);
      assert.ok(!(await page.isVisible('.ckpt [data-ck-a="go"]')), 'no continue after a wrong answer');
      await page.click(`.ckpt [data-opt="${ans}"]`);
      await page.click('.ckpt [data-ck-a="go"]');
      await page.waitForTimeout(300);
      assert.equal(await page.evaluate(() => window.filmPlayer.checkpoints.active), null);
      await page.evaluate(() => { window.filmPlayer.video.pause(); window.filmPlayer.checkpoints.setEnabled(false); });
    });
    await check('film: try this frame hands the frame to the lab, and back returns', async () => {
      const t0 = await page.evaluate(async () => {
        const P = window.filmPlayer; P.checkpoints.setEnabled(false); await P.load('concise', 'zh');
        const clock = await fetch('data/films/concise.clock.zh.json').then(r => r.json());
        const seg = clock.segments.find(s => s.id === 'k06');
        const t = (seg.start + seg.end) / 2;
        await new Promise(r => { P.video.addEventListener('seeked', r, {once: true}); P.video.currentTime = t; setTimeout(r, 3000); });
        return {t, cue: P.current().state.cueId};
      });
      assert.equal(t0.cue, 'k06');
      await page.click('#films [data-a="try"]');
      assert.ok(await page.isVisible('#lab [data-k="banner"]'));
      await page.click('#lab [data-a="back"]');
      await page.waitForTimeout(400);
      assert.ok(Math.abs(await page.evaluate(() => window.filmPlayer.video.currentTime) - t0.t) < 0.3);
    });
    await check('language switch keeps the lab state', async () => {
      await page.evaluate(() => { window.labApi.loadScene('transfer'); });
      const before = await page.evaluate(() => window.labApi.getState().shapes[0]);
      await page.evaluate(id => window.labApi.moveShape(id, 1, 0), before.id);
      await page.click('.lang-switch a');
      await page.waitForFunction(() => window.appReady, null, {timeout: 60000});
      assert.equal(await page.evaluate(() => document.documentElement.lang), 'en');
      const st = await page.evaluate(() => window.labApi.getState());
      assert.equal(st.scene, 'transfer'); assert.equal(st.shapes[0].x0, before.x0 + 1);
    });
    await page.close();
  }
  // the bench link from the QR, opened in a fresh phone context (no storage), recomputes the same result
  for (const width of [360, 390, 430]) {
    const ctx = await browser.newContext({viewport: {width, height: 800}, isMobile: true, hasTouch: true, deviceScaleFactor: 2});
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(String(e)));
    await check(`phone ${width}: course link (QR A) opens the mobile view without overflow`, async () => {
      await page.goto(`${srv.url}?view=mobile&lang=zh#films`);
      await page.waitForFunction(() => window.appReady || window.appError, null, {timeout: 60000});
      assert.ok(await page.evaluate(() => document.documentElement.classList.contains('m')));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    });
    await check(`phone ${width}: bench link from the QR restores the state and recomputes`, async () => {
      assert.ok(qrBench, 'bench URL from the QR test');
      const local = srv.url + qrBench.slice(qrBench.indexOf('?'));
      await page.goto('about:blank'); await page.goto(local);
      await page.waitForFunction(() => window.appReady || window.appError, null, {timeout: 60000});
      const r = await page.evaluate(() => window.labApi.result());
      assert.deepEqual(r.violations.map(v => v.shapes.join('–')), ['B–C']);
      assert.ok(await page.evaluate(() => document.documentElement.classList.contains('bench')));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      const tb = await page.$('#lab [data-mv="1,0"]'); const bb = await tb.boundingBox();
      assert.ok(bb.height >= 40, `touch target ${bb.height}px`);
    });
    await check(`phone ${width}: a damaged or oversized state is refused with a clear message`, async () => {
      await page.goto('about:blank'); await page.goto(`${srv.url}?view=lab&lang=zh#state=1.bm90LWpzb24`);
      await page.waitForFunction(() => window.appReady || window.appError, null, {timeout: 60000});
      assert.match(await page.textContent('body'), /无法|不能|invalid|损坏/);
      await page.goto('about:blank'); await page.goto(`${srv.url}?view=lab&lang=en#state=1.${'A'.repeat(1500)}`);
      await page.waitForFunction(() => window.appReady || window.appError, null, {timeout: 60000});
      assert.match(await page.textContent('body'), /too long/i);
      assert.deepEqual(errors, []);
    });
    await ctx.close();
  }
} finally { await browser.close(); await srv.close(); }
for (const r of results) console.log(r.join('  '));
mkdirSync('build', {recursive: true});
writeFileSync('build/browser-report.json', JSON.stringify({base: srv.url, when: new Date().toISOString(), results: results.map(([status, name, detail]) => ({status, name, detail}))}, null, 1));
if (results.some(r => r[0] === 'FAIL')) process.exit(1);
