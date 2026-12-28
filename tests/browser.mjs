// End-to-end browser checks on the built site (served under the Pages subpath).
//   node tests/browser.mjs
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdirSync, writeFileSync} from 'node:fs';
import {startServer} from '../scripts/serve.mjs';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');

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
    await check('lab: default scene is the source example, 20 records from the model', async () => {
      const r = await page.evaluate(() => window.labApi.result());
      assert.ok(r.ok); assert.equal(r.edges.length, 20); assert.equal(r.stats.hCount, 10); assert.equal(r.stats.byLayer.M1.edges, 12);
      assert.equal(await page.$$eval('#lab [data-k="recs"] tr[data-rec]', x => x.length), 20);
    });
    await check('lab: moving A changes endpoints, not lengths, and explains why; undo restores', async () => {
      const before = await page.evaluate(() => window.labApi.result().edges.filter(e => e.shape === 'A'));
      await page.evaluate(() => window.labApi.moveShape('A', 1, 0));
      const after = await page.evaluate(() => window.labApi.result().edges.filter(e => e.shape === 'A'));
      assert.deepEqual(after.map(e => e.length), before.map(e => e.length));
      assert.deepEqual(after.map(e => e.x0), before.map(e => e.x0 + 1));
      assert.ok((await page.textContent('#lab [data-k="why"]')).length > 10);
      await page.click('#lab [data-a="undo"]');
      assert.deepEqual(await page.evaluate(() => window.labApi.result().edges.filter(e => e.shape === 'A').map(e => e.x0)), before.map(e => e.x0));
    });
    await check('lab: a zero-width edit is rejected and the layout kept', async () => {
      const ok = await page.evaluate(() => window.labApi.setBounds('A', {x1: 2}));
      assert.equal(ok, false);
      assert.equal(await page.evaluate(() => window.labApi.result().edges.length), 20);
      assert.match(await page.textContent('#lab [data-k="status"]'), /0|宽|width/);
    });
    await check('lab: layer change regroups; hiding a layer keeps the total', async () => {
      await page.evaluate(() => window.labApi.setLayer('V', 'M1'));
      let r = await page.evaluate(() => window.labApi.result());
      assert.equal(r.stats.byLayer.M1.edges, 16); assert.equal(r.edges.length, 20);
      await page.evaluate(() => window.labApi.setHidden('M1', true));
      r = await page.evaluate(() => window.labApi.result());
      assert.equal(r.visible.edges, 4); assert.equal(r.edges.length, 20);
      await page.evaluate(() => { window.labApi.setHidden('M1', false); window.labApi.loadScene('play'); });
    });
    await check('lab: stepping shows a partial extraction and highlights a pseudocode line', async () => {
      await page.evaluate(() => { window.labApi.restart(); window.labApi.stepEdge(); window.labApi.stepEdge(); window.labApi.stepEdge(); window.labApi.stepEdge(); });
      const r = await page.evaluate(() => window.labApi.result());
      assert.equal(r.partial, true); assert.ok(r.partialEdges.length < r.edges.length);
      assert.ok(await page.$('#lab [data-k="code"] .hl'));
      await page.evaluate(() => window.labApi.finish());
    });
    await check('lab: shared side keeps both owners; the comparison table labels dedup and union', async () => {
      await page.evaluate(() => window.labApi.loadScene('shared'));
      const r = await page.evaluate(() => window.labApi.result());
      assert.equal(r.edges.length, 8);
      const cmp = await page.textContent('#lab [data-k="cmp"]');
      assert.match(cmp, /7/); assert.match(cmp, /12/);
    });
    await check('challenge c7: graded from the lab state (V or C to M1)', async () => {
      await page.click('#c7 [data-a="start"]');
      await page.evaluate(() => { window.labApi.setLayer('V', 'M1'); window.labApi.finish(); });
      await page.click('#c7 button[type="submit"]');
      assert.match(await page.textContent('#c7 [data-k="result"]'), /通过|Passed/);
    });
    await check('challenge c1: a top written at y0 is rejected even with 4 records', async () => {
      await page.fill('#c1 [name="c1-recs"]', 'bottom 2 2 10 2\ntop 2 2 10 2\nleft 2 2 2 6\nright 10 2 10 6');
      await page.click('#c1 button[type="submit"]');
      assert.match(await page.textContent('#c1 [data-k="result"]'), /✗/);
    });
    await check('film checkpoint: stops at the question, resumes only after a correct answer', async () => {
      const st = await page.evaluate(async () => {
        localStorage.removeItem('drc04-ckpt');
        const P = window.filmPlayer; P.checkpoints.reset(); P.checkpoints.setEnabled(true); await P.load('concise', 'zh');
        const clock = await fetch('data/films/concise.clock.zh.json').then(r => r.json());
        const seg = clock.segments.find(s => s.id === 'k04');
        await new Promise(r => { P.video.addEventListener('seeked', r, {once: true}); P.video.currentTime = seg.start + 1; setTimeout(r, 3000); });
        await new Promise(r => setTimeout(r, 400));
        return {active: P.checkpoints.active?.id, paused: P.video.paused};
      });
      assert.deepEqual(st, {active: 'left', paused: true});
      assert.ok(await page.isVisible('.ckpt-card'));
      assert.ok(await page.isVisible('.try-panel .try-svg'));
      const ans = await page.evaluate(() => window.filmPlayer.checkpoints.points().find(p => p.id === 'left').answer);
      await page.click(`.ckpt [data-opt="${ans === 0 ? 1 : 0}"]`);
      assert.ok(!(await page.isVisible('.ckpt [data-ck-a="go"]')), 'no continue after a wrong answer');
      assert.match(await page.textContent('.ckpt-fb'), /还不对/);
      await page.click(`.ckpt [data-opt="${ans}"]`);
      assert.ok(await page.isVisible('.ckpt [data-ck-a="go"]'));
      await page.click('.ckpt [data-ck-a="go"]');
      await page.waitForTimeout(300);
      assert.equal(await page.evaluate(() => window.filmPlayer.checkpoints.active), null);
      const next = await page.evaluate(async () => {
        const P = window.filmPlayer; P.video.pause();
        await new Promise(r => { P.video.addEventListener('seeked', r, {once: true}); P.video.currentTime = P.video.duration - 2; setTimeout(r, 3000); });
        await new Promise(r => setTimeout(r, 400));
        return P.checkpoints.active?.id;
      });
      assert.equal(next, 'shared');
      await page.evaluate(() => window.filmPlayer.checkpoints.setEnabled(false));
    });
    await check('film: try this frame hands the exact frame to the lab, and back returns', async () => {
      const t0 = await page.evaluate(async () => {
        const P = window.filmPlayer; await P.load('concise', 'zh');
        const clock = await fetch('data/films/concise.clock.zh.json').then(r => r.json());
        const seg = clock.segments.find(s => s.id === 'k06');
        const t = (seg.lines[1].start + seg.lines[1].end) / 2;
        await new Promise(r => { P.video.addEventListener('seeked', r, {once: true}); P.video.currentTime = t; setTimeout(r, 3000); });
        return {t, cue: P.current().state.cueId, n: P.current().state.report.emitted.length, inter: P.current().state.intermediate};
      });
      assert.equal(t0.cue, 'k06'); assert.equal(t0.inter, true);
      await page.click('#films [data-a="try"]');
      assert.ok(await page.isVisible('#lab [data-k="banner"]'));
      assert.equal(await page.evaluate(() => window.labApi.result().partialEdges.length), t0.n, 'same partial extraction as the frame');
      await page.click('#lab [data-a="back"]');
      await page.waitForTimeout(400);
      assert.ok(Math.abs(await page.evaluate(() => window.filmPlayer.video.currentTime) - t0.t) < 0.2);
    });
    await check('language switch keeps the lab state', async () => {
      await page.evaluate(() => { window.labApi.loadScene('transfer'); window.labApi.moveShape('R', 1, 0); });
      await page.click('.lang-switch a');
      await page.waitForFunction(() => window.appReady, null, {timeout: 60000});
      assert.equal(await page.evaluate(() => document.documentElement.lang), 'en');
      const st = await page.evaluate(() => window.labApi.getState());
      assert.equal(st.scene, 'transfer'); assert.equal(st.shapes.find(s => s.id === 'R').x0, 7);
    });
    await page.close();
  }
} finally { await browser.close(); await srv.close(); }
for (const r of results) console.log(r.join('  '));
mkdirSync('build', {recursive: true});
writeFileSync('build/browser-report.json', JSON.stringify({base: srv.url, when: new Date().toISOString(), results: results.map(([status, name, detail]) => ({status, name, detail}))}, null, 1));
if (results.some(r => r[0] === 'FAIL')) process.exit(1);
