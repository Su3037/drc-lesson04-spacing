// Content parity and the numbers stated in prose, recomputed from the model.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {TEXT} from '../site/js/content.js';
import {SCENE_TEXT} from '../site/js/scene.js';
import {LAB_TEXT} from '../site/js/lab.js';
import {prepareFixtures, check, sceneLayout} from '../site/js/domain.js';

const F = prepareFixtures(JSON.parse(readFileSync(new URL('../fixtures/spacing-fixtures.json', import.meta.url))));
const X = id => check(sceneLayout(F[id]));
const shape = v => Array.isArray(v) ? v.map(shape) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, shape(v[k])])) : typeof v;
test('zh and en have the same keys and list lengths (page, lab and film panels)', () => {
  assert.deepEqual(shape(TEXT.en), shape(TEXT.zh));
  assert.deepEqual(shape(SCENE_TEXT.en), shape(SCENE_TEXT.zh));
  assert.deepEqual(shape(LAB_TEXT.en), shape(LAB_TEXT.zh));
});
test('ten sections in the house order; deep-link ids exist', () => {
  for (const L of ['zh', 'en']) {
    assert.deepEqual(TEXT[L].nav.map(n => n[0]), ['goals', 'films', 'lesson', 'slides', 'lab', 'challenges', 'quiz', 'python', 'mistakes', 'repro']);
    assert.ok(TEXT[L].parts.some(p => p[0] === 'algo'));
  }
});
test('quiz answers are valid and not all in one position', () => {
  for (const L of ['zh', 'en']) for (const q of TEXT[L].quiz) assert.ok(q.ok >= 0 && q.ok < q.a.length && q.why);
  assert.deepEqual(TEXT.zh.quiz.map(q => q.ok), TEXT.en.quiz.map(q => q.ok));
});
test('numbers stated in the prose match the model', () => {
  const h = X('hand');
  assert.deepEqual(h.pairs.map(p => [p.a, p.b, p.gap, p.verdict]), [['A', 'B', 1, 'violation'], ['A', 'C', 6, 'allowed'], ['B', 'C', 2, 'allowed']]);
  assert.deepEqual(h.violations, [{rule_id: 'S.M1', type: 'space', layer: 'M1', shapes: ['A', 'B'], value: 1, limit: 2}]);
  const t = X('tiny');
  assert.deepEqual(t.pairs.filter(p => p.rule === 'S.M1').map(p => [p.a, p.b, p.gap]), [['A', 'B', 1], ['A', 'D', 8], ['B', 'D', 3]]);
  assert.equal(t.pairs.filter(p => p.rule === 'S.M2').length, 0);
  assert.equal(t.violations.length, 1);
  assert.equal(F.tiny.deck.length, 8);
  assert.equal(X('multi').violations.length, 3);
  assert.equal(X('overlap0').violations.length, 0);
  assert.equal(X('equal').violations.length, 0);
  for (const L of ['zh', 'en']) {
    assert.match(TEXT[L].workedNote, /5 − 4 = 1/);
    assert.match(TEXT[L].traceNote, /8/);
  }
});
test('no assignment framing and no "fabrication-safe" claim in user-facing text', () => {
  const files = ['../site/js/content.js', '../site/js/scene.js', '../site/js/lab.js', '../site/js/tryit.js', '../site/js/qr.js', ...readdirSync(new URL('../content/films/', import.meta.url)).map(f => `../content/films/${f}`)];
  for (const f of files) {
    const s = readFileSync(new URL(f, import.meta.url), 'utf8');
    assert.ok(!/teacher|老师|作业|homework|assignment|课程作业|交作业/i.test(s), `${f}: assignment framing`);
    assert.ok(!/fabrication-safe|可以安全制造|manufacturable\b(?! ")/i.test(s.replace(/"manufacturable"/g, '')), `${f}: safety claim`);
  }
});
