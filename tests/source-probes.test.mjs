// The lesson model reproduces the recorded probes of the source course's Python spacing helper
// (docs/evidence/: nine boundary fixtures and tiny_drc, executed on the pinned commit 003bcd4).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {check} from '../site/js/domain.js';

const read = p => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const cases = read('../docs/evidence/hand-fixtures.json');
const probes = read('../docs/evidence/source-probes.json');
const fx = read('../site/data/fixtures.json');

test('model reproduces every recorded source probe (records, counts)', () => {
  assert.equal(cases.length, 9);
  for (const c of cases) {
    const p = probes.case_results.find(r => r.name === c.name);
    assert.ok(p, c.name);
    const r = check({units: 'DBU', ...c.input}, {trace: false});
    assert.ok(r.ok, c.name);
    assert.equal(r.violations.length, c.expected_count, c.name);
    assert.deepEqual(r.violations, p.actual.violations, c.name);
  }
});

test('model reproduces the source tiny_drc probe', () => {
  const r = check(fx.scenes.tiny, {trace: false});
  assert.deepEqual(r.violations, probes.teacher_tiny_result.violations);
});
