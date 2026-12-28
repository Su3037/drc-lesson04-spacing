// Challenge definitions and grading. Grading recomputes every expected value with domain.js; lab challenges read the
// actual lab state (layout, deck, check step), not click counts or display text.
import {check, sceneLayout, horizGap, yOverlap, validateShapes, WRONG, onLayer} from './domain.js';

/** kind: 'answer' (fields only) or 'state' (set up with "Start in the lab", graded from the lab state). */
export const CHALLENGES = [
  {id: 'c1', category: 'predict', difficulty: 1, kind: 'answer', fields: ['gap', 'viol'], radio: {viol: ['yes', 'no']}},
  {id: 'c2', category: 'compute', difficulty: 1, kind: 'answer', fields: ['ab', 'ad', 'bd', 'n']},
  {id: 'c3', category: 'diagnose', difficulty: 2, kind: 'answer', fields: ['bug'], radio: {bug: ['lessEqual', 'touchY', 'centre', 'anyLayer']}},
  {id: 'c4', category: 'explain', difficulty: 2, kind: 'answer', fields: ['act', 'gap'], radio: {act: ['skip', 'measure']}},
  {id: 'c6', category: 'modify', difficulty: 2, kind: 'state', fields: [], lab: {scene: 'hand', select: 'C', lock: ['resize', 'layer', 'add', 'remove', 'rule']}},
  {id: 'c7', category: 'compute', difficulty: 2, kind: 'answer', fields: ['total', 's2']},
  {id: 'c5', category: 'repair', difficulty: 3, kind: 'state', fields: [], lab: {scene: 'repair', select: 'B', lock: ['resize', 'layer', 'add', 'remove', 'rule']}},
  {id: 'c8', category: 'transfer', difficulty: 3, kind: 'answer', fields: ['n', 't', 'bad'], radio: {bad: ['P', 'Q', 'R']}},
];

/** The three candidate shapes of c8 (one is malformed). */
export const C8_CANDIDATES = [
  {id: 'P', layer: 'M2', x0: 0, y0: 0, x1: 3, y1: 3},
  {id: 'Q', layer: 'M2', x0: 5, y0: 1, x1: 5, y1: 4},
  {id: 'R', layer: 'M2', x0: 9, y0: 0, x1: 12, y1: 2},
];
/** The faulty output shown in c3: the <= implementation on the "equal" scene. */
export const C3_BUGGY = F => WRONG.lessEqual(sceneLayout(F.equal));
/** Which wrong implementation explains c3's output (recomputed, so the answer cannot drift from the code). */
export function c3Culprit(F) {
  const want = JSON.stringify(C3_BUGGY(F));
  return ['lessEqual', 'touchY', 'centre', 'anyLayer'].filter(k => JSON.stringify(WRONG[k](sceneLayout(F.equal))) === want && JSON.stringify(check(sceneLayout(F.equal)).violations) !== want);
}

export const parseNum = s => { const v = Number(String(s ?? '').trim()); return String(s ?? '').trim() !== '' && Number.isFinite(v) ? v : null; };
const sh = (F, sc, id) => F[sc].shapes.find(s => s.id === id);

/** Expected answers, all recomputed from the fixtures. */
export function expected(F) {
  const hand = check(sceneLayout(F.hand)), tiny = check(sceneLayout(F.tiny)), multi = check(sceneLayout(F.multi)), tr = check(sceneLayout(F.transfer));
  const ab = hand.pairs.find(p => p.a === 'A' && p.b === 'B');
  const tp = (x, y) => tiny.pairs.find(p => p.rule === 'S.M1' && ((p.a === x && p.b === y) || (p.a === y && p.b === x))).gap;
  const yt = F.ytouch.shapes;
  const T = sh(F, 'transfer', 'T');
  return {
    c1: {gap: ab.gap, viol: ab.verdict === 'violation' ? 'yes' : 'no'},
    c2: {ab: tp('A', 'B'), ad: tp('A', 'D'), bd: tp('B', 'D'), n: tiny.violations.filter(v => v.rule_id === 'S.M1').length},
    c3: {bug: c3Culprit(F)[0]},
    c4: {act: yOverlap(yt[0], yt[1]) ? 'measure' : 'skip', gap: horizGap(yt[0], yt[1])},
    c7: {total: multi.violations.length, s2: multi.violations.filter(v => v.rule_id === 'S2.M1').length},
    c8: {n: tr.violations.length, t: onLayer(F.transfer.shapes, T.layer).filter(s => s.id !== T.id && yOverlap(s, T)).length, bad: C8_CANDIDATES.find(s => !validateShapes([s]).ok).id},
  };
}

const sameShapeSet = (st, base) => st.shapes.length === base.shapes.length && base.shapes.every(b => st.shapes.some(s => s.id === b.id));
const sizesKept = (st, base) => base.shapes.every(b => { const s = st.shapes.find(x => x.id === b.id); return s && s.layer === b.layer && s.x1 - s.x0 === b.x1 - b.x0 && s.y1 - s.y0 === b.y1 - b.y0; });
const deckKept = (st, base) => JSON.stringify(st.deck) === JSON.stringify(base.deck);
const inside = (st, chip) => st.shapes.every(s => s.x0 >= chip.x0 && s.y0 >= chip.y0 && s.x1 <= chip.x1 && s.y1 <= chip.y1);

/** grade(id, {state, answers, fixtures, ops}) -> {pass, checks: [{key, ok, got}]} */
export function grade(id, {state = null, answers = {}, fixtures: F}) {
  const ch = CHALLENGES.find(c => c.id === id);
  if (!ch) throw new Error(`unknown challenge ${id}`);
  const checks = [];
  const add = (key, ok, got) => checks.push({key, ok: Boolean(ok), got});
  if (ch.kind === 'answer') {
    const exp = expected(F)[id];
    for (const k of ch.fields) {
      const want = exp[k];
      const raw = answers[k];
      const got = typeof want === 'number' ? parseNum(raw) : (raw ?? null);
      add(k, got !== null && got === want, raw === '' || raw === undefined ? null : raw);
    }
    return {pass: checks.every(c => c.ok), checks};
  }
  // lab challenges
  if (!state) { add('lab', false); return {pass: false, checks}; }
  const base = F[ch.lab.scene];
  const r = check({units: 'DBU', chip: state.chip, shapes: state.shapes, deck: state.deck}, {trace: false});
  add('valid', r.ok);
  add('complete', state.step === null);
  if (id === 'c5') {
    add('none', r.ok && r.violations.length === 0, r.ok ? r.violations.length : null);
    add('rule', deckKept(state, base));
    add('size', sizesKept(state, base));
    add('count', sameShapeSet(state, base));
    add('inside', inside(state, base.chip));
  }
  if (id === 'c6') {
    add('two', r.ok && r.violations.length === 2, r.ok ? r.violations.length : null);
    const moved = base.shapes.filter(b => { const s = state.shapes.find(x => x.id === b.id); return !s || s.x0 !== b.x0 || s.y0 !== b.y0; }).map(b => b.id);
    add('only', moved.length === 1 && moved[0] === 'C', moved.join(','));
    add('size', sizesKept(state, base) && sameShapeSet(state, base) && deckKept(state, base));
  }
  return {pass: checks.every(c => c.ok), checks};
}
