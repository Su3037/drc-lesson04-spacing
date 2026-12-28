// Generate exercises/python/fixtures/cases.json. Expected values come from the lesson's JavaScript model
// (site/js/domain.js); hand goldens are asserted below, so generation fails if the model drifts.
import {readFileSync, writeFileSync} from 'node:fs';
import {prepareFixtures, check, sceneLayout, yOverlap, horizGap, validateLayout} from '../site/js/domain.js';
const F = prepareFixtures(JSON.parse(readFileSync(new URL('../fixtures/spacing-fixtures.json', import.meta.url))));
const cases = [];
const add = (name, fn, args, expect, extra = {}) => cases.push({name, fn, args, expect, ...extra});
const lay = id => ({shapes: F[id].shapes, deck: F[id].deck});
const sh = (id, s) => F[id].shapes.find(x => x.id === s);
const title = id => F[id].title.en;

// y_overlap and horiz_gap on single pairs
for (const [id, a, b] of [['hand', 'A', 'B'], ['ytouch', 'A', 'B'], ['vertical', 'A', 'B'], ['diagonal', 'A', 'B'], ['overlap', 'A', 'B'], ['mix', 'B', 'E']]) add(`y_overlap · ${title(id)} ${a}–${b}`, 'y_overlap', {a: sh(id, a), b: sh(id, b)}, yOverlap(sh(id, a), sh(id, b)));
for (const [id, a, b] of [['hand', 'A', 'B'], ['hand', 'B', 'A'], ['hand', 'A', 'C'], ['xtouch', 'A', 'B'], ['overlap', 'A', 'B'], ['equal', 'A', 'B']]) add(`horiz_gap · ${title(id)} ${a}–${b}`, 'horiz_gap', {a: sh(id, a), b: sh(id, b)}, horizGap(sh(id, a), sh(id, b)));
// check_spacing on whole layouts
for (const id of ['hand', 'tiny', 'mix', 'equal', 'reversed', 'vertical', 'ytouch', 'diagonal', 'xtouch', 'overlap', 'overlap0', 'layers', 'single', 'emptyL', 'multi', 'transfer', 'big']) add(`check_spacing · ${title(id)}`, 'check_spacing', {layout: lay(id)}, check(sceneLayout(F[id]), {trace: false}).violations);
// malformed input must raise
for (const m of F._malformed) {
  const L = {shapes: m.shapes, deck: m.deck};
  if (validateLayout(L).ok) throw new Error(`model accepts ${m.name.en}`);
  add(`check_spacing rejects ${m.name.en}`, 'check_spacing', {layout: L}, null, {raises: true});
}
// optional trace
for (const id of ['hand', 'mix']) add(`trace_spacing · ${title(id)} (optional)`, 'trace_spacing', {layout: lay(id)}, check(sceneLayout(F[id])).pairs.map(p => ({rule: p.rule, a: p.a, b: p.b, verdict: p.verdict, gap: p.gap})), {optional: true});

// hand goldens
const must = (name, ok) => { const c = cases.find(x => x.name === name); if (!c) throw new Error(`missing ${name}`); if (!ok(c.expect)) throw new Error(`golden ${name}: ${JSON.stringify(c.expect)}`); };
must(`check_spacing · ${title('hand')}`, v => JSON.stringify(v) === JSON.stringify([{rule_id: 'S.M1', type: 'space', layer: 'M1', shapes: ['A', 'B'], value: 1, limit: 2}]));
must(`check_spacing · ${title('tiny')}`, v => v.length === 1 && v[0].shapes.join() === 'A,B' && v[0].value === 1);
must(`check_spacing · ${title('equal')}`, v => v.length === 0);
must(`check_spacing · ${title('reversed')}`, v => v.length === 1 && v[0].shapes.join() === 'A,B');
must(`check_spacing · ${title('ytouch')}`, v => v.length === 0);
must(`check_spacing · ${title('xtouch')}`, v => v.length === 1 && v[0].value === 0);
must(`check_spacing · ${title('overlap0')}`, v => v.length === 0);
must(`check_spacing · ${title('multi')}`, v => v.length === 3);
must(`check_spacing · ${title('transfer')}`, v => v.length === 2 && v.every(x => x.value === 2 && x.limit === 3));
must(`horiz_gap · ${title('hand')} B–A`, g => g === 1);
must(`y_overlap · ${title('ytouch')} A–B`, y => y === false);
writeFileSync(new URL('../exercises/python/fixtures/cases.json', import.meta.url), JSON.stringify({cases}, null, 1) + '\n');
console.log(`${cases.length} cases`);
