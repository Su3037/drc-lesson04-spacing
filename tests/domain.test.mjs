// The model: contract, hand-checked fixtures, every required counterexample, invalid inputs, the trace, partial
// states and the comparison views. Expected values here are written by hand from the rectangles, not from the model.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareFixtures, check, sceneLayout, validateLayout, yOverlap, horizGap, gapBranch, gapEdges, partialAt, stepAfterPair, nextPairEnd, pairCount,
  diffViolations, recKey, overlapDiagnostics, euclidGap, vertGap, legacyPythonGap, translate, mirrorX, scale, WRONG, LIMITS} from '../site/js/domain.js';
import {PSEUDO} from '../site/js/pseudo.js';

const F = prepareFixtures(JSON.parse(readFileSync(new URL('../fixtures/spacing-fixtures.json', import.meta.url))));
const X = id => check(sceneLayout(F[id]));
const V = r => r.violations.map(v => [v.rule_id, v.layer, v.shapes.join('-'), v.value, v.limit]);
const P = r => r.pairs.map(p => [p.a, p.b, p.verdict, p.gap]);

test('hand example: A–B gap 1 violation, A–C gap 6 allowed, B–C gap 2 allowed (equality)', () => {
  const r = X('hand');
  assert.ok(r.ok);
  assert.deepEqual(P(r), [['A', 'B', 'violation', 1], ['A', 'C', 'allowed', 6], ['B', 'C', 'allowed', 2]]);
  assert.deepEqual(V(r), [['S.M1', 'M1', 'A-B', 1, 2]]);
  assert.deepEqual(r.violations[0], {rule_id: 'S.M1', type: 'space', layer: 'M1', shapes: ['A', 'B'], value: 1, limit: 2});
});
test('source tiny_drc: exactly one spacing record A–B; gaps A–B 1, A–D 8, B–D 3; M2 has no pair; other rule types are context', () => {
  const r = X('tiny');
  assert.deepEqual(P(r), [['A', 'B', 'violation', 1], ['A', 'D', 'allowed', 8], ['B', 'D', 'allowed', 3]]);
  assert.deepEqual(V(r), [['S.M1', 'M1', 'A-B', 1, 2]]);
  assert.deepEqual(r.rules.map(x => [x.rule, x.pairs]), [['S.M1', 3], ['S.M2', 0]]);
  assert.deepEqual(r.warnings.filter(w => w.code === 'context-rule').map(w => w.rule), ['W.M1', 'W.M2', 'W.VIA', 'E.VIA_M1', 'E.VIA_M2', 'B.VIA_M1_not_M2']);
});
test('predicate is STRICT y overlap; the gap has three branches and is edge to edge', () => {
  const a = {id: 'a', x0: 0, y0: 0, x1: 4, y1: 2}, s = (x0, y0, x1, y1) => ({id: 'b', x0, y0, x1, y1});
  assert.equal(yOverlap(a, s(5, 2, 8, 4)), false, 'touching at y = 2 is not overlap');
  assert.equal(yOverlap(a, s(5, 1, 8, 4)), true);
  assert.equal(yOverlap(a, s(5, -3, 8, 0)), false);
  assert.equal(yOverlap(a, s(5, -3, 8, 9)), true, 'containment overlaps');
  assert.equal(gapBranch(a, s(5, 0, 8, 2)), 'aLeft'); assert.equal(horizGap(a, s(5, 0, 8, 2)), 1);
  assert.equal(gapBranch(s(-6, 0, -3, 2), a), 'aLeft');
  assert.equal(gapBranch(a, s(-6, 0, -3, 2)), 'bLeft'); assert.equal(horizGap(a, s(-6, 0, -3, 2)), 3);
  assert.equal(gapBranch(a, s(4, 0, 8, 2)), 'aLeft'); assert.equal(horizGap(a, s(4, 0, 8, 2)), 0, 'x touch: the first branch gives 0');
  assert.equal(gapBranch(a, s(2, 0, 8, 2)), 'xOverlap');
  assert.equal(horizGap(a, s(2, 0, 8, 2)), 0, 'x overlap is 0, not a negative overlap length');
  assert.notEqual(horizGap(a, s(5, 0, 8, 2)), Math.abs((0 + 4) / 2 - (5 + 8) / 2), 'not a centre distance');
  assert.deepEqual(gapEdges(a, s(5, 0, 8, 2)), {left: 'a', right: 'b', from: 4, to: 5});
});
test('required counterexamples', () => {
  assert.deepEqual(V(X('equal')), [], 'equality is allowed');
  assert.deepEqual(P(X('equal')), [['A', 'B', 'allowed', 2]]);
  assert.deepEqual(new Set(V(X('reversed')).map(String)), new Set(V(X('hand')).map(String)), 'reversed input order: same set');
  assert.deepEqual(X('reversed').violations[0].shapes, ['A', 'B'], 'left/right by x0, not by input order');
  assert.deepEqual(P(X('reversed')).map(p => p.slice(0, 2)), [['C', 'B'], ['C', 'A'], ['B', 'A']], 'loop order follows the input');
  for (const id of ['vertical', 'ytouch', 'diagonal']) { assert.deepEqual(V(X(id)), [], id); assert.deepEqual(P(X(id)), [['A', 'B', 'skip', null]], `${id} is skipped, not measured`); }
  assert.deepEqual(V(X('xtouch')), [['S.M1', 'M1', 'A-B', 0, 2]], 'x touch: gap 0 < 2');
  assert.deepEqual(V(X('overlap')), [['S.M1', 'M1', 'A-B', 0, 2]], 'area overlap: gap 0');
  assert.deepEqual(V(X('overlap0')), [], 'a zero limit never flags an overlap');
  assert.deepEqual(overlapDiagnostics(F.overlap0.shapes), [{layer: 'M1', shapes: ['A', 'B']}], 'overlap is a separate diagnostic');
  assert.deepEqual(P(X('layers')), [], 'different layers: no pair under either rule');
  assert.deepEqual(X('layers').rules.map(x => x.pairs), [0, 0]);
  assert.deepEqual(X('single').pairs, []); assert.deepEqual(X('single').violations, []);
  assert.deepEqual(X('emptyL').violations, []); assert.equal(X('emptyL').ok, true, 'empty result is a valid result');
  assert.deepEqual(V(X('multi')), [['S.M1', 'M1', 'A-B', 1, 2], ['S2.M1', 'M1', 'A-B', 1, 3], ['S2.M1', 'M1', 'B-C', 2, 3]], 'rules are separate');
  assert.deepEqual(V(X('transfer')), [['S.M2', 'M2', 'P-Q', 2, 3], ['S.M2', 'M2', 'Q-R', 2, 3]]);
  assert.equal(X('big').violations.length, 7); assert.equal(X('big').pairs.length, 34);
});
test('the skipped pairs of the mix scene are skips, never measured zero gaps', () => {
  const r = X('mix');
  assert.deepEqual(r.pairs.filter(p => p.verdict === 'skip').map(p => [p.a, p.b, p.gap]), [['A', 'E', null], ['B', 'E', null], ['C', 'E', null]]);
  assert.equal(r.violations.length, 1);
});
test('integer validation and malformed input fail with a code, nothing is normalised', () => {
  for (const m of F._malformed) {
    const v = validateLayout({shapes: m.shapes, deck: m.deck});
    assert.equal(v.ok, false, m.name.en);
    assert.ok(v.errors.some(e => e.code === m.code), `${m.name.en}: ${JSON.stringify(v.errors)}`);
    assert.equal(check({shapes: m.shapes, deck: m.deck}).violations, null);
  }
  assert.equal(validateLayout({shapes: [{id: 'A', layer: 'M1', x0: 0, y0: 0, x1: 4, y1: 2}], deck: [{id: 'S', type: 'space', layer: 'M1'}]}).errors[0].code, 'limit-missing');
  assert.equal(validateLayout({shapes: [{id: 'A', layer: 'M1', x0: 0, y0: 0, x1: NaN, y1: 2}], deck: []}).errors[0].code, 'not-finite');
  assert.equal(validateLayout({shapes: [{id: '<b>', layer: 'M1', x0: 0, y0: 0, x1: 1, y1: 2}], deck: []}).errors[0].code, 'id-chars');
  assert.equal(validateLayout({shapes: Array.from({length: LIMITS.shapes + 1}, (_, i) => ({id: `S${i}`, layer: 'M1', x0: i * 3, y0: 0, x1: i * 3 + 1, y1: 1})), deck: []}).errors[0].code, 'too-many-shapes');
  assert.equal(validateLayout({shapes: [], deck: [{id: 'S', type: 'space', layer: 'M1', limit: 1}, {id: 'S', type: 'space', layer: 'M1', limit: 2}]}).errors[0].code, 'dup-rule');
  assert.equal(validateLayout(null).ok, false);
});
test('trace: lines match the pseudocode, every pair ends in skip / allowed / violation, counts are monotone', () => {
  for (const id of ['hand', 'mix', 'multi', 'transfer', 'big']) {
    const r = X(id);
    const ends = r.trace.filter(s => ['skip', 'allowed', 'violation'].includes(s.op));
    assert.equal(ends.length, r.pairs.length);
    assert.equal(r.pairs.length, pairCount(sceneLayout(F[id])));
    for (const s of r.trace) assert.ok(s.line >= 1 && s.line <= PSEUDO.zh.length && PSEUDO.en.length === PSEUDO.zh.length);
    for (let i = 1; i < r.trace.length; i++) for (const k of ['violations', 'pairs']) assert.ok(r.trace[i].counts[k] >= r.trace[i - 1].counts[k]);
    assert.equal(r.trace.at(-1).op, 'done'); assert.equal(r.trace.at(-1).counts.violations, r.violations.length);
  }
});
test('partial states stay partial and agree with the full run', () => {
  const r = X('hand');
  const k = stepAfterPair(r, 0);
  const p = partialAt(r, k);
  assert.equal(p.complete, false); assert.equal(p.violations.length, 1); assert.equal(p.pairs.length, 1);
  assert.deepEqual(p.current, {rule: 'S.M1', a: 'A', b: 'B'});
  const mid = partialAt(r, k - 1); // the gap step of A–B: no record yet
  assert.equal(mid.step.op, 'gap'); assert.equal(mid.violations.length, 0); assert.equal(mid.step.gap, 1);
  assert.equal(partialAt(r, 1e9).complete, true);
  assert.equal(nextPairEnd(r, k), stepAfterPair(r, 1));
});
test('set comparison of returned records: missing, extra, duplicate, gap, order, malformed, success flags ignored', () => {
  const exp = X('multi').violations;
  assert.equal(diffViolations(exp, exp).ok, true);
  assert.equal(diffViolations([...exp].reverse(), exp).ok, true, 'list order does not matter');
  const codes = got => diffViolations(got, exp).problems.map(p => p.code);
  assert.deepEqual(codes(exp.slice(1)), ['missing']);
  assert.deepEqual(codes([...exp, {...exp[0], shapes: ['A', 'C'], value: 6}]), ['extra']);
  assert.deepEqual(codes([...exp, exp[0]]), ['duplicate']);
  assert.deepEqual(codes([{...exp[0], value: 2}, exp[1], exp[2]]), ['gap']);
  assert.deepEqual(codes([{...exp[0], shapes: ['B', 'A']}, exp[1], exp[2]]), ['order']);
  assert.equal(diffViolations([{...exp[0], shapes: ['B', 'A']}, exp[1], exp[2]], exp, {checkOrder: false}).ok, true);
  assert.deepEqual(codes([{success: true}, ...exp]), ['malformed']);
  assert.equal(diffViolations({success: true, count: 3}, exp).ok, false);
  assert.equal(recKey({rule_id: 'S', shapes: ['B', 'A']}), recKey({rule_id: 'S', shapes: ['A', 'B']}));
});
test('wrong implementations are caught by a set comparison', () => {
  const L = id => sceneLayout(F[id]);
  const bad = (impl, id) => !diffViolations(WRONG[impl](L(id)), X(id).violations).ok;
  assert.ok(bad('lessEqual', 'hand') && bad('lessEqual', 'equal'));
  assert.ok(bad('touchY', 'ytouch'));
  assert.ok(bad('noYTest', 'vertical'));
  assert.ok(bad('centre', 'hand'));
  assert.ok(bad('signed', 'reversed'));
  assert.ok(bad('bothOrders', 'hand'));
  assert.ok(bad('anyLayer', 'layers'));
});
test('metamorphic: translation, x-mirror, integer scaling (of geometry and limits), shape order', () => {
  const base = sceneLayout(F.big);
  const set = r => new Set(r.violations.map(v => `${v.rule_id}|${[...v.shapes].sort()}|${v.value}`));
  const r0 = check(base);
  assert.deepEqual(set(check({...base, shapes: translate(base.shapes, 7, -4)})), set(r0));
  assert.deepEqual(set(check({...base, shapes: mirrorX(base.shapes)})), set(r0));
  const sc = check({...base, shapes: scale(base.shapes, 3), deck: base.deck.map(d => ({...d, limit: d.limit * 3}))});
  assert.deepEqual(new Set(sc.violations.map(v => `${v.rule_id}|${[...v.shapes].sort()}|${v.value / 3}`)), set(r0));
  assert.deepEqual(set(check({...base, shapes: [...base.shapes].reverse()})), set(r0));
});
test('comparison views are labelled helpers, never the graded output', () => {
  assert.equal(Math.round(euclidGap(F.diagonal.shapes[0], F.diagonal.shapes[1]) * 100) / 100, 1.41);
  assert.equal(vertGap(F.vertical.shapes[0], F.vertical.shapes[1]), 1);
  assert.equal(legacyPythonGap({x0: 0, x1: 4, y0: 0, y1: 2}, {x0: 6.6, x1: 9, y0: 0, y1: 2}), 2, 'source int() truncates 2.6');
  assert.equal(legacyPythonGap({x0: 0, x1: 4, y0: 0, y1: 2}, {x0: 5, x1: 9, y0: 2, y1: 4}), null);
});
