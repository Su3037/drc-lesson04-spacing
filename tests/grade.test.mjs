// Grading tests: every challenge accepts its stated answer and rejects common wrong answers; lab challenges grade the
// real lab state, accept several valid repairs and reject rule changes and repairs that break another pair.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareFixtures, clone} from '../site/js/domain.js';
import {CHALLENGES, grade, expected} from '../site/js/grade.js';
import {TEXT} from '../site/js/content.js';

const F = prepareFixtures(JSON.parse(readFileSync(new URL('../fixtures/spacing-fixtures.json', import.meta.url))));
const g = (id, answers, state = null) => grade(id, {fixtures: F, answers, state});
const S = (scene, moves = {}, over = {}) => ({chip: clone(F[scene].chip), deck: clone(F[scene].deck), step: null,
  shapes: clone(F[scene].shapes).map(s => { const d = moves[s.id]; return d ? {...s, x0: s.x0 + d[0], x1: s.x1 + d[0], y0: s.y0 + d[1], y1: s.y1 + d[1]} : s; }), ...over});

test('every challenge has zh and en text, two hints, an answer and labels for its fields', () => {
  assert.equal(CHALLENGES.length, 8);
  assert.deepEqual(CHALLENGES.map(c => c.difficulty), [...CHALLENGES.map(c => c.difficulty)].sort());
  for (const ch of CHALLENGES) for (const L of ['zh', 'en']) {
    const c = TEXT[L].ch[ch.id];
    assert.ok(c.title && c.goal && c.prompt && c.answer && c.explain, `${L} ${ch.id}`);
    assert.equal(c.hints.length, 2);
    for (const f of ch.fields) assert.ok(c.labels[f], `${L} ${ch.id} label ${f}`);
    for (const opts of Object.values(ch.radio ?? {})) for (const o of opts) assert.ok(TEXT[L].opt[o], `${L} opt ${o}`);
    if (ch.kind === 'state') for (const k of Object.keys(c.check)) assert.ok(c.check[k]);
  }
});
test('expected answers (recomputed) match the stated answers', () => {
  const e = expected(F);
  assert.deepEqual(e.c1, {gap: 1, viol: 'yes'});
  assert.deepEqual(e.c2, {ab: 1, ad: 8, bd: 3, n: 1});
  assert.deepEqual(e.c3, {bug: 'lessEqual'});
  assert.deepEqual(e.c4, {act: 'skip', gap: 1});
  assert.deepEqual(e.c7, {total: 3, s2: 2});
  assert.deepEqual(e.c8, {n: 2, t: 0, bad: 'Q'});
});
test('answer challenges: right answers pass, typical wrong ones fail', () => {
  assert.ok(g('c1', {gap: '1', viol: 'yes'}).pass);
  assert.ok(g('c1', {gap: ' 1 ', viol: 'yes'}).pass);
  assert.ok(!g('c1', {gap: '1', viol: 'no'}).pass);
  assert.ok(!g('c1', {gap: '5', viol: 'yes'}).pass);
  assert.ok(g('c2', {ab: '1', ad: '8', bd: '3', n: '1'}).pass);
  assert.ok(!g('c2', {ab: '1', ad: '8', bd: '3', n: '3'}).pass);
  assert.ok(g('c3', {bug: 'lessEqual'}).pass);
  assert.ok(!g('c3', {bug: 'touchY'}).pass);
  assert.ok(g('c4', {act: 'skip', gap: '1'}).pass);
  assert.ok(!g('c4', {act: 'measure', gap: '1'}).pass);
  assert.ok(g('c7', {total: '3', s2: '2'}).pass);
  assert.ok(!g('c7', {total: '2', s2: '2'}).pass);
  assert.ok(g('c8', {n: '2', t: '0', bad: 'Q'}).pass);
  assert.ok(!g('c8', {n: '2', t: '3', bad: 'Q'}).pass);
  assert.ok(!g('c1', {}).pass);
});
test('c5 repair: several geometric repairs pass; partial repairs, rule changes and resizes fail', () => {
  assert.ok(!g('c5', {}, null).pass, 'needs the lab');
  assert.ok(g('c5', {}, S('repair', {A: [-1, 0]})).pass, 'A left 1');
  assert.ok(g('c5', {}, S('repair', {B: [1, 0], C: [1, 0]})).pass, 'B and C right 1');
  assert.ok(!g('c5', {}, S('repair', {B: [1, 0]})).pass, 'moving only B creates B–C');
  assert.ok(!g('c5', {}, S('repair', {A: [-1, 0]}, {step: 3})).pass, 'check not finished');
  const looser = S('repair'); looser.deck[0].limit = 1;
  assert.ok(!g('c5', {}, looser).pass, 'a rule change is not a repair');
  const shrunk = S('repair'); shrunk.shapes[0].x1 = 3;
  assert.ok(!g('c5', {}, shrunk).pass, 'resizing is not allowed');
  assert.ok(!g('c5', {}, S('repair', {A: [-5, 0]})).pass, 'outside the view');
  assert.ok(!g('c5', {}, S('repair', {B: [0, 5]})).pass, 'B moved out of the view');
});
test('c6: moving C left by 1 or 2 passes; moving another shape does not', () => {
  assert.ok(g('c6', {}, S('hand', {C: [-1, 0]})).pass);
  assert.ok(g('c6', {}, S('hand', {C: [-2, 0]})).pass);
  assert.ok(!g('c6', {}, S('hand', {C: [1, 0]})).pass);
  assert.ok(!g('c6', {}, S('hand', {B: [1, 0], C: [-1, 0]})).pass);
});
