// Record the lab walkthrough: drive the real page with Playwright and save one screenshot per step, with the
// pointer position at that moment. The film (scene "walk" in site/js/timeline.js) draws these screenshots, a
// cursor gliding between the recorded positions, and a click ring, so the walkthrough shows the actual site.
//   node scripts/record-walk.mjs            -> site/data/walk/<lang>.json + site/data/walk/<lang>-wNN-K.jpg
// Shots record only what the page really showed; nothing is painted in afterwards.
import {createRequire} from 'node:module';
import {mkdirSync, writeFileSync, readdirSync, rmSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {startServer} from './serve.mjs';

const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const OUT = join(ROOT, 'site/data/walk');
const VIEW = {w: 1440, h: 810};
const FOCUS_MIN = 760;
const REF_PY = readFileSync(join(ROOT, 'exercises/python/reference/' + readdirSync(join(ROOT, 'exercises/python/reference')).find(f => f.endsWith('.py'))), 'utf8');

async function record(browser, url, lang) {
  const ctx = await browser.newContext({viewport: {width: VIEW.w, height: VIEW.h}, deviceScaleFactor: 2, reducedMotion: 'reduce', locale: lang === 'zh' ? 'zh-CN' : 'en-US'});
  await ctx.addInitScript(() => { window.DRC_SHARE_BASE = 'https://su3037.github.io/drc-lesson04-spacing/'; });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(`${url}?lang=${lang}`);
  await page.waitForFunction(() => window.appReady === true || window.appError, null, {timeout: 30000});
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({content: '*{caret-color:transparent!important} .skip{display:none} html{scroll-behavior:auto!important}'});
  const shots = {};
  let cursor = [VIEW.w / 2, VIEW.h / 2];
  const center = async sel => {
    let b = await page.locator(sel).first().boundingBox();
    if (b && (b.y + b.height > VIEW.h - 10 || b.y < 120)) { await page.evaluate(s => window.scrollBy(0, document.querySelector(s).getBoundingClientRect().top - 420), sel); await page.waitForTimeout(120); b = await page.locator(sel).first().boundingBox(); }
    if (!b) throw new Error(`no box for ${sel}`);
    const c = [b.x + b.width / 2, b.y + b.height / 2];
    if (c[0] < 0 || c[1] < 0 || c[0] > VIEW.w || c[1] > VIEW.h) throw new Error(`${sel} is off screen at ${c}`);
    return c;
  };
  const top = async (sel, offset = 132) => { await page.evaluate(([s, o]) => { const el = document.querySelector(s); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - o); }, [sel, offset]); await page.waitForTimeout(120); };
  // focus: the part of the page the film zooms into (union of the named elements and the pointer, 16:9, at least
  // FOCUS_MIN wide so the zoom stays below about 1.9x). The screenshot itself is always the whole viewport.
  const focusOf = async sels => {
    const boxes = [];
    for (const sel of sels) { const b = await page.locator(sel).first().boundingBox().catch(() => null); if (b) boxes.push(b); }
    boxes.push({x: cursor[0] - 40, y: cursor[1] - 40, width: 80, height: 80});
    const x0 = Math.max(0, Math.min(...boxes.map(b => b.x)) - 28), y0 = Math.max(0, Math.min(...boxes.map(b => b.y)) - 28);
    const x1 = Math.min(VIEW.w, Math.max(...boxes.map(b => b.x + b.width)) + 28), y1 = Math.min(VIEW.h, Math.max(...boxes.map(b => b.y + b.height)) + 28);
    let w = Math.min(VIEW.w, Math.max(FOCUS_MIN, x1 - x0, (y1 - y0) * VIEW.w / VIEW.h));
    let fx = (x0 + x1) / 2 - w / 2;
    // Never cut through a neighbouring column of text: align the crop with the gutter between the lab's two columns,
    // or show a whole container (Python lab, QR dialog) when the focus is inside it.
    const box = async sel => (await page.locator(sel).first().isVisible().catch(() => false)) ? page.locator(sel).first().boundingBox() : null;
    const [side, lab, py, qr] = await Promise.all(['#lab .lab-side', '#lab .lab', '.python-lab', '.qr-dialog[open]'].map(box));
    const inside = c => c && x0 >= c.x - 40 && x1 <= c.x + c.width + 40 && c.y < VIEW.h && c.y + c.height > 0;
    let cy = null;
    const whole = c => { w = Math.min(VIEW.w, Math.max(w, c.width + 48, Math.min(c.height, VIEW.h) * VIEW.w / VIEW.h + 48)); fx = c.x + c.width / 2 - w / 2; if (c === qr) cy = c.y + c.height / 2; };
    if (inside(qr)) whole(qr);
    else if (inside(py)) whole(py);
    else if (inside(lab) && side) {
      if (x0 >= side.x - 40 && side.x - 6 + w <= VIEW.w) fx = side.x - 6;
      else if (x1 <= side.x + 40 && side.x + 2 - w >= 0) fx = side.x + 2 - w;
      else whole(lab);
    }
    const h = w * VIEW.h / VIEW.w;
    fx = Math.min(VIEW.w - w, Math.max(0, fx));
    let fy = Math.min(VIEW.h - h, Math.max(0, (cy ?? (y0 + y1) / 2) - h / 2));
    // do not slice through the sticky page header: start the crop either at the top or just below the header
    const nav = await box('.module-nav'), hb = nav ? nav.y + nav.height : 0;
    if (!qr && fy > 0 && fy < hb) fy = hb + h <= VIEW.h ? hb : 0;
    return [fx, fy, w, h].map(v => Math.round(v));
  };
  const shot = async (cue, at, {click = false, focus = []} = {}) => {
    await page.waitForTimeout(150);
    (shots[cue] ??= []);
    const k = shots[cue].length;
    const name = `${lang}-${cue}-${k}.jpg`;
    await page.screenshot({path: join(OUT, name), type: 'jpeg', quality: 84});
    shots[cue].push({img: `data/walk/${name}`, at, cursor: cursor.map(v => Math.round(v)), click, focus: await focusOf(focus)});
  };
  const point = async (sel, {clickIt = true} = {}) => { cursor = await center(sel); await page.mouse.move(...cursor); if (clickIt) await page.mouse.click(...cursor); };
  const side = async () => top('#lab .lab-controls', 126);
  const board = ['#lab .lab-board'];

  // click inside a shape away from shapes nested in it (V sits inside A's left half)
  const pointShape = async (id, fx = 0.85, fy = 0.5) => {
    const b = await page.locator(`#lab [data-k="board"] [data-shape="${id}"]`).first().boundingBox();
    cursor = [b.x + b.width * fx, b.y + b.height * fy]; await page.mouse.move(...cursor); await page.mouse.click(...cursor);
  };
  // w01: the lab opens on the hand example: board, totals, rule table, pair table and violation list
  await page.evaluate(() => { window.labApi.loadScene('play'); });
  await side();
  cursor = await center('#lab .lab-total'); await page.mouse.move(...cursor);
  await shot('w01', 0, {focus: ['#lab .lab-board', '#lab .lab-total']});
  cursor = await center('#lab [data-k="rules"]'); await page.mouse.move(...cursor);
  await shot('w01', 0.5, {focus: ['#lab [data-k="rules"]', '#lab [data-k="viols"]']});
  // w02: Restart, then Step: one pair, three times; the pseudocode line and the pair table follow
  await side();
  await point('#lab [data-a="restart"]'); await shot('w02', 0.05, {click: true, focus: ['#lab .lab-code', '#lab [data-a="restart"]', ...board]});
  for (let i = 0; i < 3; i++) { await point('#lab [data-a="stepPair"]'); await shot('w02', 0.25 + i * 0.22, {click: true, focus: ['#lab [data-k="board"]', '#lab [data-a="stepPair"]', '#lab .lab-code']}); }
  // w03: the scene with E above B; finish the check; the pair table marks E's pairs as skipped
  cursor = await center('#lab [data-k="scene"]'); await page.mouse.move(...cursor);
  await page.selectOption('#lab [data-k="scene"]', 'mix');
  await shot('w03', 0.05, {click: true, focus: ['#lab [data-k="scene"]', ...board]});
  await point('#lab [data-a="all"]'); await shot('w03', 0.35, {click: true, focus: [...board, '#lab [data-a="all"]']});
  await top('#lab [data-k="pairs"]', 380);
  cursor = await center('#lab [data-k="pairs"]'); await page.mouse.move(...cursor);
  await shot('w03', 0.65, {focus: ['#lab [data-k="pairs"]', '#lab [data-k="viols"]']});
  // w04: back to the hand example; select B; Right 1: A–B fixed, B–C broken, and the note says so
  await page.evaluate(() => window.labApi.loadScene('play'));
  await side();
  await pointShape('B', 0.5, 0.5); await shot('w04', 0.04, {click: true, focus: [...board, '#lab [data-k="edit"]']});
  await point('#lab [data-mv="1,0"]'); await shot('w04', 0.35, {click: true, focus: ['#lab [data-k="edit"]', ...board]});
  cursor = await center('#lab [data-k="why"]'); await page.mouse.move(...cursor); await shot('w04', 0.7, {focus: ['#lab [data-k="why"]', '#lab [data-k="viols"]']});
  // w05: change the S.M1 limit 2 -> 1: the violation disappears, marked as a rule change
  cursor = await center('#lab [data-limit="S.M1"]'); await page.mouse.move(...cursor); await page.fill('#lab [data-limit="S.M1"]', '1');
  await shot('w05', 0.08, {focus: ['#lab [data-k="rules"]']});
  await point('#lab [data-setlimit="S.M1"]'); await shot('w05', 0.4, {click: true, focus: ['#lab [data-k="rules"]', '#lab [data-k="why"]']});
  cursor = await center('#lab [data-k="why"]'); await page.mouse.move(...cursor); await shot('w05', 0.72, {focus: ['#lab [data-k="why"]', '#lab .lab-total']});
  // w06: x1 = x0 for B, then Apply bounds: zero width is rejected and the layout is kept
  await page.evaluate(() => { window.labApi.loadScene('play'); window.labApi.selectShape('B'); });
  await side();
  const x0 = await page.inputValue('#lab [data-b="x0"]');
  cursor = await center('#lab [data-b="x1"]'); await page.mouse.move(...cursor); await page.fill('#lab [data-b="x1"]', x0);
  await shot('w06', 0.08, {focus: ['#lab [data-k="edit"]']});
  await point('#lab [data-a="apply"]'); await shot('w06', 0.45, {click: true, focus: ['#lab [data-k="edit"]', '#lab [data-k="status"]']});
  // w07: Continue on phone: the QR dialog with the course card and the bench card (a snapshot of this state)
  await page.evaluate(() => { window.labApi.restart(); window.labApi.stepPair(); });
  await side();
  await point('#lab [data-a="phone"]');
  await page.waitForSelector('.qr-dialog[open]');
  await shot('w07', 0.1, {click: true, focus: ['.qr-dialog .qr-grid']});
  cursor = await center('.qr-dialog [data-qr="bench"] .qr-img'); await page.mouse.move(...cursor);
  await shot('w07', 0.5, {focus: ['.qr-dialog [data-qr="bench"]']});
  await page.evaluate(() => { document.querySelector('.qr-dialog').close(); window.labApi.finish(); });
  // w08: the Python practice: a finished solution (the reference, as a correct answer would be) is tested and drawn
  await top('#python', 140);
  await page.fill('#python [data-py="editor"]', REF_PY);
  cursor = await center('#python [data-py="test"]'); await page.mouse.move(...cursor);
  await shot('w08', 0.1, {focus: ['#python [data-py="editor"]', '#python [data-py="test"]']});
  await page.evaluate(() => { document.querySelector('.python-lab').dataset.state = 'pending'; });
  await page.mouse.click(...cursor);
  await page.waitForFunction(() => ['pass', 'fail', 'incomplete', 'error'].includes(document.querySelector('.python-lab').dataset.state), null, {timeout: 180000});
  await shot('w08', 0.4, {click: true, focus: ['#python [data-py="test"]', '#python .python-summary']});
  await top('#python [data-k="pyviz"]', 200);
  cursor = await center('#python [data-k="pyviz"] svg'); await page.mouse.move(...cursor); await shot('w08', 0.68, {focus: ['#python [data-k="pyviz"]']});
  if (errors.length) throw new Error(`page errors while recording ${lang}: ${errors.join(' | ')}`);
  await ctx.close();
  return {viewport: VIEW, lang, shots};
}

mkdirSync(OUT, {recursive: true});
for (const f of readdirSync(OUT)) rmSync(join(OUT, f));
const srv = await startServer({prefix: '/drc-lesson04-spacing/'});
const browser = await chromium.launch({args: ['--hide-scrollbars', '--font-render-hinting=none']});
try {
  for (const lang of ['zh', 'en']) {
    const data = await record(browser, srv.url, lang);
    writeFileSync(join(OUT, `${lang}.json`), JSON.stringify(data, null, 1));
    console.log(`${lang}: ${Object.values(data.shots).flat().length} shots`);
  }
} finally { await browser.close(); await srv.close(); }
