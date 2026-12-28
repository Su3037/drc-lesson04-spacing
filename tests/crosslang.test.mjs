// Seeded cross-language checks. The JS model (site/js/domain.js) and the Python reference
// (exercises/python/reference/spacing_reference.py) were written separately (different gap formula, different pair
// loop); they must agree on 400 random layouts, including invalid ones (same accept / reject decision).
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {check} from '../site/js/domain.js';

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); }
const r = rng(20261228);
const R = n => Math.floor(r() * n);
const LAYERS = ['M1', 'M2', 'VIA'];
const layouts = Array.from({length: 400}, (_, i) => {
  const n = R(8);
  const shapes = Array.from({length: n}, (_, k) => {
    const x0 = R(16) - 4, y0 = R(5) - 2;
    return {id: `S${k}`, layer: LAYERS[R(3)], x0, y0, x1: x0 + 1 + R(6), y1: y0 + 1 + R(4)};
  });
  const deck = [{id: 'S.M1', type: 'space', layer: 'M1', limit: R(5)}, ...(i % 3 ? [{id: 'S.M2', type: 'space', layer: 'M2', limit: R(4)}] : []),
    ...(i % 4 === 1 ? [{id: 'S2.M1', type: 'space', layer: 'M1', limit: 1 + R(5)}] : []), {id: 'W.M1', type: 'width', layer: 'M1', limit: 2}];
  if (i % 11 === 3 && n) shapes[R(n)].x1 = shapes[0].x0;            // zero width or reversed
  if (i % 11 === 5 && n > 1) shapes[n - 1].id = shapes[0].id;       // duplicate id
  if (i % 11 === 7 && n) shapes[0].y1 = shapes[0].y0 + 0.5;         // fractional
  if (i % 11 === 9) deck[0].limit = -1;                             // negative limit
  if (i % 13 === 4 && n > 1) shapes[1] = {...shapes[0], id: 'twin'}; // coincident copy
  return {shapes, deck};
});

test('JS model and Python reference agree on 400 seeded layouts (violation records and decisions)', () => {
  const py = `
import json, sys
sys.path.insert(0, 'exercises/python/reference')
import spacing_reference as m
out = []
for L in json.load(sys.stdin):
    p = m.validate_layout(L)
    out.append({'ok': False, 'codes': [x['code'] for x in p]} if p else {'ok': True, 'v': m.check_spacing(L), 't': m.trace_spacing(L)})
print(json.dumps(out))`;
  const res = spawnSync('python3', ['-c', py], {input: JSON.stringify(layouts), encoding: 'utf8', maxBuffer: 1 << 26});
  assert.equal(res.status, 0, res.stderr);
  const Py = JSON.parse(res.stdout);
  let invalid = 0, viol = 0, skips = 0;
  layouts.forEach((L, i) => {
    const j = check(L);
    assert.equal(Py[i].ok, j.ok, `decision ${i} ${JSON.stringify(L)}`);
    if (!j.ok) { invalid++; assert.ok(Py[i].codes.includes(j.errors[0].code) || j.errors[0].code === 'id-chars', `codes ${i}: ${Py[i].codes} vs ${j.errors[0].code}`); return; }
    assert.deepEqual(Py[i].v, j.violations, `records ${i}`);
    assert.deepEqual(Py[i].t.map(x => [x.a, x.b, x.verdict, x.gap]), j.pairs.map(p => [p.a, p.b, p.verdict, p.gap]), `pairs ${i}`);
    viol += j.violations.length; skips += j.pairs.filter(p => p.verdict === 'skip').length;
  });
  assert.ok(invalid >= 40, `enough invalid layouts (${invalid})`);
  assert.ok(viol >= 120 && skips >= 100, `enough violations (${viol}) and skips (${skips}) exercised`);
});
