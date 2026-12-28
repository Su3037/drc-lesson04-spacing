// Machine-readable verification manifest: runs the unit tests, reads the browser / media / frame reports in build/,
// and lists every published media file with its size, SHA-256, frame count and duration.
//
//   node scripts/verification-manifest.mjs   -> docs/verification-manifest.json
//
// Run it after `node tests/browser.mjs`, `node tests/browser-python.mjs`, `node scripts/check-media.mjs` and
// `node scripts/check-frames.mjs`, which write the reports it reads. A missing report is recorded as "not run".
import {execFileSync, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync, readdirSync, statSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const sha = f => createHash('sha256').update(readFileSync(f)).digest('hex');
const json = f => (existsSync(join(ROOT, f)) ? JSON.parse(readFileSync(join(ROOT, f), 'utf8')) : null);
const rowsOf = r => (Array.isArray(r) ? r : r.results).map(x => (Array.isArray(x) ? {status: x[0], name: x[1]} : x));
const count = rows => ({pass: rows.filter(r => r.status === 'PASS').length, total: rows.length});

const unit = spawnSync('node', ['--test', ...readdirSync(join(ROOT, 'tests')).filter(f => f.endsWith('.test.mjs')).map(f => `tests/${f}`)], {cwd: ROOT, encoding: 'utf8'});
const num = (re, s) => Number((s.match(re) ?? [])[1] ?? NaN);
const py = spawnSync('python3', ['-m', 'pytest', '-q', 'tests/'], {cwd: ROOT, encoding: 'utf8'});

const browser = json('build/browser-report.json');
const bpy = json('build/browser-python-report.json');
const media = json('build/media-report.json');
const frames = json('build/frames/report.json');
const asr = json('media-source/voice/asr.json');

const files = [];
for (const dir of ['site/media', 'site/slides', 'site/downloads']) {
  for (const f of readdirSync(join(ROOT, dir)).filter(f => /\.(mp4|pdf|pptx|zip)$/.test(f)).sort()) {
    const p = join(ROOT, dir, f), row = {path: `${dir}/${f}`, bytes: statSync(p).size, sha256: sha(p)};
    const rj = p.replace(/\.mp4$/, '.render.json');
    if (f.endsWith('.mp4') && existsSync(rj)) { const r = JSON.parse(readFileSync(rj, 'utf8')); row.frames = r.frames; row.fps = r.fps ?? 30; row.seconds = +(r.frames / (r.fps ?? 30)).toFixed(3); }
    files.push(row);
  }
}

let commit = null;
try { commit = execFileSync('git', ['rev-parse', 'HEAD'], {cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}).trim(); } catch { /* not a checkout yet */ }

const out = {
  generated: new Date().toISOString(),
  commit_before_this_file: commit,
  tools: {node: process.version, python: spawnSync('python3', ['--version'], {encoding: 'utf8'}).stdout.trim(), ffmpeg: spawnSync('ffmpeg', ['-version'], {encoding: 'utf8'}).stdout.split('\n')[0]},
  tests: {
    unit_node: {command: 'node --test tests/*.test.mjs', pass: num(/# pass (\d+)/, unit.stdout), fail: num(/# fail (\d+)/, unit.stdout)},
    unit_python: {command: 'python3 -m pytest -q tests/', pass: num(/(\d+) passed/, py.stdout), fail: num(/(\d+) failed/, py.stdout) || 0},
    browser: browser ? {command: 'node tests/browser.mjs', base: browser.base, when: browser.when, ...count(rowsOf(browser)), names: rowsOf(browser).map(r => `${r.status} ${r.name}`)} : 'not run',
    browser_python: bpy ? {command: 'node tests/browser-python.mjs', base: bpy.base, ...count(rowsOf(bpy)), names: rowsOf(bpy).map(r => `${r.status} ${r.name}`)} : 'not run',
    media: media ? {command: 'node scripts/check-media.mjs', pass: media.passed, total: media.total} : 'not run',
    frames: frames ? {command: 'node scripts/check-frames.mjs', frames: frames.length, with_issues: frames.filter(f => f.issues.length).length} : 'not run',
    asr: asr ? {command: 'python3 scripts/voice/asr_check.py', recogniser: asr.recogniser, cer: asr.summary, takes: asr.rows.length, note: 'automatic screen, not a listening test'} : 'not run',
  },
  files,
};
writeFileSync(join(ROOT, 'docs/verification-manifest.json'), JSON.stringify(out, null, 1) + '\n');
console.log(JSON.stringify(out.tests, (k, v) => (k === 'names' ? undefined : v)));
